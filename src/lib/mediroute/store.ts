import { AMBULANCES, EDGES, HOSPITALS, NODES } from "./seed";
import type {
  Ambulance,
  FeedEvent,
  IncomingAlert,
  Patient,
  Role,
  WorldState,
} from "./types";

/**
 * Socket-shaped client for Rural Pulse.
 *
 * Event names/payloads match the backend Socket.IO contract exactly. When
 * VITE_SOCKET_URL is set, swap `emit`/`on` onto a real socket.io-client
 * instance; until then a deterministic in-browser simulation server plays the
 * backend role so all three views stay live and demo-robust.
 */

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export const state: WorldState = {
  nodes: clone(NODES),
  edges: clone(EDGES),
  hospitals: clone(HOSPITALS),
  ambulances: clone(AMBULANCES),
  patients: [],
  feed: [],
  incoming: [],
  connected: false,
};

export let identity: { role: Role; id: string | null } = { role: "dispatcher", id: null };

let version = 0;
const listeners = new Set<() => void>();

function notify() {
  version += 1;
  listeners.forEach((l) => l());
}

export function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function getVersion() {
  return version;
}

/* ------------------------------------------------------------------ graph */

function node(id: string) {
  return state.nodes.find((n) => n.id === id)!;
}

function neighbours(id: string) {
  const out: { to: string; cost: number }[] = [];
  for (const e of state.edges) {
    if (e.closed) continue;
    if (e.from === id) out.push({ to: e.to, cost: e.minutes });
    else if (e.to === id) out.push({ to: e.from, cost: e.minutes });
  }
  return out;
}

function shortestPath(from: string, to: string): { path: string[]; cost: number } | null {
  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const seen = new Set<string>();

  while (seen.size < state.nodes.length) {
    let cur: string | null = null;
    let best = Infinity;
    for (const [k, v] of dist) {
      if (!seen.has(k) && v < best) {
        best = v;
        cur = k;
      }
    }
    if (cur === null) break;
    if (cur === to) break;
    seen.add(cur);
    for (const nb of neighbours(cur)) {
      const next = best + nb.cost;
      if (next < (dist.get(nb.to) ?? Infinity)) {
        dist.set(nb.to, next);
        prev.set(nb.to, cur);
      }
    }
  }

  if (!dist.has(to)) return null;
  const path = [to];
  let c = to;
  while (c !== from) {
    const p = prev.get(c);
    if (!p) return null;
    path.unshift(p);
    c = p;
  }
  return { path, cost: dist.get(to)! };
}

/* ------------------------------------------------------------------- feed */

let seq = 0;
const nextId = (p: string) => `${p}${++seq}`;

function pushFeed(ev: Omit<FeedEvent, "id" | "at">) {
  state.feed.unshift({ ...ev, id: nextId("F"), at: Date.now() });
  state.feed = state.feed.slice(0, 40);
}

/* --------------------------------------------------------------- dispatch */

function hospitalFits(hospitalId: string, patient: Patient) {
  const h = state.hospitals.find((x) => x.id === hospitalId)!;
  return (
    h.beds > 0 &&
    h.specialists.includes(patient.requiredSpecialist) &&
    (h.medicineStock[patient.requiredMedicine] ?? 0) > 0
  );
}

function assign(patient: Patient) {
  const candidates: {
    amb: Ambulance;
    hospitalId: string;
    path: string[];
    cost: number;
  }[] = [];

  for (const amb of state.ambulances.filter((a) => a.status === "idle")) {
    const toPatient = shortestPath(amb.nodeId, patient.nodeId);
    if (!toPatient) continue;
    for (const h of state.hospitals) {
      if (!hospitalFits(h.id, patient)) continue;
      const toHospital = shortestPath(patient.nodeId, h.nodeId);
      if (!toHospital) continue;
      candidates.push({
        amb,
        hospitalId: h.id,
        path: toPatient.path,
        cost: toPatient.cost + toHospital.cost,
      });
    }
  }

  if (candidates.length === 0) {
    patient.status = "unrouted";
    pushFeed({
      kind: "routingFailure",
      message: `No route/resource match for ${patient.id} at ${node(patient.nodeId).name} — needs ${patient.requiredSpecialist} + ${patient.requiredMedicine}`,
      patientId: patient.id,
      tier: patient.tier,
    });
    return;
  }

  candidates.sort((a, b) => a.cost - b.cost);
  const pick = candidates[0]!;
  patient.status = "assigned";
  patient.ambulanceId = pick.amb.id;
  patient.hospitalId = pick.hospitalId;
  patient.etaSeconds = Math.max(20, Math.round(pick.cost * 4));

  pick.amb.status = "enroute_patient";
  pick.amb.patientId = patient.id;
  pick.amb.hospitalId = pick.hospitalId;
  pick.amb.path = pick.path;
  pick.amb.legIndex = 0;
  pick.amb.legProgress = 0;

  pushFeed({
    kind: "dispatchUpdate",
    message: `${pick.amb.label} assigned to ${patient.id} (Tier ${patient.tier}) → ${state.hospitals.find((h) => h.id === pick.hospitalId)!.name}`,
    patientId: patient.id,
    tier: patient.tier,
  });
}

