 # RURAL PULSE 🚑

**Real-time rural healthcare emergency dispatch and routing system**

RURAL PULSE connects dispatchers, ambulances, and hospitals on one live backend state over WebSockets. A new emergency flows through a full pipeline — **Triage → Match Ambulance → Compute Route → Match Hospital → Notify Everyone Relevant** — with every step broadcasting targeted, role-specific updates in real time.

Built for a 6-hour hackathon build with a live on-stage simulation in mind.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Roles & Views](#roles--views)
- [Core Pipeline](#core-pipeline)
- [Data Models](#data-models)
- [Graph Model & Routing](#graph-model--routing)
- [Socket.IO Event Contract](#socketio-event-contract)
- [Edge Cases Handled](#edge-cases-handled)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Build Order](#build-order)
- [Roadmap / Stretch Goals](#roadmap--stretch-goals)

---

## Overview

Three connected client types share one live backend:

| Role | Sees |
|---|---|
| **Dispatcher** | All ambulances, patients, and hospitals — the control room |
| **Ambulance** | Only its own assignment and route |
| **Hospital** | Incoming-patient alerts before arrival, and reports its own readiness |

State changes propagate to the right rooms only — no polling, no generic broadcast-everything dashboard.

## Tech Stack

**Backend**
- Node.js + Express (REST for setup/seed/CRUD)
- Socket.IO (all real-time state)
- In-memory graph + state store (Map/object-based) for demo speed; MongoDB/Mongoose optional if time allows after core logic works

**Frontend**
- React + Vite
- Tailwind CSS
- Socket.IO client
- Custom SVG/Canvas graph renderer (or `react-map-gl`/Mapbox as an alternative) for the shared map component

**Auth**
- No heavy auth — a simple role-select handshake (`socket.emit('identify', { role, id })`) joins the correct Socket.IO room

## Architecture

```
┌─────────────┐      Socket.IO       ┌──────────────────┐
│  Dispatcher │◄────────────────────►│                  │
├─────────────┤                      │                  │
│  Ambulance  │◄────────────────────►│   Node/Express    │
├─────────────┤                      │   + Socket.IO     │
│  Hospital   │◄────────────────────►│   backend         │
└─────────────┘                      │                  │
                                      │  In-memory graph  │
                                      │  + state store    │
                                      └──────────────────┘
```

Each client identifies its role on connect and joins a room (`ambulance:{id}`, `hospital:{id}`, or `dispatcher`). The backend emits targeted events per room rather than broadcasting full state to everyone.

## Roles & Views

### 1. Dispatcher (Control Room)
- Full graph/map view: all nodes, ambulances (live markers), patients (color-coded by tier), edges (gray = open, dashed/red = closed)
- Click an edge to toggle it closed/open (`roadClosureToggle`) — live demo control for dynamic road closures
- Side panel: priority queue, ambulance fleet status, hospital capacity, and a feed of critical alerts / routing failures
- "New Emergency" form to inject a scripted case live during a demo

### 2. Ambulance
- Focused, mobile-friendly single-ambulance view
- Status card: Idle / En route to patient / En route to hospital
- Cropped route view showing only this ambulance's current path
- Manual "Mark Arrived" buttons for reliable on-stage demoing (real Geolocation API is a stretch goal)

### 3. Hospital
- Incoming Alerts section — prominent tier-colored cards with specialist, medicine, and ETA countdown, shown *before* the ambulance arrives
- "Acknowledge / Prepping" button (`hospitalAck`) that notifies the dispatcher
- Editable capacity panel (beds, medicine stock) that immediately affects backend matching

### Visual Theme
Light, clinical-blue palette:

| Element | Color |
|---|---|
| Background | `#EEF3F9` |
| Primary/active | `#2563EB` |
| Tier 1 (critical) | `#DC2626` |
| Tier 2 (urgent) | `#D97706` |
| Tier 3 (standard) | `#64748B` |
| Success/ready | `#16A34A` |

## Core Pipeline

1. **Triage** — `POST /api/emergency` or socket `newEmergency` scores symptoms into an `urgencyScore` + `tier`, then pushes into a global max-heap priority queue (tie-break by wait time).
2. **Match Ambulance** — On every state change (new emergency, ambulance freed, road closed), the matcher re-runs over the *entire* queue, enabling pre-emption (a new Tier 1 can steal an ambulance already en route to a Tier 3). Uses `multiTargetShortestPath` from all idle ambulances to find the nearest one.
3. **Match Hospital** — Filters hospitals by specialist availability, medicine stock, and bed capacity, then picks the lowest-ETA qualifying hospital via `multiTargetShortestPath`.
4. **Notify Everyone Relevant** — Targeted events fire to the specific ambulance room, hospital room, and dispatcher room at each step.
5. **Live Movement** — A server-side simulation tick (default: every 1s) advances each en-route ambulance along its path and emits position updates. Real Geolocation input is supported as an alternative/stretch path.

## Data Models

```js
Patient/Emergency {
  id, nodeId, symptoms: [String], requiredSpecialist: String,
  requiredMedicine: [String], urgencyScore: Number, tier: 1 | 2 | 3,
  status: "waiting" | "assigned" | "enroute" | "delivered",
  assignedAmbulanceId, assignedHospitalId, createdAt
}

Ambulance {
  id, currentNodeId,
  status: "idle" | "enroute_to_patient" | "enroute_to_hospital" | "busy",
  currentPatientId, routePath: [nodeId...], socketId
}

Hospital {
  id, nodeId, specialistsOnShift: [String],
  bedsAvailable: Number, medicineStock: { [name]: Number },
  incomingPatients: [{ patientId, eta, requiredSpecialist, requiredMedicine, tier }],
  socketId
}
```

## Graph Model & Routing

The system targets 50,000+ nodes and 200,000+ weighted edges with dynamic road closures, built as an in-memory adjacency list:

```js
graph = {
  nodes: Map<nodeId, { lat, lng, type: "village" | "hospital" | "junction" }>,
  edges: Map<nodeId, [{ to: nodeId, weight: Number, status: "open" | "closed" }]>
}
```

- A parameterizable seed generator procedurally creates the graph (demo scale: ~500–2,000 nodes; scales conceptually to 50k+)
- **Dijkstra's algorithm** with a binary min-heap is the core shortest-path function, skipping closed edges
- An optional **A\*** variant (haversine heuristic) shares the same interface for performance at scale
- `multiTargetShortestPath(graph, sourceId, targetIds[])` runs Dijkstra once from a source and reads off distances to all candidate targets — avoids re-running per hospital/ambulance
- Live re-routing: updating a single edge's status/weight re-triggers a re-route for any ambulance currently using that edge

```js
function shortestPath(graph, sourceId, targetId, { ignoreClosedEdges: true })
// returns { path: [nodeId...], distance, etaSeconds }
```

## Socket.IO Event Contract

| Event | Direction | Payload |
|---|---|---|
| `identify` | client → server | `{ role, id }` — joins the right room |
| `newEmergency` | client → server | `{ nodeId, symptoms, vitals }` |
| `roadClosureToggle` | dispatcher → server | `{ edgeFrom, edgeTo, status }` |
| `dispatchUpdate` | server → dispatcher room | full/partial state diff |
| `ambulanceAssigned` | server → `ambulance:{id}` room | patient + route to pickup |
| `routeAssigned` | server → `ambulance:{id}` room | route to hospital |
| `ambulancePositionUpdate` | server → dispatcher + `ambulance:{id}` | live coordinates |
| `incomingPatientAlert` | server → `hospital:{id}` room | patient + ETA + requirements |
| `hospitalAck` | hospital → server → dispatcher | prepping confirmation |
| `criticalAlert` / `routingFailure` | server → dispatcher room | edge-case notices |

## Edge Cases Handled

1. **No direct route available** — retries ignoring the most-recently-closed edge or widens search; if still unreachable, emits `routingFailure` to the dispatcher instead of crashing.
2. **Required specialist unavailable at nearest hospital** — matcher skips it and continues to the next-nearest qualifying hospital; emits `criticalAlert` if none qualify.
3. **All ambulances occupied** — patient stays queued; a new higher-tier patient can pre-empt a lower-tier assignment, returning the freed ambulance's original patient to the queue.
4. **Hospital bed full or medicine depleted** — hospital is dynamically excluded from candidates on every state change, not just at request time.
5. **Simultaneous high-priority requests** — the matcher re-runs over the *whole* priority queue on every tick/event, processing strictly in urgency order.

## Getting Started

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

The frontend expects the backend's Socket.IO server URL (configure via `.env`, e.g. `VITE_SOCKET_URL=http://localhost:4000`).

## Project Structure

```
Rural Pulse/
├── backend/
│   ├── graph/           # seed generator, adjacency list, Dijkstra/A*
│   ├── models/          # Patient, Ambulance, Hospital
│   ├── pipeline/         # triage, matching, hospital matching
│   ├── sockets/          # identify handshake, room management, event handlers
│   ├── sim/              # ambulance movement simulation tick
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/   # shared map/graph renderer, status cards, alert cards
│   │   ├── views/         # Dispatcher, Ambulance, Hospital
│   │   ├── socket/        # Socket.IO client setup
│   │   └── App.jsx
│   └── vite.config.js
└── README.md
```

## Build Order

**Backend**
1. Graph model + seed generator + Dijkstra/A* (console-tested before sockets)
2. Priority queue + triage scoring
3. Socket.IO rooms + `identify` handshake
4. Full pipeline: emergency → ambulance match → hospital match → notifications
5. Simulation tick for ambulance movement
6. Edge cases (wired explicitly — these are graded)
7. Persistence/DB, only if time remains

**Frontend**
1. Role-select screen + socket connection/`identify` handshake
2. Shared map/graph rendering component (static first)
3. Dispatcher view wired to real backend state
4. Ambulance view (filtered reuse of the map component)
5. Hospital view + alert cards + capacity editing
6. Polish: color coding, status pills, alert animations

## Roadmap / Stretch Goals

- Real Geolocation API input from ambulance clients (server snaps coordinates to nearest graph node)
- A* routing as the default for large-scale graphs
- MongoDB/Mongoose persistence layer
- Mapbox/`react-map-gl` real-map rendering in place of the SVG graph

