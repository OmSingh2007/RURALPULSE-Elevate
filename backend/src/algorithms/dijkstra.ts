import { Graph as GraphClass } from "../graph/Graph.js";
import {
  DijkstraResult,
  DispatchRecommendation,
  Edge,
  Graph,
  Hospital,
  Node,
  PatientRequirement,
  RouteResult,
} from "../graph/types.js";
import { PriorityQueue } from "./PriorityQueue.js";

/**
 * Computes the shortest path between sourceNodeId and targetNodeId in a Graph
 * using Dijkstra's Algorithm backed by a Binary Min-Heap Priority Queue.
 *
 * @param graph - Graph object { nodes: Node[], edges: Edge[] } or Graph instance
 * @param sourceNodeId - Starting node ID
 * @param targetNodeId - Destination node ID
 * @returns DijkstraResult containing path, totalDistanceKm, totalTimeMin, nodesExplored, executionTimeMs, and found
 */
export function dijkstra(
  graph: Graph | GraphClass,
  sourceNodeId: string,
  targetNodeId: string
): DijkstraResult {
  const startTime = performance.now();

  // Normalize nodes and edges from either Graph object or Graph class instance
  const nodes: Node[] = "getAllNodes" in graph ? graph.getAllNodes() : graph.nodes;
  const edges: Edge[] = "getAllEdges" in graph ? graph.getAllEdges() : graph.edges;

  const nodeMap = new Map<string, Node>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  // Check if both nodes exist in the graph
  if (!nodeMap.has(sourceNodeId) || !nodeMap.has(targetNodeId)) {
    return {
      path: [],
      totalDistanceKm: 0,
      totalTimeMin: 0,
      nodesExplored: 0,
      executionTimeMs: Number((performance.now() - startTime).toFixed(3)),
      found: false,
    };
  }

  // Handle trivial same-node case
  if (sourceNodeId === targetNodeId) {
    return {
      path: [sourceNodeId],
      totalDistanceKm: 0,
      totalTimeMin: 0,
      nodesExplored: 1,
      executionTimeMs: Number((performance.now() - startTime).toFixed(3)),
      found: true,
    };
  }

  // Build adjacency list (handling bidirectional road traversal & filtering BLOCKED roads)
  const adjacency = new Map<string, { to: string; edge: Edge; weight: number }[]>();
  for (const node of nodes) {
    adjacency.set(node.id, []);
  }

  for (const edge of edges) {
    // Skip blocked / closed edges
    if (edge.status === "BLOCKED" || edge.closed) {
      continue;
    }

    const travelTime = edge.travelTimeMin ?? edge.minutes ?? 1;
    const weight = edge.status === "CONGESTED" ? travelTime * 1.6 : travelTime;

    if (adjacency.has(edge.from)) {
      adjacency.get(edge.from)!.push({ to: edge.to, edge, weight });
    }
    // Also include reverse direction for road network connectivity
    if (adjacency.has(edge.to)) {
      adjacency.get(edge.to)!.push({ to: edge.from, edge, weight });
    }
  }

  const distances = new Map<string, number>();
  const previous = new Map<string, { prevId: string; edge: Edge }>();
  const visited = new Set<string>();
  const pq = new PriorityQueue<string>();

  for (const node of nodes) {
    distances.set(node.id, Infinity);
  }

  distances.set(sourceNodeId, 0);
  pq.insert(sourceNodeId, 0);

  let nodesExplored = 0;
  let targetFound = false;

  while (!pq.isEmpty()) {
    const minNode = pq.extractMin();
    if (!minNode) break;

    const currentId = minNode.element;
    const currentDist = minNode.priority;

    // Skip stale priority queue entries
    if (visited.has(currentId)) continue;
    visited.add(currentId);
    nodesExplored++;

    // Reached target destination with shortest path guaranteed
    if (currentId === targetNodeId) {
      targetFound = true;
      break;
    }

    // Remaining nodes are unreachable
    if (currentDist === Infinity) break;

    const neighbors = adjacency.get(currentId) || [];
    for (const { to: neighborId, edge, weight } of neighbors) {
      if (visited.has(neighborId)) continue;

      const newDist = currentDist + weight;
      if (newDist < (distances.get(neighborId) ?? Infinity)) {
        distances.set(neighborId, newDist);
        previous.set(neighborId, { prevId: currentId, edge });
        pq.insert(neighborId, newDist);
      }
    }
  }

  const executionTimeMs = Number((performance.now() - startTime).toFixed(3));

  if (!targetFound && (!distances.has(targetNodeId) || distances.get(targetNodeId) === Infinity)) {
    return {
      path: [],
      totalDistanceKm: 0,
      totalTimeMin: 0,
      nodesExplored,
      executionTimeMs,
      found: false,
    };
  }

  // Reconstruct path from target back to source
  const path: string[] = [];
  const edgesTraversed: Edge[] = [];
  let curr = targetNodeId;

  while (curr !== sourceNodeId) {
    path.unshift(curr);
    const step = previous.get(curr);
    if (!step) {
      return {
        path: [],
        totalDistanceKm: 0,
        totalTimeMin: 0,
        nodesExplored,
        executionTimeMs,
        found: false,
      };
    }
    edgesTraversed.unshift(step.edge);
    curr = step.prevId;
  }
  path.unshift(sourceNodeId);

  const totalDistanceKm = Number(
    edgesTraversed.reduce((sum, e) => sum + (e.distanceKm ?? 0), 0).toFixed(2)
  );

  const totalTimeMin = Number(
    edgesTraversed
      .reduce((sum, e) => {
        const time = e.travelTimeMin ?? e.minutes ?? 0;
        return sum + (e.status === "CONGESTED" ? time * 1.6 : time);
      }, 0)
      .toFixed(2)
  );

  return {
    path,
    totalDistanceKm,
    totalTimeMin,
    nodesExplored,
    executionTimeMs,
    found: true,
  };
}

