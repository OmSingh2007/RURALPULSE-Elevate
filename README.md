 # Rural Pulse 🚑

**Real-time rural healthcare emergency dispatch and routing system**

🔗 **Live Demo:** [https://ruralpulse-elevate.vercel.app/](https://ruralpulse-elevate.vercel.app/)

---

## Project Overview

Rural Pulse is a real-time dispatch and routing platform for rural emergency healthcare. It connects three types of users — **Dispatchers**, **Ambulances**, and **Hospitals** — to one live backend state over WebSockets, so that every emergency moves through a single automated pipeline:

**Triage → Match Ambulance → Compute Route → Match Hospital → Notify Everyone Relevant**

Instead of a phone-call-driven, manually coordinated response, Rural Pulse automatically scores incoming emergencies by urgency, finds the nearest available ambulance, computes the fastest route (accounting for live road closures), matches the patient to a qualified hospital with capacity, and pushes targeted real-time updates to exactly the people who need them — the assigned ambulance, the receiving hospital, and the dispatcher's control room.

It was built as a hackathon project (6-hour build) around a live on-stage simulation: a scripted emergency is injected, an ambulance is auto-assigned and routed, a road closure is toggled live to demonstrate re-routing, and a hospital receives and acknowledges the incoming-patient alert — all within seconds, with no manual refresh anywhere.

### Technologies Used

**Backend**
- **Node.js + Express** — REST endpoints for setup, seeding, and CRUD operations
- **Socket.IO (server)** — all real-time state distribution across rooms (no polling)
- **In-memory Map/object-based store** — graph and application state, chosen over a database for build speed and demo reliability
- **MongoDB / Mongoose** *(optional, time-permitting)* — persistence layer added only after core real-time logic is working

**Frontend**
- **React + Vite** — UI and build tooling
- **Tailwind CSS** — styling, clinical-blue visual theme
- **Socket.IO (client)** — real-time subscription to backend events
- **Custom SVG/Canvas graph renderer** — shared map component across all three views (alternative: `react-map-gl` / Mapbox for a real-map rendering)

**Core Logic**
- Custom-built graph (adjacency list), Dijkstra's algorithm with a binary min-heap, optional A* heuristic search, and a priority-queue-based triage/dispatch scheduler — all implemented from scratch, no routing library.

---

## Setup / Run Instructions

### Prerequisites
- Node.js (v18+ recommended)
- npm

### Backend
```bash
cd backend
npm install
npm run dev        # starts Express + Socket.IO server (default: http://localhost:4000)
```

On startup, the backend runs the seed generator to procedurally create the demo graph (~500–2,000 nodes: villages, junctions, hospitals) and seeds initial ambulances and hospitals.

### Frontend
```bash
cd frontend
npm install
npm run dev         # starts Vite dev server (default: http://localhost:5173)
```

Configure the backend URL in a `.env` file at the frontend root:
```
VITE_SOCKET_URL=http://localhost:4000
```

### Running the Demo
1. Start the backend, then the frontend.
2. Open the app in three browser tabs/windows — pick a different role in each (Dispatcher, Ambulance, Hospital) from the role-select screen.
3. From the Dispatcher view, click **New Emergency** to inject a case, or use the API directly:
   ```bash
   curl -X POST http://localhost:4000/api/emergency \
     -H "Content-Type: application/json" \
     -d '{"nodeId": "V12", "symptoms": ["chest pain"], "vitals": {}}'
   ```
4. Watch the pipeline run live: ambulance assignment → route computation → hospital match → alerts.
5. Click any edge on the dispatcher's graph to toggle a road closure and observe the live re-route.

---

## Algorithm / Approach

### 1. Triage & Prioritization
Incoming emergencies are scored using a rule-based table: symptom keywords map to a base urgency score, with modifiers for severity flags in vitals. The result is an `urgencyScore` and a `tier` (1 = critical, 2 = urgent, 3 = standard). Emergencies are pushed into a **global max-heap priority queue**, ordered by urgency and tie-broken by wait time — deliberately not a FIFO array, since dispatch order must always favor the most critical case.

### 2. Graph Model
The road network is modeled as an in-memory weighted adjacency list:
```js
graph = {
  nodes: Map<nodeId, { lat, lng, type: "village" | "hospital" | "junction" }>,
  edges: Map<nodeId, [{ to: nodeId, weight: Number, status: "open" | "closed" }]>
}
```
Edge weights represent travel time (distance plus a randomized speed factor). A parameterizable seed generator produces the demo graph and is designed to conceptually scale to 50,000+ nodes and 200,000+ edges.

### 3. Routing
- **Dijkstra's algorithm** with a binary min-heap priority queue is the core shortest-path function, skipping any edge with `status: "closed"`.
- An optional **A\*** variant using haversine distance as the heuristic shares the same function interface, for better performance at scale.
- **`multiTargetShortestPath(graph, sourceId, targetIds[])`** runs Dijkstra once from a single source and reads off distances to every candidate target in one pass — used to find the nearest of several idle ambulances, or the nearest of several qualifying hospitals, without repeating the search per candidate.
- **Live re-routing**: when an edge's status or weight changes (e.g., a road closure), any ambulance whose current path uses that edge is automatically re-routed.

### 4. Matching Pipeline
- **Ambulance matching** re-runs over the *entire* priority queue on every relevant state change (new emergency, ambulance freed, road closed) — not just the newest item. This enables **pre-emption**: a new Tier 1 emergency can reassign an ambulance already en route to a Tier 3, returning that patient to the queue.
- **Hospital matching** filters candidates by specialist availability, medicine stock, and bed capacity, then selects the lowest-ETA qualifying hospital via `multiTargetShortestPath`. This filter is re-evaluated on every hospital state change, not just at request time.

### 5. Live Movement
A server-side simulation tick (`setInterval`, ~1s) advances each en-route ambulance one edge along its computed path and broadcasts position updates. Real ambulance-side Geolocation input (snapped to the nearest graph node) is supported as an alternative input path.

---

## Testing / Test Cases

Testing focused on the required edge cases from the problem statement, each verified to be demo-able live rather than just logically handled:

| # | Scenario | Expected Behavior |
|---|---|---|
| 1 | No direct route exists between ambulance/patient/hospital | Backend retries ignoring the most-recently-closed edge or widens the search; if still unreachable, emits `routingFailure` to the dispatcher instead of crashing |
| 2 | Required specialist unavailable at the nearest hospital | Matcher skips that hospital and continues to the next-nearest qualifying one; emits `criticalAlert` if no hospital qualifies within a reasonable radius |
| 3 | All ambulances currently occupied | New patient stays queued; a higher-tier arrival pre-empts a lower-tier assignment, and the freed ambulance's original patient re-enters the queue |
| 4 | Hospital bed full or medicine depleted | Hospital is dynamically excluded from the candidate list on the next matching pass, not just at the original request time |
| 5 | Simultaneous high-priority requests | Matcher re-runs over the whole priority queue on every tick/event and processes strictly in urgency order, confirmed with multiple concurrent `newEmergency` submissions |
| 6 | Live road closure mid-route | Toggling an edge to `closed` via `roadClosureToggle` triggers an immediate recomputed route for any in-flight ambulance using that edge, visible on the dispatcher map |
| 7 | Hospital capacity edited live | Adjusting beds/medicine stock from the Hospital view immediately affects the next matching pass on the backend |

Core routing and scoring functions (`shortestPath`, `multiTargetShortestPath`, triage scoring, priority queue ordering) were written as pure functions and unit-tested with console-log assertions before wiring them into Socket.IO, per the build order — this isolated routing correctness from real-time/networking bugs.

---

## Third-Party APIs & AI Tools

| Name | Type | Purpose |
|---|---|---|
| **Socket.IO** | Library | Real-time, room-based WebSocket communication between dispatcher, ambulance, and hospital clients |
| **Express** | Library | REST endpoints for emergency creation, seeding, and setup/CRUD operations |
| **React + Vite** | Framework/tooling | Frontend UI and fast dev build tooling |
| **Tailwind CSS** | Library | Utility-first styling for the clinical-blue visual theme |
| **react-map-gl / Mapbox** *(optional)* | Third-party API | Real-map rendering of nodes at actual lat/lng, as an alternative to the custom SVG graph |
| **Browser Geolocation API** *(stretch goal)* | Browser API | Supplies real ambulance location as an alternative to server-side movement simulation |
| **MongoDB / Mongoose** *(optional)* | Database/library | Persistence layer, added only if time remains after core real-time logic works |
| **Antigravity** | AI development tool | Used to scaffold and generate the backend and frontend implementation from structured build prompts |

