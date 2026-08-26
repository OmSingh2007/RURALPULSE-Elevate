import { lazy, Suspense, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { Map as MapIcon, Network } from "lucide-react";

import { GraphMap } from "@/components/GraphMap";

const LiveMap = lazy(() => import("@/components/LiveMap"));

interface MapPanelProps {
  focusAmbulanceId?: string | undefined;
  focusNodeId?: string | undefined;
  interactiveEdges?: boolean | undefined;
  className?: string | undefined;
  /** Show the real-map / schematic switch. */
  showToggle?: boolean;
}

function Skeleton({ className }: { className?: string | undefined }) {
  return (
    <div
      className={`animate-pulse rounded-xl border border-border bg-muted/50 ${className ?? ""}`}
    />
  );
}

export function MapPanel({ showToggle = true, ...mapProps }: MapPanelProps) {
  const { className } = mapProps;
  const [mode, setMode] = useState<"real" | "schematic">("real");

  return (
    <div className="space-y-2">
      {showToggle && (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setMode("real")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              mode === "real"
                ? "bg-primary text-primary-foreground"
                : "border border-input bg-background text-muted-foreground hover:bg-accent"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" /> Real map
          </button>
          <button
            type="button"
            onClick={() => setMode("schematic")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              mode === "schematic"
                ? "bg-primary text-primary-foreground"
                : "border border-input bg-background text-muted-foreground hover:bg-accent"
            }`}
          >
            <Network className="h-3.5 w-3.5" /> Schematic
          </button>
        </div>
      )}

      {mode === "schematic" ? (
        <GraphMap {...mapProps} />
      ) : (
        <ClientOnly fallback={<Skeleton className={className} />}>
          <Suspense fallback={<Skeleton className={className} />}>
            <LiveMap {...mapProps} />
          </Suspense>
        </ClientOnly>
      )}
    </div>
  );
}
