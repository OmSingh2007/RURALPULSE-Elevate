import { useWorld } from "@/lib/mediroute/useWorld";
import { emit } from "@/lib/mediroute/store";
import type { GraphNode } from "@/lib/mediroute/types";

interface GraphMapProps {
  /** When set, only this ambulance + its path is highlighted and the view crops to it. */
  focusAmbulanceId?: string | undefined;
  /** When set, crops to this hospital node and its surroundings. */
  focusNodeId?: string | undefined;
  interactiveEdges?: boolean | undefined;
  className?: string | undefined;
}

const tierFill = (tier: 1 | 2 | 3) =>
  tier === 1 ? "var(--tier-1)" : tier === 2 ? "var(--tier-2)" : "var(--tier-3)";

function nodeShape(n: GraphNode, dim: boolean) {
  const opacity = dim ? 0.28 : 1;
  if (n.type === "hospital") {
    return (
      <g opacity={opacity}>
        <rect
          x={n.x - 13}
          y={n.y - 13}
          width={26}
          height={26}
          rx={7}
          fill="var(--map-hospital)"
        />
        <path
          d={`M${n.x - 6} ${n.y} h12 M${n.x} ${n.y - 6} v12`}
          stroke="white"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (n.type === "junction") {
    return (
      <circle
        cx={n.x}
        cy={n.y}
        r={5}
        fill="var(--map-junction)"
        opacity={opacity}
      />
    );
  }
  return (
    <circle
      cx={n.x}
      cy={n.y}
      r={9}
      fill="white"
      stroke="var(--map-village)"
      strokeWidth={3}
      opacity={opacity}
    />
  );
}

export function GraphMap({
  focusAmbulanceId,
  focusNodeId,
  interactiveEdges = false,
  className,
}: GraphMapProps) {
  const world = useWorld();
  const focusAmb = world.ambulances.find((a) => a.id === focusAmbulanceId);
  const hasPath = (focusAmb?.path.length ?? 0) > 1;
  const pathSet = new Set(hasPath ? focusAmb!.path : []);
  const focused = hasPath || !!focusNodeId;

  const relevant = new Set<string>(pathSet);

  if (focusNodeId) {
    relevant.add(focusNodeId);
    world.edges.forEach((e) => {
      if (e.from === focusNodeId) relevant.add(e.to);
      if (e.to === focusNodeId) relevant.add(e.from);
    });
  }

  let viewBox = "0 0 850 560";
  if (focused && relevant.size > 0) {
    const pts = world.nodes.filter((n) => relevant.has(n.id));
    const pad = 90;
    const minX = Math.min(...pts.map((p) => p.x)) - pad;
    const minY = Math.min(...pts.map((p) => p.y)) - pad;
    const maxX = Math.max(...pts.map((p) => p.x)) + pad;
    const maxY = Math.max(...pts.map((p) => p.y)) + pad;
    viewBox = `${minX} ${minY} ${Math.max(240, maxX - minX)} ${Math.max(200, maxY - minY)}`;
  }

  const onPath = (from: string, to: string) => {
    const paths = focusAmb
      ? [focusAmb.path]
      : world.ambulances.filter((a) => a.status !== "idle").map((a) => a.path);
    for (const p of paths) {
      for (let i = 0; i < p.length - 1; i++) {
        if ((p[i] === from && p[i + 1] === to) || (p[i] === to && p[i + 1] === from)) return true;
      }
    }
    return false;
  };


  return (
    <div className={className}>
      <svg viewBox={viewBox} className="h-full w-full" role="img" aria-label="Rural Pulse network map">
        {world.edges.map((e) => {
          const a = world.nodes.find((n) => n.id === e.from)!;
          const b = world.nodes.find((n) => n.id === e.to)!;
          const highlight = onPath(e.from, e.to);
          const dim = focused && !highlight;
          return (
            <g key={e.edgeId}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={
                  e.closed
                    ? "var(--tier-1)"
                    : highlight
                      ? "var(--color-primary)"
                      : "var(--map-road)"
                }
                strokeWidth={highlight ? 6 : e.closed ? 3 : 3}
                strokeDasharray={e.closed ? "9 7" : undefined}
                strokeLinecap="round"
                opacity={dim ? 0.35 : 1}
              />
              {interactiveEdges && (
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="transparent"
                  strokeWidth={18}
                  className="cursor-pointer"
                  onClick={() => emit("roadClosureToggle", { edgeId: e.edgeId, closed: !e.closed })}
                />
              )}
            </g>
          );
        })}

        {world.nodes.map((n) => (
          <g key={n.id}>
            {nodeShape(n, focused && !relevant.has(n.id))}
            <text
              x={n.x + (n.type === "hospital" ? 18 : 13)}
              y={n.y + 4}
              fontSize={11}
              fill="var(--color-foreground)"
              opacity={focused && !relevant.has(n.id) ? 0.3 : 0.8}
            >
              {n.name}
            </text>
          </g>
        ))}

        {world.patients
          .filter((p) => p.status !== "delivered")
          .map((p) => {
            const n = world.nodes.find((x) => x.id === p.nodeId)!;
            const dim = focused && !relevant.has(p.nodeId);
            return (
              <circle
                key={p.id}
                cx={n.x - 14}
                cy={n.y - 14}
                r={7}
                fill={tierFill(p.tier)}
                stroke="white"
                strokeWidth={2}
                opacity={dim ? 0.3 : 1}
              >
                <title>{`${p.id} · Tier ${p.tier} · ${p.status}`}</title>
              </circle>
            );
          })}

        {world.ambulances.map((a) => {
          const dim = focusAmb && hasPath ? a.id !== focusAmb.id : false;
          return (
            <g
              key={a.id}
              style={{ transition: "transform 400ms linear" }}
              transform={`translate(${a.x} ${a.y})`}
              opacity={dim ? 0.25 : 1}
            >
              <rect
                x={-11}
                y={-8}
                width={22}
                height={16}
                rx={4}
                fill={a.status === "idle" ? "var(--map-junction)" : "var(--color-primary)"}
                stroke="white"
                strokeWidth={2}
              />
              <path d="M-4 0 h8 M0 -4 v8" stroke="white" strokeWidth={2} strokeLinecap="round" />
              <title>{`${a.label} · ${a.status}`}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