/**
 * Detailed route calculation returning full Node objects and reliability metrics.
 */
export function findShortestPath(
  graph: Graph | GraphClass,
  sourceId: string,
  targetId: string
): RouteResult | null {
  const result = dijkstra(graph, sourceId, targetId);
  if (!result.found) return null;

  const nodes: Node[] = "getAllNodes" in graph ? graph.getAllNodes() : graph.nodes;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const pathNodes: Node[] = result.path
    .map((id) => nodeMap.get(id))
    .filter((n): n is Node => n !== undefined);

  // Retrieve edges traversed
  const edges: Edge[] = "getAllEdges" in graph ? graph.getAllEdges() : graph.edges;
  const edgesTraversed: Edge[] = [];
  let overallReliability = 1.0;

  for (let i = 0; i < result.path.length - 1; i++) {
    const from = result.path[i];
    const to = result.path[i + 1];
    const edge = edges.find(
      (e) => (e.from === from && e.to === to) || (e.from === to && e.to === from)
    );
    if (edge) {
      edgesTraversed.push(edge);
      overallReliability *= edge.reliability ?? 1.0;
    }
  }

  return {
    ...result,
    nodes: pathNodes,
    edgesTraversed,
    effectiveCost: result.totalTimeMin,
    overallReliability: Number(overallReliability.toFixed(2)),
  };
}

/**
 * Evaluates all reachable hospitals and returns the optimal hospital match.
 */
export function findBestHospitalForPatient(
  graph: Graph | GraphClass,
  patient: PatientRequirement
): DispatchRecommendation | null {
  const hospitals: Hospital[] =
    "getAllHospitals" in graph
      ? graph.getAllHospitals()
      : (graph as any).hospitals ?? [];

  if (hospitals.length === 0) return null;

  const evaluated: DispatchRecommendation[] = [];

  for (const hospital of hospitals) {
    const route = dijkstra(graph, patient.nodeId, hospital.nodeId);
    if (!route.found) continue;

    const hasBeds = hospital.beds > 0;
    const hasSpecialist = patient.requiredSpecialist
      ? hospital.specialists.includes(patient.requiredSpecialist) ||
        hospital.specialists.includes("General")
      : true;

    const hasExactSpecialist = patient.requiredSpecialist
      ? hospital.specialists.includes(patient.requiredSpecialist)
      : true;

    const hasMedicine = patient.requiredMedicine
      ? (hospital.medicineStock[patient.requiredMedicine] ?? 0) > 0
      : true;

    let feasible = hasBeds;
    let reason = "Optimal facility matched";

    if (!hasBeds) {
      feasible = false;
      reason = "No available beds";
    } else if (!hasMedicine) {
      feasible = false;
      reason = `Missing required medicine (${patient.requiredMedicine})`;
    } else if (!hasSpecialist) {
      feasible = false;
      reason = `Missing required specialist (${patient.requiredSpecialist})`;
    }

    let score = route.totalTimeMin;
    if (!hasExactSpecialist && hasSpecialist) {
      score += 15;
    }
    if (!hasMedicine) {
      score += 100;
    }
    if (!hasBeds) {
      score += 200;
    }

    score -= Math.min(5, hospital.beds * 0.5);

    evaluated.push({
      hospital,
      patientNodeId: patient.nodeId,
      path: route.path,
      etaMinutes: route.totalTimeMin,
      score: Number(score.toFixed(2)),
      feasible,
      reason,
    });
  }

  if (evaluated.length === 0) return null;

  evaluated.sort((a, b) => {
    if (a.feasible && !b.feasible) return -1;
    if (!a.feasible && b.feasible) return 1;
    return a.score - b.score;
  });

  return evaluated[0];
}