function retryUnrouted() {
  for (const p of state.patients) {
    if (p.status === "unrouted" || (p.status === "waiting" && !p.ambulanceId)) assign(p);
  }
}

function routeToHospital(amb: Ambulance) {
  const patient = state.patients.find((p) => p.id === amb.patientId);
  if (!patient) return;
  let hospitalId = amb.hospitalId;
  let route = hospitalId
    ? shortestPath(amb.nodeId, state.hospitals.find((h) => h.id === hospitalId)!.nodeId)
    : null;

  if (!route) {
    for (const h of state.hospitals) {
      if (!hospitalFits(h.id, patient)) continue;
      const alt = shortestPath(amb.nodeId, h.nodeId);
      if (alt) {
        hospitalId = h.id;
        route = alt;
        pushFeed({
          kind: "criticalAlert",
          message: `Rerouted ${patient.id} to ${h.name} — original hospital unreachable`,
          patientId: patient.id,
          tier: patient.tier,
        });
        break;
      }
    }
  }

  if (!route || !hospitalId) {
    pushFeed({
      kind: "routingFailure",
      message: `${amb.label} cannot reach any suitable hospital for ${patient.id}`,
      patientId: patient.id,
      tier: patient.tier,
    });
    return;
  }

  amb.status = "enroute_hospital";
  amb.hospitalId = hospitalId;
  amb.path = route.path;
  amb.legIndex = 0;
  amb.legProgress = 0;
  patient.status = "enroute";
  patient.hospitalId = hospitalId;
  patient.etaSeconds = Math.max(15, Math.round(route.cost * 4));

  state.incoming = [
    {
      patientId: patient.id,
      hospitalId,
      tier: patient.tier,
      requiredSpecialist: patient.requiredSpecialist,
      requiredMedicine: patient.requiredMedicine,
      etaSeconds: patient.etaSeconds,
      acked: false,
    },
    ...state.incoming.filter((i) => i.patientId !== patient.id),
  ];

  if (patient.tier === 1) {
    pushFeed({
      kind: "criticalAlert",
      message: `TIER 1 inbound: ${patient.id} → ${state.hospitals.find((h) => h.id === hospitalId)!.name}, ETA ${patient.etaSeconds}s`,
      patientId: patient.id,
      tier: 1,
    });
  }
}

function deliver(amb: Ambulance) {
  const patient = state.patients.find((p) => p.id === amb.patientId);
  const hospital = state.hospitals.find((h) => h.id === amb.hospitalId);
  if (patient && hospital) {
    patient.status = "delivered";
    hospital.beds = Math.max(0, hospital.beds - 1);
    hospital.medicineStock[patient.requiredMedicine] = Math.max(
      0,
      (hospital.medicineStock[patient.requiredMedicine] ?? 0) - 1,
    );
    state.incoming = state.incoming.filter((i) => i.patientId !== patient.id);
    pushFeed({
      kind: "dispatchUpdate",
      message: `${patient.id} handed over at ${hospital.name}`,
      patientId: patient.id,
      tier: patient.tier,
    });
  }
  amb.status = "idle";
  amb.patientId = null;
  amb.hospitalId = null;
  amb.path = [];
  amb.legIndex = 0;
  amb.legProgress = 0;
  retryUnrouted();
}

/* ------------------------------------------------------------------- tick */

