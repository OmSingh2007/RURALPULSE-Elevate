export type NodeType = "village" | "hospital" | "junction";

export type EdgeStatus = "OPEN" | "CONGESTED" | "BLOCKED";

export type Node = {
  id: string;
  name?: string;
  lat: number;
  lng: number;
  type: "village" | "hospital" | "junction";
  region: string;
  x?: number;
  y?: number;
};

export type Edge = {
  id: string;
  from: string;
  to: string;
  distanceKm: number;
  travelTimeMin: number;
  status: "OPEN" | "CONGESTED" | "BLOCKED";
  reliability: number;
  // Compatibility aliases
  edgeId?: string;
  minutes?: number;
  closed?: boolean;
};

export type Graph = {
  nodes: Node[];
  edges: Edge[];
  hospitals?: Hospital[];
};

export type GraphData = Graph;

export type Hospital = {
  id: string;
  name: string;
  nodeId: string;
  beds: number;
  specialists: string[];
  medicineStock: Record<string, number>;
};

export interface DijkstraResult {
  path: string[];           // ordered list of node IDs from source to target
  totalDistanceKm: number;
  totalTimeMin: number;
  nodesExplored: number;
  executionTimeMs: number;
  found: boolean;           // false if no path exists
}

export interface RouteResult extends DijkstraResult {
  nodes: Node[];
  edgesTraversed: Edge[];
  effectiveCost: number;
  overallReliability: number;
}

export interface DispatchRecommendation {
  hospital: Hospital;
  patientNodeId: string;
  path: string[];
  etaMinutes: number;
  score: number;
  feasible: boolean;
  reason?: string;
}

export interface PatientRequirement {
  nodeId: string;
  tier: 1 | 2 | 3;
  requiredSpecialist?: string;
  requiredMedicine?: string;
}
