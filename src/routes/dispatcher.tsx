import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertTriangle, Plus, X } from "lucide-react";
import { MapPanel } from "@/components/MapPanel";
import { MEDICINES, SYMPTOMS } from "@/lib/mediroute/seed";
import { connect, emit, tierFor } from "@/lib/mediroute/store";
import { useWorld } from "@/lib/mediroute/useWorld";
import { clearSession, useRequireSession } from "@/lib/mediroute/session";
import { TierPill, StatusPill } from "@/components/Pills";

export const Route = createFileRoute("/dispatcher")({
  head: () => ({
    meta: [
      { title: "Dispatcher Control Room — Rural Pulse" },
      {
        name: "description",
        content:
          "Live rural dispatch control room: network map, tiered patient queue, ambulance fleet, hospital capacity and road closure toggles.",
      },
      { property: "og:title", content: "Dispatcher Control Room — Rural Pulse" },
      {
        property: "og:description",
        content: "Watch ambulances, patients and road closures update live across the district.",
      },
    ],
  }),
  component: Dispatcher,
});

function Dispatcher() {
  const world = useWorld();
  useRequireSession("dispatcher");
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    if (!world.connected) connect("dispatcher", null);
  }, [world.connected]);

  const queue = [...world.patients]
    .filter((p) => p.status !== "delivered")
    .sort((a, b) => a.tier - b.tier || a.createdAt - b.createdAt);

  return (
    <main className="min-h-screen p-4 lg:p-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-success" />
            Live · Dispatcher
          </div>
          <h1 className="text-2xl font-bold tracking-tight">District Control Room</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> New emergency
          </button>
          <Link
            to="/login" onClick={() => clearSession()}
            className="rounded-lg border border-input bg-surface px-4 py-2.5 text-sm font-medium hover:bg-accent"
          >
            Sign out
          </Link>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-xl bg-card p-3 shadow-card">
          <div className="mb-2 flex flex-wrap items-center gap-4 px-2 text-xs text-muted-foreground">
            <span>Click any road to close / reopen it</span>
            <Legend color="var(--map-road)" label="Open road" />
            <Legend color="var(--tier-1)" label="Closed road" />
            <Legend color="var(--color-primary)" label="Active route" />
          </div>
          <MapPanel interactiveEdges className="h-[420px] w-full lg:h-[560px]" />
        </section>

        <div className="space-y-4">
          <Panel title={`Priority queue (${queue.length})`}>
            {queue.length === 0 && <Empty>No active patients.</Empty>}
            <ul className="space-y-2">
              {queue.map((p) => (
                <li key={p.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{p.id}</span>
                    <TierPill tier={p.tier} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {world.nodes.find((n) => n.id === p.nodeId)?.name} · {p.requiredSpecialist} ·{" "}
                    {p.requiredMedicine}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <StatusPill status={p.status} />
                    {p.etaSeconds > 0 && (
                      <span className="text-xs text-muted-foreground">
                        ETA {Math.ceil(p.etaSeconds)}s
                      </span>
                    )}
                    {p.ackedBy && (
                      <span className="text-xs font-medium text-success">hospital prepping</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Ambulance fleet">
            <ul className="space-y-2">
              {world.ambulances.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium">{a.label}</p>
                    <p className="text-xs text-muted-foreground">
                      at {world.nodes.find((n) => n.id === a.nodeId)?.name}
                      {a.patientId ? ` · ${a.patientId}` : ""}
                    </p>
                  </div>
                  <StatusPill status={a.status} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Hospital capacity">
            <ul className="space-y-2">
              {world.hospitals.map((h) => (
                <li key={h.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{h.name}</p>
                    <span
                      className={`text-sm font-semibold ${h.beds > 0 ? "text-success" : "text-tier-1"}`}
                    >
                      {h.beds} beds
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {h.specialists.join(" · ")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {MEDICINES.map((m) => `${m} ${h.medicineStock[m] ?? 0}`).join("  ·  ")}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Alert feed">
            {world.feed.length === 0 && <Empty>Quiet network.</Empty>}
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {world.feed.map((f) => (
                <li
                  key={f.id}
                  className={`rounded-lg border-l-4 bg-muted px-3 py-2 text-xs ${
                    f.kind === "routingFailure"
                      ? "border-tier-1"
                      : f.kind === "criticalAlert"
                        ? "border-tier-2"
                        : f.kind === "hospitalAck"
                          ? "border-success"
                          : "border-primary"
                  }`}
                >
                  <span className="flex items-start gap-2">
                    {(f.kind === "routingFailure" || f.kind === "criticalAlert") && (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-tier-2" />
                    )}
                    <span>{f.message}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      {formOpen && <NewEmergencyForm onClose={() => setFormOpen(false)} />}
    </main>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block h-1 w-5 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl bg-card p-4 shadow-card">
      <h2 className="mb-3 text-sm font-semibold tracking-wide uppercase text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function NewEmergencyForm({ onClose }: { onClose: () => void }) {
  const world = useWorld();
  const villages = world.nodes.filter((n) => n.type === "village");
  const [nodeId, setNodeId] = useState(villages[0]?.id ?? "V1");
  const [selected, setSelected] = useState<string[]>([SYMPTOMS[0]!.label]);

  const primary = SYMPTOMS.find((s) => s.label === selected[0]) ?? SYMPTOMS[0]!;
  const tier = tierFor(selected);

  const submit = () => {
    emit("newEmergency", {
      nodeId,
      symptoms: selected,
      requiredSpecialist: primary.specialist,
      requiredMedicine: primary.medicine,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-foreground/40 p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-xl bg-card p-5 shadow-card overflow-y-auto max-h-[90vh]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Report emergency</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        <label className="mt-4 block text-xs font-semibold uppercase text-muted-foreground">
          Village
        </label>
        <select
          value={nodeId}
          onChange={(e) => setNodeId(e.target.value)}
          className="mt-1 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm"
        >
          {villages.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        <p className="mt-4 text-xs font-semibold uppercase text-muted-foreground">Symptoms</p>
        <div className="mt-2 space-y-1.5">
          {SYMPTOMS.map((s) => (
            <label key={s.label} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selected.includes(s.label)}
                onChange={(e) =>
                  setSelected((prev) =>
                    e.target.checked
                      ? [s.label, ...prev.filter((x) => x !== s.label)]
                      : prev.filter((x) => x !== s.label),
                  )
                }
                className="h-4 w-4 accent-primary"
              />
              {s.label}
              <TierPill tier={s.tier} />
            </label>
          ))}
        </div>

        <div className="mt-4 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          Triage: <span className="font-semibold text-foreground">Tier {tier}</span> · needs{" "}
          {primary.specialist} + {primary.medicine}
        </div>

        <button
          disabled={selected.length === 0}
          onClick={submit}
          className="mt-4 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          Dispatch
        </button>
      </div>
    </div>
  );
}
