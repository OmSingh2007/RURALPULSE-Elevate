import { generateDefaultGraph } from "../../../backend/src/graph/generateGraph.js";
import { dijkstra, findShortestPath, findBestHospitalForPatient } from "../../../backend/src/algorithms/dijkstra.js";
import type { EdgeStatus, PatientRequirement } from "../../../backend/src/graph/types.js";

// Global graph state instance in the server process
export const networkGraph = generateDefaultGraph();

function jsonResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export async function handleApiRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method;

  // Handle CORS Preflight
  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }

  // 1. GET /api/health
  if (url.pathname === "/api/health") {
    return jsonResponse({
      status: "ok",
      timestamp: new Date().toISOString(),
      service: "RuralPulse / MediRoute Graph Routing Engine (SSR Intercept)",
    });
  }

  // 2. GET /api/graph & POST /api/graph/reset
  if (url.pathname === "/api/graph") {
    try {
      const data = networkGraph.toJSON();
      return jsonResponse({
        success: true,
        data,
        stats: {
          nodeCount: data.nodes.length,
          edgeCount: data.edges.length,
          hospitalCount: data.hospitals?.length ?? 0,
        },
      });
    } catch (error) {
      return jsonResponse({ success: false, error: "Failed to retrieve graph data" }, 500);
    }
  }

  if (url.pathname === "/api/graph/reset" && method === "POST") {
    try {
      const defaultGraph = generateDefaultGraph();
      networkGraph.clear();

      defaultGraph.getAllNodes().forEach((n) => networkGraph.addNode(n));
      defaultGraph.getAllEdges().forEach((e) => networkGraph.addEdge(e, true));
      defaultGraph.getAllHospitals().forEach((h) => networkGraph.addHospital(h));

      return jsonResponse({
        success: true,
        message: "Graph reset to default initial state.",
        data: networkGraph.toJSON(),
      });
    } catch (error) {
      return jsonResponse({ success: false, error: "Failed to reset graph." }, 500);
    }
  }

  // 3. GET/POST /api/route/shortest-path
  if (url.pathname === "/api/route/shortest-path") {
    try {
      let from = url.searchParams.get("from");
      let to = url.searchParams.get("to");

      if (method === "POST") {
        const body = await request.clone().json().catch(() => ({}));
        from = from || body.from;
        to = to || body.to;
      }

      if (!from || !to) {
        return jsonResponse({ success: false, error: "Both 'from' and 'to' node IDs are required." }, 400);
      }

      if (!networkGraph.hasNode(from)) {
        return jsonResponse({ success: false, error: `Source node '${from}' does not exist in graph.` }, 404);
      }

      if (!networkGraph.hasNode(to)) {
        return jsonResponse({ success: false, error: `Destination node '${to}' does not exist in graph.` }, 404);
      }

      const route = dijkstra(networkGraph, from, to);

      if (!route.found) {
        return jsonResponse({
          success: false,
          error: `No viable path found between '${from}' and '${to}' (roads may be blocked).`,
          data: route,
        }, 404);
      }

      const detailedRoute = findShortestPath(networkGraph, from, to);

      return jsonResponse({
        success: true,
        data: detailedRoute ?? route,
      });
    } catch (error) {
      return jsonResponse({ success: false, error: "Internal error calculating shortest route" }, 500);
    }
  }

  // 4. POST /api/route/best-hospital
  if (url.pathname === "/api/route/best-hospital" && method === "POST") {
    try {
      const body = await request.clone().json().catch(() => ({}));
      const { nodeId, tier, requiredSpecialist, requiredMedicine } = body;

      if (!nodeId) {
        return jsonResponse({ success: false, error: "'nodeId' (patient location) is required." }, 400);
      }

      if (!networkGraph.hasNode(nodeId)) {
        return jsonResponse({ success: false, error: `Patient node '${nodeId}' does not exist in graph.` }, 404);
      }

      const patientReq: PatientRequirement = {
        nodeId,
        tier: tier ?? 1,
        requiredSpecialist,
        requiredMedicine,
      };

      const recommendation = findBestHospitalForPatient(networkGraph, patientReq);

      if (!recommendation) {
        return jsonResponse({ success: false, error: "No reachable hospital found for the patient." }, 404);
      }

      return jsonResponse({
        success: true,
        data: recommendation,
      });
    } catch (error) {
      return jsonResponse({ success: false, error: "Error finding optimal hospital recommendation" }, 500);
    }
  }

  // 5. PATCH /api/edge/:edgeId and POST /api/edge/toggle
  const edgeMatch = url.pathname.match(/^\/api\/edge\/([^\/]+)$/);
  if ((edgeMatch && method === "PATCH") || (url.pathname === "/api/edge/toggle" && method === "POST")) {
    try {
      const body = await request.clone().json().catch(() => ({}));
      const edgeId = edgeMatch ? edgeMatch[1] : (body.edgeId || body.id);
      const { status, travelTimeMin, minutes, reliability, closed } = body;

      if (!edgeId) {
        return jsonResponse({ success: false, error: "Edge ID is required." }, 400);
      }

      let updated = false;

      // Handle custom toggle behavior for POST /api/edge/toggle
      if (url.pathname === "/api/edge/toggle") {
        let computedStatus: EdgeStatus;
        if (status !== undefined) {
          computedStatus = status as EdgeStatus;
        } else if (closed !== undefined) {
          computedStatus = closed ? "BLOCKED" : "OPEN";
        } else {
          // Toggle OPEN <-> BLOCKED
          const existing = networkGraph.getEdgeById(edgeId);
          computedStatus = existing?.status === "BLOCKED" ? "OPEN" : "BLOCKED";
        }
        updated = networkGraph.setEdgeStatus(edgeId, computedStatus);
      } else {
        // Standard PATCH updates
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
      }

      if (!updated) {
        return jsonResponse({ success: false, error: `Edge '${edgeId}' not found.` }, 404);
      }

      const updatedEdge = networkGraph.getEdgeById(edgeId);

      return jsonResponse({
        success: true,
        message: `Edge ${edgeId} updated successfully.`,
        data: updatedEdge,
      });
    } catch (error) {
      return jsonResponse({ success: false, error: "Error updating edge status" }, 500);
    }
  }

  // Endpoint not found
  return jsonResponse({ success: false, error: "Endpoint not found" }, 404);
}
