import { Edge, EdgeStatus, GraphData, Hospital, Node } from "./types.js";

/**
 * Adjacency-list Graph class for rural emergency routing.
 * Manages nodes, directional/bidirectional edges, dynamic statuses, and hospitals.
 */
export class Graph {
  private nodes: Map<string, Node> = new Map();
  private adjacency: Map<string, Map<string, Edge>> = new Map();
  private edgesById: Map<string, Edge> = new Map();
  private hospitals: Map<string, Hospital> = new Map();

  constructor() {}

  /**
   * Adds or updates a node in the graph.
   */
  public addNode(node: Node): void {
    this.nodes.set(node.id, { ...node });
    if (!this.adjacency.has(node.id)) {
      this.adjacency.set(node.id, new Map());
    }
  }

  /**
   * Returns a node by ID.
   */
  public getNode(id: string): Node | undefined {
    return this.nodes.get(id);
  }

  /**
   * Checks if node exists in graph.
   */
  public hasNode(id: string): boolean {
    return this.nodes.has(id);
  }

  /**
   * Returns all nodes in the graph.
   */
  public getAllNodes(): Node[] {
    return Array.from(this.nodes.values());
  }

  /**
   * Normalizes an Edge object, populating fallback and alias fields.
   */
  private normalizeEdge(edge: Edge): Edge {
    const id = edge.id || edge.edgeId || `E-${edge.from}-${edge.to}`;
    const travelTimeMin = edge.travelTimeMin ?? edge.minutes ?? 5;
    const status: EdgeStatus =
      edge.status ?? (edge.closed ? "BLOCKED" : "OPEN");
    const distanceKm =
      edge.distanceKm ?? Number((travelTimeMin * 0.8).toFixed(1));
    const reliability = edge.reliability ?? 0.95;

    return {
      ...edge,
      id,
      edgeId: id,
      travelTimeMin,
      minutes: travelTimeMin,
      status,
      closed: status === "BLOCKED",
      distanceKm,
      reliability,
    };
  }

  /**
   * Adds an edge to the graph. By default adds bidirectionally.
   */
  public addEdge(edge: Edge, bidirectional: boolean = true): void {
    const normalized = this.normalizeEdge(edge);

    if (!this.adjacency.has(normalized.from)) {
      this.adjacency.set(normalized.from, new Map());
    }
    if (!this.adjacency.has(normalized.to)) {
      this.adjacency.set(normalized.to, new Map());
    }

    this.adjacency.get(normalized.from)!.set(normalized.to, normalized);
    this.edgesById.set(normalized.id, normalized);

    if (bidirectional) {
      const revId = normalized.id.endsWith("-rev")
        ? normalized.id
        : `${normalized.id}-rev`;
      const reverseEdge: Edge = {
        ...normalized,
        id: revId,
        edgeId: revId,
        from: normalized.to,
        to: normalized.from,
      };
      this.adjacency.get(normalized.to)!.set(normalized.from, reverseEdge);
    }
  }

  /**
   * Retrieves an edge between two connected nodes.
   */
  public getEdge(from: string, to: string): Edge | undefined {
    return this.adjacency.get(from)?.get(to);
  }

  /**
   * Retrieves an edge by unique identifier.
   */
  public getEdgeById(id: string): Edge | undefined {
    return this.edgesById.get(id);
  }

  /**
   * Returns all primary edges in the graph.
   */
  public getAllEdges(): Edge[] {
    return Array.from(this.edgesById.values());
  }

  /**
   * Returns the neighbors of a node along with traversal costs.
   * If allowBlocked is false (default), BLOCKED edges are omitted.
   */
  public getNeighbors(
    nodeId: string,
    options: { allowBlocked?: boolean; useCongestionPenalty?: boolean } = {}
  ): { node: Node; edge: Edge; cost: number }[] {
    const neighborsMap = this.adjacency.get(nodeId);
    if (!neighborsMap) return [];

    const { allowBlocked = false, useCongestionPenalty = true } = options;
    const neighbors: { node: Node; edge: Edge; cost: number }[] = [];

    for (const [targetId, edge] of neighborsMap.entries()) {
      if (!allowBlocked && edge.status === "BLOCKED") {
        continue;
      }

      const targetNode = this.nodes.get(targetId);
      if (!targetNode) continue;

      let cost = edge.travelTimeMin;
      if (useCongestionPenalty && edge.status === "CONGESTED") {
        cost = cost * 1.6; // 60% delay when road is congested
      }

      neighbors.push({
        node: targetNode,
        edge,
        cost: Number(cost.toFixed(2)),
      });
    }

    return neighbors;
  }

