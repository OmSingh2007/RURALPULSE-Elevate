import { Graph } from "./Graph.js";
import { Edge, Hospital, Node } from "./types.js";

/**
 * Default Seed Nodes with geographical coordinates, region, and type.
 */
export const DEFAULT_NODES: Node[] = [
  {
    id: "V1",
    name: "Bansera",
    type: "village",
    region: "Mirpur North",
    x: 90,
    y: 120,
    lat: 23.76667,
    lng: 85.20000,
  },
  {
    id: "V2",
    name: "Kotli",
    type: "village",
    region: "Central District",
    x: 100,
    y: 330,
    lat: 23.53333,
    lng: 85.21111,
  },
  {
    id: "V3",
    name: "Sundarpur",
    type: "village",
    region: "Sundarpur South",
    x: 250,
    y: 470,
    lat: 23.37778,
    lng: 85.37778,
  },
  {
    id: "V4",
    name: "Deogaon",
    type: "village",
    region: "Sundarpur South",
    x: 520,
    y: 500,
    lat: 23.34444,
    lng: 85.67778,
  },
  {
    id: "V5",
    name: "Rampara",
    type: "village",
    region: "Rampara East",
    x: 700,
    y: 130,
    lat: 23.75556,
    lng: 85.87778,
  },
  {
    id: "V6",
    name: "Chandwa",
    type: "village",
    region: "Mirpur North",
    x: 470,
    y: 70,
    lat: 23.82222,
    lng: 85.62222,
  },
  {
    id: "J1",
    name: "Mirpur Junction",
    type: "junction",
    region: "Mirpur North",
    x: 230,
    y: 230,
    lat: 23.64444,
    lng: 85.35556,
  },
  {
    id: "J2",
    name: "Salt Pan Crossing",
    type: "junction",
    region: "Central District",
    x: 390,
    y: 350,
    lat: 23.51111,
    lng: 85.53333,
  },
  {
    id: "J3",
    name: "Ridge Turn",
    type: "junction",
    region: "Rampara East",
    x: 590,
    y: 240,
    lat: 23.63333,
    lng: 85.75556,
  },
  {
    id: "J4",
    name: "River Bridge",
    type: "junction",
    region: "Mirpur North",
    x: 330,
    y: 130,
    lat: 23.75556,
    lng: 85.46667,
  },
  {
    id: "H1",
    name: "Mirpur District Hospital",
    type: "hospital",
    region: "Mirpur North",
    x: 200,
    y: 60,
    lat: 23.83333,
    lng: 85.32222,
  },
  {
    id: "H2",
    name: "Sundarpur CHC",
    type: "hospital",
    region: "Sundarpur South",
    x: 430,
    y: 470,
    lat: 23.37778,
    lng: 85.57778,
  },
  {
    id: "H3",
    name: "Rampara Medical College",
    type: "hospital",
    region: "Rampara East",
    x: 760,
    y: 330,
    lat: 23.53333,
    lng: 85.94444,
  },
];

const RAW_EDGES: [string, string, number, number][] = [
  // [from, to, defaultMinutes, reliability]
  ["V1", "J4", 22, 0.92],
  ["V1", "H1", 10, 0.98],
  ["V1", "J1", 15, 0.95],
  ["J1", "H1", 14, 0.97],
  ["J1", "J4", 12, 0.94],
  ["J1", "V2", 14, 0.91],
  ["V2", "V3", 17, 0.88],
  ["V3", "J2", 15, 0.93],
  ["J2", "J1", 17, 0.96],
  ["J2", "H2", 10, 0.99],
  ["H2", "V4", 8, 0.94],
  ["V4", "J2", 16, 0.90],
  ["V4", "H3", 24, 0.87],
  ["J2", "J3", 19, 0.93],
  ["J3", "H3", 16, 0.97],
  ["J3", "V5", 14, 0.92],
  ["V5", "H3", 17, 0.96],
  ["J4", "V6", 13, 0.95],
  ["V6", "J3", 18, 0.89],
  ["J4", "J3", 24, 0.91],
];

export const DEFAULT_EDGES: Edge[] = RAW_EDGES.map(
  ([from, to, minutes, reliability]) => {
    const nodeA = DEFAULT_NODES.find((n) => n.id === from);
    const nodeB = DEFAULT_NODES.find((n) => n.id === to);
    const distPx =
      nodeA && nodeB ? Math.hypot(nodeA.x! - nodeB.x!, nodeA.y! - nodeB.y!) : 100;
    const distanceKm = Number((distPx / 18).toFixed(1));

    return {
      id: `E-${from}-${to}`,
      edgeId: `E-${from}-${to}`,
      from,
      to,
      distanceKm,
      travelTimeMin: minutes,
      minutes,
      status: "OPEN",
      closed: false,
      reliability,
    };
  }
);

