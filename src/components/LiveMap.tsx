import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Polyline, CircleMarker, Marker, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";

import { useWorld } from "@/lib/mediroute/useWorld";
import { emit } from "@/lib/mediroute/store";

export interface LiveMapProps {
  focusAmbulanceId?: string | undefined;
  focusNodeId?: string | undefined;
  interactiveEdges?: boolean | undefined;
  className?: string | undefined;
}

const ambulanceIcon = (dim: boolean) =>
  L.divIcon({
    className: "",
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    html: `<div style="width:26px;height:26px;border-radius:9999px;display:flex;align-items:center;justify-content:center;background:#38bdf8;color:#fff;font:600 11px/1 ui-sans-serif,system-ui;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);opacity:${dim ? 0.35 : 1}">A</div>`,
  });

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 14 });
  }, [map, JSON.stringify(points)]);
  return null;
}

export default function LiveMap({
  focusAmbulanceId,
  focusNodeId,
  interactiveEdges,
  className,
}: LiveMapProps) {
  const world = useWorld();
  const node = (id: string) => world.nodes.find((n) => n.id === id)!;

  const focusAmb = world.ambulances.find((a) => a.id === focusAmbulanceId);
  const hasPath = (focusAmb?.path.length ?? 0) > 1;

  const activePaths = useMemo(
    () =>
      focusAmb
        ? [focusAmb.path]
        : world.ambulances.filter((a) => a.status !== "idle").map((a) => a.path),
    [focusAmb, world.ambulances],
  );

  const onActivePath = (from: string, to: string) =>
    activePaths.some((p) => {
      for (let i = 0; i < p.length - 1; i++) {
        if ((p[i] === from && p[i + 1] === to) || (p[i] === to && p[i + 1] === from)) return true;
      }
      return false;
    });

  const fitPoints: [number, number][] = hasPath
    ? focusAmb!.path.map((id) => [node(id).lat, node(id).lng])
    : focusNodeId
      ? world.edges
          .filter((e) => e.from === focusNodeId || e.to === focusNodeId)
          .flatMap((e) => [
            [node(e.from).lat, node(e.from).lng] as [number, number],
            [node(e.to).lat, node(e.to).lng] as [number, number],
          ])
          .concat([[node(focusNodeId).lat, node(focusNodeId).lng]])
      : world.nodes.map((n) => [n.lat, n.lng]);

  return (
    <div className={className}>
      <MapContainer
        center={[23.7, 85.45]}
        zoom={11}
        scrollWheelZoom
        className="h-full w-full rounded-xl"
        style={{ background: "var(--map-bg, #eaf2f8)" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <FitBounds points={fitPoints} />

        {world.edges.map((e) => {
          const a = node(e.from);
          const b = node(e.to);
          const active = onActivePath(e.from, e.to);
          return (
            <Polyline
              key={e.edgeId}
              positions={[
                [a.lat, a.lng],
                [b.lat, b.lng],
              ]}
              pathOptions={{
                color: e.closed ? "#dc2626" : active ? "#38bdf8" : "#93c5cf",
                weight: e.closed ? 3 : active ? 6 : 3,
                opacity: e.closed ? 0.9 : active ? 0.95 : 0.5,
                dashArray: e.closed ? "6 8" : undefined,
              }}
              {...(interactiveEdges
                ? {
                    eventHandlers: {
                      click: () =>
                        emit("roadClosureToggle", { edgeId: e.edgeId, closed: !e.closed }),
                    },
                  }
                : {})}
            >
              <Tooltip sticky>
                {a.name} ↔ {b.name} · {e.minutes} min
                {e.closed ? " · CLOSED" : ""}
                {interactiveEdges ? (e.closed ? " (click to reopen)" : " (click to close)") : ""}
              </Tooltip>
            </Polyline>
          );
        })}

        {world.nodes.map((n) => (
          <CircleMarker
            key={n.id}
            center={[n.lat, n.lng]}
            radius={n.type === "hospital" ? 9 : n.type === "village" ? 7 : 4}
            pathOptions={{
              color: "#ffffff",
              weight: 2,
              fillColor:
                n.type === "hospital" ? "#dc2626" : n.type === "village" ? "#0ea5e9" : "#94a3b8",
              fillOpacity: 1,
            }}
          >
            <Tooltip>
              {n.name} · {n.type}
            </Tooltip>
          </CircleMarker>
        ))}

        {world.patients
          .filter((p) => p.status !== "delivered")
          .map((p) => {
            const n = node(p.nodeId);
            return (
              <CircleMarker
                key={p.id}
                center={[n.lat, n.lng]}
                radius={12}
                pathOptions={{
                  color: p.tier === 1 ? "#b91c1c" : p.tier === 2 ? "#d97706" : "#0369a1",
                  weight: 3,
                  fillOpacity: 0.15,
                }}
              >
                <Tooltip>
                  Tier {p.tier} patient · {p.symptoms.join(", ")}
                </Tooltip>
              </CircleMarker>
            );
          })}

        {world.ambulances.map((a) => (
          <Marker
            key={a.id}
            position={[a.lat, a.lng]}
            icon={ambulanceIcon(!!focusAmb && hasPath && a.id !== focusAmb.id)}
          >
            <Tooltip>
              {a.label} · {a.status.replace("_", " ")}
            </Tooltip>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