  /**
   * Updates an edge's status ('OPEN' | 'CONGESTED' | 'BLOCKED').
   */
  public setEdgeStatus(id: string, status: EdgeStatus): boolean {
    let updated = false;

    for (const [_, targets] of this.adjacency) {
      for (const [_, edge] of targets) {
        if (
          edge.id === id ||
          edge.edgeId === id ||
          edge.id === `${id}-rev` ||
          id === `${edge.id}-rev`
        ) {
          edge.status = status;
          edge.closed = status === "BLOCKED";
          updated = true;
        }
      }
    }

    const direct = this.edgesById.get(id);
    if (direct) {
      direct.status = status;
      direct.closed = status === "BLOCKED";
      updated = true;
    }

    return updated;
  }

  /**
   * Updates an edge's travel time in minutes.
   */
  public setEdgeTravelTime(id: string, travelTimeMin: number): boolean {
    let updated = false;

    for (const [_, targets] of this.adjacency) {
      for (const [_, edge] of targets) {
        if (
          edge.id === id ||
          edge.edgeId === id ||
          edge.id === `${id}-rev` ||
          id === `${edge.id}-rev`
        ) {
          edge.travelTimeMin = travelTimeMin;
          edge.minutes = travelTimeMin;
          updated = true;
        }
      }
    }

    const direct = this.edgesById.get(id);
    if (direct) {
      direct.travelTimeMin = travelTimeMin;
      direct.minutes = travelTimeMin;
      updated = true;
    }

    return updated;
  }

  /**
   * Updates an edge's reliability score (0.0 to 1.0).
   */
  public setEdgeReliability(id: string, reliability: number): boolean {
    let updated = false;

    for (const [_, targets] of this.adjacency) {
      for (const [_, edge] of targets) {
        if (
          edge.id === id ||
          edge.edgeId === id ||
          edge.id === `${id}-rev` ||
          id === `${edge.id}-rev`
        ) {
          edge.reliability = reliability;
          updated = true;
        }
      }
    }

    const direct = this.edgesById.get(id);
    if (direct) {
      direct.reliability = reliability;
      updated = true;
    }

    return updated;
  }

  /**
   * Adds hospital metadata linked to a node.
   */
  public addHospital(hospital: Hospital): void {
    this.hospitals.set(hospital.id, { ...hospital });
  }

  /**
   * Retrieves hospital data by hospital ID or nodeId.
   */
  public getHospital(id: string): Hospital | undefined {
    return this.hospitals.get(id);
  }

  /**
   * Returns all hospitals registered in the graph.
   */
  public getAllHospitals(): Hospital[] {
    return Array.from(this.hospitals.values());
  }

  /**
   * Serializes the graph to JSON format matching the schema.
   */
  public toJSON(): GraphData {
    return {
      nodes: this.getAllNodes(),
      edges: this.getAllEdges(),
      hospitals: this.getAllHospitals(),
    };
  }

  /**
   * Deserializes graph from JSON data.
   */
  public static fromJSON(data: GraphData): Graph {
    const graph = new Graph();
    data.nodes.forEach((n) => graph.addNode(n));
    data.edges.forEach((e) => graph.addEdge(e, true));
    if (data.hospitals) {
      data.hospitals.forEach((h) => graph.addHospital(h));
    }
    return graph;
  }

  /**
   * Clears the graph.
   */
  public clear(): void {
    this.nodes.clear();
    this.adjacency.clear();
    this.edgesById.clear();
    this.hospitals.clear();
  }
}