export const DEFAULT_HOSPITALS: Hospital[] = [
  {
    id: "H1",
    name: "Mirpur District Hospital",
    nodeId: "H1",
    beds: 6,
    specialists: ["General", "Cardiology", "Trauma"],
    medicineStock: {
      Antivenom: 3,
      Adrenaline: 4,
      Insulin: 2,
      Oxygen: 8,
      Plasma: 2,
    },
  },
  {
    id: "H2",
    name: "Sundarpur CHC",
    nodeId: "H2",
    beds: 3,
    specialists: ["General", "Obstetrics", "Pediatrics"],
    medicineStock: {
      Antivenom: 2,
      Adrenaline: 1,
      Insulin: 3,
      Oxygen: 5,
      Plasma: 0,
    },
  },
  {
    id: "H3",
    name: "Rampara Medical College",
    nodeId: "H3",
    beds: 12,
    specialists: ["General", "Cardiology", "Trauma", "Obstetrics", "Pediatrics"],
    medicineStock: {
      Antivenom: 5,
      Adrenaline: 6,
      Insulin: 5,
      Oxygen: 14,
      Plasma: 6,
    },
  },
];

/**
 * Builds and returns the default RuralPulse graph instance.
 */
export function generateDefaultGraph(): Graph {
  const graph = new Graph();
  DEFAULT_NODES.forEach((node) => graph.addNode(node));
  DEFAULT_EDGES.forEach((edge) => graph.addEdge(edge, true));
  DEFAULT_HOSPITALS.forEach((hospital) => graph.addHospital(hospital));
  return graph;
}

/**
 * Generates a mock connected graph with regions and custom road statuses.
 */
export function generateRandomGraph(
  nodeCount: number = 20,
  edgeDensity: number = 2
): Graph {
  const graph = new Graph();
  const regions = ["North District", "Central Basin", "South Valley", "East Plateau"];

  for (let i = 0; i < nodeCount; i++) {
    const id = `N${i + 1}`;
    const isHospital = i % 7 === 0;
    const isJunction = i % 3 === 0 && !isHospital;
    const type = isHospital ? "hospital" : isJunction ? "junction" : "village";
    const region = regions[i % regions.length];

    const x = Math.floor(Math.random() * 800) + 50;
    const y = Math.floor(Math.random() * 500) + 50;

    const node: Node = {
      id,
      name: `${type.toUpperCase()} ${id}`,
      type,
      region,
      x,
      y,
      lat: Number((23.9 - y / 900).toFixed(5)),
      lng: Number((85.1 + x / 900).toFixed(5)),
    };
    graph.addNode(node);

    if (isHospital) {
      graph.addHospital({
        id,
        name: `Hospital ${id}`,
        nodeId: id,
        beds: Math.floor(Math.random() * 10) + 2,
        specialists: ["General", "Trauma"],
        medicineStock: { Oxygen: 10, Antivenom: 4 },
      });
    }
  }

  const nodes = graph.getAllNodes();
  for (let i = 0; i < nodes.length - 1; i++) {
    const u = nodes[i];
    const v = nodes[i + 1];
    const dist = Math.hypot(u.x! - v.x!, u.y! - v.y!);
    const travelTimeMin = Math.max(1, Math.round(dist / 12));
    graph.addEdge(
      {
        id: `E-${u.id}-${v.id}`,
        edgeId: `E-${u.id}-${v.id}`,
        from: u.id,
        to: v.id,
        distanceKm: Number((dist / 18).toFixed(1)),
        travelTimeMin,
        minutes: travelTimeMin,
        status: "OPEN",
        closed: false,
        reliability: 0.95,
      },
      true
    );
  }

  const extraEdges = Math.floor(nodeCount * edgeDensity);
  for (let i = 0; i < extraEdges; i++) {
    const u = nodes[Math.floor(Math.random() * nodes.length)];
    const v = nodes[Math.floor(Math.random() * nodes.length)];
    if (u.id !== v.id && !graph.getEdge(u.id, v.id)) {
      const dist = Math.hypot(u.x! - v.x!, u.y! - v.y!);
      const travelTimeMin = Math.max(1, Math.round(dist / 12));
      const rand = Math.random();
      const status = rand < 0.1 ? "BLOCKED" : rand < 0.25 ? "CONGESTED" : "OPEN";

      graph.addEdge(
        {
          id: `E-${u.id}-${v.id}`,
          edgeId: `E-${u.id}-${v.id}`,
          from: u.id,
          to: v.id,
          distanceKm: Number((dist / 18).toFixed(1)),
          travelTimeMin,
          minutes: travelTimeMin,
          status,
          closed: status === "BLOCKED",
          reliability: Number((0.75 + Math.random() * 0.24).toFixed(2)),
        },
        true
      );
    }
  }

  return graph;
}
