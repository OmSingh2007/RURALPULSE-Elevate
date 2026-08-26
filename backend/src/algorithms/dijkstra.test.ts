import { dijkstra } from "./dijkstra.js";
import { generateDefaultGraph } from "../graph/generateGraph.js";
import { Edge, Graph as GraphType, Node } from "../graph/types.js";

function runTests() {
  console.log("=================================================");
  console.log("🧪 DIJKSTRA ALGORITHM COMPREHENSIVE TEST SUITE");
  console.log("=================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, details?: string) {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName}${details ? ` -> ${details}` : ""}`);
      failed++;
    }
  }

  const graph = generateDefaultGraph();

  // Test 1: Direct Edge Routing (V1 -> H1)
  console.log("--- Test Suite 1: Basic Pathfinding ---");
  const test1 = dijkstra(graph, "V1", "H1");
  assert(test1.found === true, "V1 to H1 path found");
  assert(JSON.stringify(test1.path) === JSON.stringify(["V1", "H1"]), "V1 to H1 path is ['V1', 'H1']", `Got: ${test1.path}`);
  assert(test1.totalTimeMin === 10, "V1 to H1 travel time is 10 min", `Got: ${test1.totalTimeMin}`);
  assert(test1.totalDistanceKm === 7, "V1 to H1 distance is 7 km", `Got: ${test1.totalDistanceKm}`);
  assert(test1.nodesExplored >= 2, "Nodes explored is tracked", `Got: ${test1.nodesExplored}`);
  assert(typeof test1.executionTimeMs === "number" && test1.executionTimeMs >= 0, "Execution time is valid ms");

  // Test 2: Multi-Hop Routing (V1 -> H3)
  console.log("\n--- Test Suite 2: Multi-Hop Shortest Path ---");
  const test2 = dijkstra(graph, "V1", "H3");
  assert(test2.found === true, "V1 to H3 path found");
  assert(test2.path[0] === "V1" && test2.path[test2.path.length - 1] === "H3", "Starts at V1 and ends at H3");
  assert(test2.path.length >= 3, "Multi-hop path contains intermediate junctions", `Path: ${test2.path.join(" -> ")}`);
  assert(test2.totalTimeMin > 0 && test2.totalDistanceKm > 0, "Distance and time are positive numbers");

  // Test 3: Same Node Source & Destination
  console.log("\n--- Test Suite 3: Same Source and Target ---");
  const test3 = dijkstra(graph, "V2", "V2");
  assert(test3.found === true, "Same node found is true");
  assert(JSON.stringify(test3.path) === JSON.stringify(["V2"]), "Path is ['V2']");
  assert(test3.totalDistanceKm === 0, "Total distance is 0 km");
  assert(test3.totalTimeMin === 0, "Total travel time is 0 min");
  assert(test3.nodesExplored === 1, "Nodes explored is 1");

  // Test 4: Invalid Node IDs
  console.log("\n--- Test Suite 4: Invalid Inputs & Error Handling ---");
  const test4A = dijkstra(graph, "NON_EXISTENT_SRC", "H1");
  assert(test4A.found === false, "Missing source node returns found = false");
  assert(test4A.path.length === 0, "Missing source returns empty path");

  const test4B = dijkstra(graph, "V1", "NON_EXISTENT_TGT");
  assert(test4B.found === false, "Missing target node returns found = false");
  assert(test4B.path.length === 0, "Missing target returns empty path");

  // Test 5: Dynamic Road Closure & Re-Routing (BLOCKED)
  console.log("\n--- Test Suite 5: Road Blockage & Dynamic Re-routing ---");
  const freshGraph = generateDefaultGraph();
  // Direct road between V1 and H1
  freshGraph.setEdgeStatus("E-V1-H1", "BLOCKED");
  const test5 = dijkstra(freshGraph, "V1", "H1");
  assert(test5.found === true, "Alternative route found when direct road is BLOCKED");
  assert(!test5.path.includes("H1") || test5.path[1] !== "H1", "Path avoids the BLOCKED direct road", `New path: ${test5.path.join(" -> ")}`);
  assert(JSON.stringify(test5.path) === JSON.stringify(["V1", "J1", "H1"]), "Re-routed correctly via Mirpur Junction (J1)");
  assert(test5.totalTimeMin === 29, "Travel time updated to alternative route cost (29 min)", `Got: ${test5.totalTimeMin}`);

  // Test 6: Traffic Congestion (CONGESTED Status)
  console.log("\n--- Test Suite 6: Traffic Congestion Penalty ---");
  const normalRoute = dijkstra(generateDefaultGraph(), "V1", "J4");
  const congestedGraph = generateDefaultGraph();
  congestedGraph.setEdgeStatus("E-V1-J4", "CONGESTED");
  const congestedRoute = dijkstra(congestedGraph, "V1", "J4");
  assert(congestedRoute.found === true, "Congested route found");
  assert(congestedRoute.totalTimeMin > normalRoute.totalTimeMin, "Congested route has penalty applied", `Normal: ${normalRoute.totalTimeMin}m, Congested: ${congestedRoute.totalTimeMin}m`);

  // Test 7: Plain JSON Graph Object Compatibility
  console.log("\n--- Test Suite 7: Plain JSON Graph Compatibility ---");
  const rawNodes: Node[] = [
    { id: "A", name: "Node A", type: "village", region: "R1", lat: 20, lng: 80, x: 0, y: 0 },
    { id: "B", name: "Node B", type: "village", region: "R1", lat: 20.1, lng: 80.1, x: 10, y: 10 },
    { id: "C", name: "Node C", type: "hospital", region: "R1", lat: 20.2, lng: 80.2, x: 20, y: 20 },
  ];
  const rawEdges: Edge[] = [
    { id: "E1", from: "A", to: "B", distanceKm: 5, travelTimeMin: 6, status: "OPEN", reliability: 0.95 },
    { id: "E2", from: "B", to: "C", distanceKm: 8, travelTimeMin: 10, status: "OPEN", reliability: 0.95 },
    { id: "E3", from: "A", to: "C", distanceKm: 20, travelTimeMin: 25, status: "OPEN", reliability: 0.95 },
  ];
  const rawGraph: GraphType = { nodes: rawNodes, edges: rawEdges };

  const test7 = dijkstra(rawGraph, "A", "C");
  assert(test7.found === true, "Plain JSON graph path found");
  assert(JSON.stringify(test7.path) === JSON.stringify(["A", "B", "C"]), "Takes optimal multi-hop A->B->C (16m) over direct A->C (25m)");
  assert(test7.totalDistanceKm === 13, "Total distance is 13 km (5+8)");
  assert(test7.totalTimeMin === 16, "Total time is 16 min (6+10)");

  // Test 8: Completely Unreachable Target (Isolated Island)
  console.log("\n--- Test Suite 8: Isolated / Unreachable Node ---");
  const isolatedGraph: GraphType = {
    nodes: [
      { id: "X1", name: "Node X1", type: "village", region: "R1", lat: 10, lng: 10, x: 0, y: 0 },
      { id: "X2", name: "Node X2", type: "village", region: "R1", lat: 11, lng: 11, x: 1, y: 1 },
      { id: "ISOLATED", name: "Isolated", type: "hospital", region: "R1", lat: 15, lng: 15, x: 5, y: 5 },
    ],
    edges: [
      { id: "EX", from: "X1", to: "X2", distanceKm: 4, travelTimeMin: 5, status: "OPEN", reliability: 0.9 },
    ],
  };
  const test8 = dijkstra(isolatedGraph, "X1", "ISOLATED");
  assert(test8.found === false, "Unreachable destination returns found = false");
  assert(test8.path.length === 0, "Unreachable destination returns empty path");
  assert(test8.totalDistanceKm === 0 && test8.totalTimeMin === 0, "Unreachable destination has 0 cost");

  console.log("\n=================================================");
  console.log(`🏁 TEST RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
