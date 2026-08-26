import { Request, Response } from "express";
import { dijkstra, findBestHospitalForPatient, findShortestPath } from "../algorithms/dijkstra.js";
import { generateDefaultGraph } from "../graph/generateGraph.js";
import { EdgeStatus, PatientRequirement } from "../graph/types.js";

// Global graph state instance
export const networkGraph = generateDefaultGraph();

/**
 * Returns the current active graph topology, nodes, edges, and hospitals.
 */
export async function getGraphHandler(_req: Request, res: Response): Promise<void> {
  try {
    const data = networkGraph.toJSON();
    res.json({
      success: true,
      data,
      stats: {
        nodeCount: data.nodes.length,
        edgeCount: data.edges.length,
        hospitalCount: data.hospitals?.length ?? 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to retrieve graph data",
    });
  }
}

/**
 * Calculates the shortest path between two nodes using Dijkstra's algorithm.
 * Supports both query params (GET) and JSON body (POST).
 */
export async function getShortestPathHandler(req: Request, res: Response): Promise<void> {
  try {
    const from = (req.query.from || req.body.from) as string;
    const to = (req.query.to || req.body.to) as string;

    if (!from || !to) {
      res.status(400).json({
        success: false,
        error: "Both 'from' and 'to' node IDs are required.",
      });
      return;
    }

    if (!networkGraph.hasNode(from)) {
      res.status(404).json({
        success: false,
        error: `Source node '${from}' does not exist in graph.`,
      });
      return;
    }

    if (!networkGraph.hasNode(to)) {
      res.status(404).json({
        success: false,
        error: `Destination node '${to}' does not exist in graph.`,
      });
      return;
    }

    const route = dijkstra(networkGraph, from, to);

    if (!route.found) {
      res.status(404).json({
        success: false,
        error: `No viable path found between '${from}' and '${to}' (roads may be blocked).`,
        data: route,
      });
      return;
    }

    const detailedRoute = findShortestPath(networkGraph, from, to);

    res.json({
      success: true,
      data: detailedRoute ?? route,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Internal error calculating shortest route",
    });
  }
}

/**
 * Recommends the optimal hospital destination for an incoming patient.
 */
export async function getBestHospitalHandler(req: Request, res: Response): Promise<void> {
  try {
    const { nodeId, tier, requiredSpecialist, requiredMedicine } = req.body;

    if (!nodeId) {
      res.status(400).json({
        success: false,
        error: "'nodeId' (patient location) is required.",
      });
      return;
    }

    if (!networkGraph.hasNode(nodeId)) {
      res.status(404).json({
        success: false,
        error: `Patient node '${nodeId}' does not exist in graph.`,
      });
      return;
    }

    const patientReq: PatientRequirement = {
      nodeId,
      tier: tier ?? 1,
      requiredSpecialist,
      requiredMedicine,
    };

    const recommendation = findBestHospitalForPatient(networkGraph, patientReq);

    if (!recommendation) {
      res.status(404).json({
        success: false,
        error: "No reachable hospital found for the patient.",
      });
      return;
    }

    res.json({
      success: true,
      data: recommendation,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Error finding optimal hospital recommendation",
    });
  }
}

/**
 * Toggles or updates an edge's status ('OPEN' | 'CONGESTED' | 'BLOCKED'), travel time, or reliability.
 */
export async function updateEdgeHandler(req: Request, res: Response): Promise<void> {
  try {
    const edgeId = req.params.edgeId || req.body.edgeId || req.body.id;
    const { status, travelTimeMin, minutes, reliability, closed } = req.body;

    if (!edgeId) {
      res.status(400).json({
        success: false,
        error: "Edge ID is required.",
      });
      return;
    }

    let updated = false;

    if (status !== undefined) {
      updated = networkGraph.setEdgeStatus(edgeId, status as EdgeStatus) || updated;
    } else if (closed !== undefined) {
      const computedStatus: EdgeStatus = closed ? "BLOCKED" : "OPEN";
      updated = networkGraph.setEdgeStatus(edgeId, computedStatus) || updated;
    }

    const newTime = travelTimeMin ?? minutes;
    if (newTime !== undefined && typeof newTime === "number") {
      updated = networkGraph.setEdgeTravelTime(edgeId, newTime) || updated;
    }

    if (reliability !== undefined && typeof reliability === "number") {
      updated = networkGraph.setEdgeReliability(edgeId, reliability) || updated;
    }

    if (!updated) {
      res.status(404).json({
        success: false,
        error: `Edge '${edgeId}' not found.`,
      });
      return;
    }

    const updatedEdge = networkGraph.getEdgeById(edgeId);

    res.json({
      success: true,
      message: `Edge ${edgeId} updated successfully.`,
      data: updatedEdge,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Error updating edge status",
    });
  }
}

/**
 * Resets the active graph to the default seed state.
 */
export async function resetGraphHandler(_req: Request, res: Response): Promise<void> {
  try {
    const defaultGraph = generateDefaultGraph();
    networkGraph.clear();

    defaultGraph.getAllNodes().forEach((n) => networkGraph.addNode(n));
    defaultGraph.getAllEdges().forEach((e) => networkGraph.addEdge(e, true));
    defaultGraph.getAllHospitals().forEach((h) => networkGraph.addHospital(h));

    res.json({
      success: true,
      message: "Graph reset to default initial state.",
      data: networkGraph.toJSON(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Failed to reset graph.",
    });
  }
}

/**
 * Health check endpoint.
 */
export async function healthCheckHandler(_req: Request, res: Response): Promise<void> {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
}
