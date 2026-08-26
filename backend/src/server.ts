import cors from "cors";
import dotenv from "dotenv";
import express, { NextFunction, Request, Response } from "express";
import apiRoutes from "./api/route.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Middlewares
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.originalUrl}`);
  next();
});

// Mount API routes
app.use("/api", apiRoutes);

// Root summary endpoint
app.get("/", (_req: Request, res: Response) => {
  res.json({
    service: "RuralPulse / MediRoute Graph Routing Engine",
    status: "online",
    endpoints: {
      health: "GET /api/health",
      getGraph: "GET /api/graph",
      resetGraph: "POST /api/graph/reset",
      shortestPathGet: "GET /api/route/shortest-path?from=V1&to=H1&avoidClosed=true",
      shortestPathPost: "POST /api/route/shortest-path",
      bestHospital: "POST /api/route/best-hospital",
      updateEdge: "PATCH /api/edge/:edgeId",
      toggleEdge: "POST /api/edge/toggle",
    },
  });
});

// 404 Handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: "Endpoint not found",
  });
});

// Error handling middleware
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled server error:", err);
  res.status(500).json({
    success: false,
    error: "Internal Server Error",
    message: err.message,
  });
});

// Start Server
if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`🚀 RuralPulse Backend Engine Running`);
    console.log(`🌐 Server Port: http://localhost:${PORT}`);
    console.log(`📍 API Base:   http://localhost:${PORT}/api`);
    console.log(`=========================================`);
  });
}

export default app;
