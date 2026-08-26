import { Router } from "express";
import {
  getBestHospitalHandler,
  getGraphHandler,
  getShortestPathHandler,
  healthCheckHandler,
  resetGraphHandler,
  updateEdgeHandler,
} from "./route.controller.js";

const router = Router();

// Health Check
router.get("/health", healthCheckHandler);

// Graph inspection & reset
router.get("/graph", getGraphHandler);
router.post("/graph/reset", resetGraphHandler);

// Pathfinding & routing
router.get("/route/shortest-path", getShortestPathHandler);
router.post("/route/shortest-path", getShortestPathHandler);
router.post("/route/best-hospital", getBestHospitalHandler);

// Dynamic edge & condition updates
router.patch("/edge/:edgeId", updateEdgeHandler);
router.post("/edge/toggle", updateEdgeHandler);

export default router;