const TICK_MS = 400;
const SPEED = 0.22; // fraction of a leg per tick

function tick() {
  for (const amb of state.ambulances) {
    if (amb.status === "idle" || amb.path.length < 2) continue;
    const a = node(amb.path[amb.legIndex]!);
    const b = node(amb.path[amb.legIndex + 1]!);
    if (!b) {
      if (amb.status === "enroute_patient") routeToHospital(amb);
      else deliver(amb);
      continue;
    }
    amb.legProgress += SPEED;
    if (amb.legProgress >= 1) {
      amb.legProgress = 0;
      amb.legIndex += 1;
      amb.nodeId = b.id;
      amb.x = b.x;
      amb.y = b.y;
      amb.lat = b.lat;
      amb.lng = b.lng;
      if (amb.legIndex >= amb.path.length - 1) {
        if (amb.status === "enroute_patient") routeToHospital(amb);
        else deliver(amb);
      }
    } else {
      amb.x = a.x + (b.x - a.x) * amb.legProgress;
      amb.y = a.y + (b.y - a.y) * amb.legProgress;
      amb.lat = a.lat + (b.lat - a.lat) * amb.legProgress;
      amb.lng = a.lng + (b.lng - a.lng) * amb.legProgress;
    }
  }

  for (const p of state.patients) {
    if ((p.status === "assigned" || p.status === "enroute") && p.etaSeconds > 0) {
      p.etaSeconds = Math.max(0, p.etaSeconds - TICK_MS / 1000);
    }
  }
  state.incoming = state.incoming.map((i) => ({
    ...i,
    etaSeconds: Math.max(0, i.etaSeconds - TICK_MS / 1000),
  }));

  notify();
}

let timer: ReturnType<typeof setInterval> | null = null;

export function connect(role: Role, id: string | null) {
  identity = { role, id };
  state.connected = true;
  if (typeof window !== "undefined" && timer === null) {
    timer = setInterval(tick, TICK_MS);
    if (state.patients.length === 0) {
      emit("newEmergency", {
        nodeId: "V3",
        symptoms: ["Obstructed labour"],
        requiredSpecialist: "Obstetrics",
        requiredMedicine: "Oxygen",
      });
      emit("newEmergency", {
        nodeId: "V5",
        symptoms: ["High fever"],
        requiredSpecialist: "General",
        requiredMedicine: "Oxygen",
      });
    }
  }
  notify();
}

/* ------------------------------------------------------------------- emit */

type EmitPayloads = {
  identify: { role: Role; id: string | null };
  newEmergency: {
    nodeId: string;
    symptoms: string[];
    requiredSpecialist: string;
    requiredMedicine: string;
  };
  roadClosureToggle: { edgeId: string; closed: boolean };
  hospitalAck: { patientId: string; hospitalId: string };
  hospitalCapacityUpdate: {
    hospitalId: string;
    beds: number;
    medicineStock: Record<string, number>;
  };
  ambulanceStatusUpdate: { ambulanceId: string; status: "arrived_patient" | "arrived_hospital" };
};

