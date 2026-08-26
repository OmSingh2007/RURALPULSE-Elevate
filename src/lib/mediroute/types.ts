export type Role = "dispatcher" | "ambulance" | "hospital";

export type NodeType = "village" | "hospital" | "junction";

export interface GraphNode {
  id: string;
  name: string;
  type: NodeType;
  x: number;
  y: number;
  lat: number;
  lng: number;
}

export interface GraphEdge {
  edgeId: string;
  from: string;
  to: string;
  closed: boolean;
  minutes: number;
}

export interface Hospital {
  id: string;
  name: string;
  nodeId: string;
  beds: number;
  specialists: string[];
  medicineStock: Record<string, number>;
}

export type AmbulanceStatus = "idle" | "enroute_patient" | "enroute_hospital";

export interface Ambulance {
  id: string;
  label: string;
  nodeId: string;
  x: number;
  y: number;
  lat: number;
  lng: number;
  status: AmbulanceStatus;
  patientId: string | null;
  hospitalId: string | null;
  path: string[];
  legIndex: number;
  legProgress: number;
}

export type PatientStatus = "waiting" | "assigned" | "enroute" | "delivered" | "unrouted";

export interface Patient {
  id: string;
  nodeId: string;
  tier: 1 | 2 | 3;
  symptoms: string[];
  requiredSpecialist: string;
  requiredMedicine: string;
  status: PatientStatus;
  ambulanceId: string | null;
  hospitalId: string | null;
  etaSeconds: number;
  ackedBy: string | null;
  createdAt: number;
}

export interface FeedEvent {
  id: string;
  kind: "criticalAlert" | "routingFailure" | "hospitalAck" | "dispatchUpdate";
  message: string;
  tier?: 1 | 2 | 3;
  patientId?: string;
  at: number;
}

export interface IncomingAlert {
  patientId: string;
  hospitalId: string;
  tier: 1 | 2 | 3;
  requiredSpecialist: string;
  requiredMedicine: string;
  etaSeconds: number;
  acked: boolean;
}

export interface WorldState {
  nodes: GraphNode[];
  edges: GraphEdge[];
  hospitals: Hospital[];
  ambulances: Ambulance[];
  patients: Patient[];
  feed: FeedEvent[];
  incoming: IncomingAlert[];
  connected: boolean;
}
