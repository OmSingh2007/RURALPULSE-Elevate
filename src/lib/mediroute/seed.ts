import type { Ambulance, GraphEdge, GraphNode, Hospital } from "./types";

export const SPECIALISTS = ["General", "Cardiology", "Trauma", "Obstetrics", "Pediatrics"] as const;
export const MEDICINES = ["Antivenom", "Adrenaline", "Insulin", "Oxygen", "Plasma"] as const;

export const SYMPTOMS: {
  label: string;
  tier: 1 | 2 | 3;
  specialist: string;
  medicine: string;
}[] = [
  { label: "Chest pain / cardiac arrest", tier: 1, specialist: "Cardiology", medicine: "Adrenaline" },
  { label: "Snake bite", tier: 1, specialist: "General", medicine: "Antivenom" },
  { label: "Road accident trauma", tier: 1, specialist: "Trauma", medicine: "Plasma" },
  { label: "Obstructed labour", tier: 2, specialist: "Obstetrics", medicine: "Oxygen" },
  { label: "Severe dehydration (child)", tier: 2, specialist: "Pediatrics", medicine: "Oxygen" },
  { label: "Diabetic collapse", tier: 2, specialist: "General", medicine: "Insulin" },
  { label: "High fever", tier: 3, specialist: "General", medicine: "Oxygen" },
  { label: "Fracture, stable", tier: 3, specialist: "Trauma", medicine: "Oxygen" },
];

const rawNodes: Omit<GraphNode, "lat" | "lng">[] = [
  { id: "V1", name: "Bansera", type: "village", x: 90, y: 120 },
  { id: "V2", name: "Kotli", type: "village", x: 100, y: 330 },
  { id: "V3", name: "Sundarpur", type: "village", x: 250, y: 470 },
  { id: "V4", name: "Deogaon", type: "village", x: 520, y: 500 },
  { id: "V5", name: "Rampara", type: "village", x: 700, y: 130 },
  { id: "V6", name: "Chandwa", type: "village", x: 470, y: 70 },
  { id: "J1", name: "Mirpur Junction", type: "junction", x: 230, y: 230 },
  { id: "J2", name: "Salt Pan Crossing", type: "junction", x: 390, y: 350 },
  { id: "J3", name: "Ridge Turn", type: "junction", x: 590, y: 240 },
  { id: "J4", name: "River Bridge", type: "junction", x: 330, y: 130 },
  { id: "H1", name: "Mirpur District Hospital", type: "hospital", x: 200, y: 60 },
  { id: "H2", name: "Sundarpur CHC", type: "hospital", x: 430, y: 470 },
  { id: "H3", name: "Rampara Medical College", type: "hospital", x: 760, y: 330 },
];

export const NODES: GraphNode[] = rawNodes.map((n) => ({
  ...n,
  lat: 23.9 - n.y / 900,
  lng: 85.1 + n.x / 900,
}));

const rawEdges: [string, string][] = [
  ["V1", "J4"],
  ["V1", "H1"],
  ["V1", "J1"],
  ["J1", "H1"],
  ["J1", "J4"],
  ["J1", "V2"],
  ["V2", "V3"],
  ["V3", "J2"],
  ["J2", "J1"],
  ["J2", "H2"],
  ["H2", "V4"],
  ["V4", "J2"],
  ["V4", "H3"],
  ["J2", "J3"],
  ["J3", "H3"],
  ["J3", "V5"],
  ["V5", "H3"],
  ["J4", "V6"],
  ["V6", "J3"],
  ["J4", "J3"],
];

export const EDGES: GraphEdge[] = rawEdges.map(([from, to]) => {
  const a = NODES.find((n) => n.id === from)!;
  const b = NODES.find((n) => n.id === to)!;
  const dist = Math.hypot(a.x - b.x, a.y - b.y);
  return {
    edgeId: `E-${from}-${to}`,
    from,
    to,
    closed: false,
    minutes: Math.round(dist / 12),
  };
});

export const HOSPITALS: Hospital[] = [
  {
    id: "H1",
    name: "Mirpur District Hospital",
    nodeId: "H1",
    beds: 6,
    specialists: ["General", "Cardiology", "Trauma"],
    medicineStock: { Antivenom: 3, Adrenaline: 4, Insulin: 2, Oxygen: 8, Plasma: 2 },
  },
  {
    id: "H2",
    name: "Sundarpur CHC",
    nodeId: "H2",
    beds: 3,
    specialists: ["General", "Obstetrics", "Pediatrics"],
    medicineStock: { Antivenom: 2, Adrenaline: 1, Insulin: 3, Oxygen: 5, Plasma: 0 },
  },
  {
    id: "H3",
    name: "Rampara Medical College",
    nodeId: "H3",
    beds: 9,
    specialists: ["General", "Cardiology", "Trauma", "Obstetrics", "Pediatrics"],
    medicineStock: { Antivenom: 4, Adrenaline: 5, Insulin: 4, Oxygen: 10, Plasma: 6 },
  },
];

function ambulance(id: string, label: string, nodeId: string): Ambulance {
  const n = NODES.find((x) => x.id === nodeId)!;
  return {
    id,
    label,
    nodeId,
    x: n.x,
    y: n.y,
    lat: n.lat,
    lng: n.lng,
    status: "idle",
    patientId: null,
    hospitalId: null,
    path: [],
    legIndex: 0,
    legProgress: 0,
  };
}

export const AMBULANCES: Ambulance[] = [
  ambulance("A1", "MR-01 Mirpur", "H1"),
  ambulance("A2", "MR-02 Junction", "J1"),
  ambulance("A3", "MR-03 Sundarpur", "H2"),
  ambulance("A4", "MR-04 Rampara", "H3"),
];