export function emit<K extends keyof EmitPayloads>(event: K, payload: EmitPayloads[K]) {
  switch (event) {
    case "identify": {
      const p = payload as EmitPayloads["identify"];
      connect(p.role, p.id);
      break;
    }
    case "newEmergency": {
      const p = payload as EmitPayloads["newEmergency"];
      const tier = tierFor(p.symptoms);
      const patient: Patient = {
        id: nextId("P"),
        nodeId: p.nodeId,
        tier,
        symptoms: p.symptoms,
        requiredSpecialist: p.requiredSpecialist,
        requiredMedicine: p.requiredMedicine,
        status: "waiting",
        ambulanceId: null,
        hospitalId: null,
        etaSeconds: 0,
        ackedBy: null,
        createdAt: Date.now(),
      };
      state.patients.unshift(patient);
      if (tier === 1) {
        pushFeed({
          kind: "criticalAlert",
          message: `TIER 1 emergency at ${node(p.nodeId).name}: ${p.symptoms.join(", ")}`,
          patientId: patient.id,
          tier: 1,
        });
      }
      assign(patient);
      break;
    }
    case "roadClosureToggle": {
      const p = payload as EmitPayloads["roadClosureToggle"];
      const edge = state.edges.find((e) => e.edgeId === p.edgeId);
      if (edge) {
        edge.closed = p.closed;
        pushFeed({
          kind: p.closed ? "criticalAlert" : "dispatchUpdate",
          message: `${node(edge.from).name} ↔ ${node(edge.to).name} ${p.closed ? "CLOSED" : "reopened"}`,
        });
        for (const amb of state.ambulances) {
          if (amb.status === "idle") continue;
          const blocked = amb.path.some((id, i) => {
            const nxt = amb.path[i + 1];
            if (!nxt) return false;
            const e = state.edges.find(
              (x) => (x.from === id && x.to === nxt) || (x.to === id && x.from === nxt),
            );
            return !!e?.closed;
          });
          if (!blocked) continue;
          if (amb.status === "enroute_patient") {
            const patient = state.patients.find((x) => x.id === amb.patientId);
            const re = patient ? shortestPath(amb.nodeId, patient.nodeId) : null;
            if (re) {
              amb.path = re.path;
              amb.legIndex = 0;
              amb.legProgress = 0;
              pushFeed({
                kind: "dispatchUpdate",
                message: `${amb.label} rerouted around closure`,
              });
            } else if (patient) {
              pushFeed({
                kind: "routingFailure",
                message: `${amb.label} blocked from ${patient.id} — no open route`,
                patientId: patient.id,
                tier: patient.tier,
              });
            }
          } else {
            routeToHospital(amb);
          }
        }
        retryUnrouted();
      }
      break;
    }
    case "hospitalAck": {
      const p = payload as EmitPayloads["hospitalAck"];
      state.incoming = state.incoming.map((i) =>
        i.patientId === p.patientId ? { ...i, acked: true } : i,
      );
      const patient = state.patients.find((x) => x.id === p.patientId);
      if (patient) patient.ackedBy = p.hospitalId;
      pushFeed({
        kind: "hospitalAck",
        message: `${state.hospitals.find((h) => h.id === p.hospitalId)?.name ?? p.hospitalId} is prepping for ${p.patientId}`,
        patientId: p.patientId,
      });
      break;
    }
    case "hospitalCapacityUpdate": {
      const p = payload as EmitPayloads["hospitalCapacityUpdate"];
      const h = state.hospitals.find((x) => x.id === p.hospitalId);
      if (h) {
        h.beds = p.beds;
        h.medicineStock = { ...h.medicineStock, ...p.medicineStock };
        pushFeed({
          kind: "dispatchUpdate",
          message: `${h.name} capacity updated — ${h.beds} beds free`,
        });
        retryUnrouted();
      }
      break;
    }
    case "ambulanceStatusUpdate": {
      const p = payload as EmitPayloads["ambulanceStatusUpdate"];
      const amb = state.ambulances.find((a) => a.id === p.ambulanceId);
      if (amb) {
        if (p.status === "arrived_patient" && amb.status === "enroute_patient") {
          const patient = state.patients.find((x) => x.id === amb.patientId);
          if (patient) {
            amb.nodeId = patient.nodeId;
            const n = node(patient.nodeId);
            amb.x = n.x;
            amb.y = n.y;
          }
          routeToHospital(amb);
        } else if (p.status === "arrived_hospital" && amb.status === "enroute_hospital") {
          const h = state.hospitals.find((x) => x.id === amb.hospitalId);
          if (h) {
            amb.nodeId = h.nodeId;
            const n = node(h.nodeId);
            amb.x = n.x;
            amb.y = n.y;
          }
          deliver(amb);
        }
      }
      break;
    }
  }
  notify();
}

export function tierFor(symptoms: string[]): 1 | 2 | 3 {
  // Lowest tier number (most urgent) among selected symptoms wins.
  const table: Record<string, 1 | 2 | 3> = {
    "Chest pain / cardiac arrest": 1,
    "Snake bite": 1,
    "Road accident trauma": 1,
    "Obstructed labour": 2,
    "Severe dehydration (child)": 2,
    "Diabetic collapse": 2,
    "High fever": 3,
    "Fracture, stable": 3,
  };
  return symptoms.reduce<1 | 2 | 3>((acc, s) => {
    const t = table[s] ?? 3;
    return t < acc ? t : acc;
  }, 3);
}

export { shortestPath };
