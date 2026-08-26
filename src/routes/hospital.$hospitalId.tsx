import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BellRing, Minus, Plus } from "lucide-react";
import { MapPanel } from "@/components/MapPanel";
import { MEDICINES } from "@/lib/mediroute/seed";
import { connect, emit } from "@/lib/mediroute/store";
import { useWorld } from "@/lib/mediroute/useWorld";
import { clearSession, useRequireSession } from "@/lib/mediroute/session";
import { TierPill } from "@/components/Pills";

export const Route = createFileRoute("/hospital/$hospitalId")({
  head: () => ({
    meta: [
      { title: "Hospital Desk — Rural Pulse" },
      {
        name: "description",
        content:
          "Hospital desk view: prominent incoming patient alerts with ETA countdown, acknowledgement, and live bed and medicine stock updates.",
      },
      { property: "og:title", content: "Hospital Desk — Rural Pulse" },
      {
        property: "og:description",
        content: "See inbound patients before they arrive and keep your capacity current.",
      },
    ],
  }),
  component: HospitalView,
});

function HospitalView() {
  const { hospitalId } = Route.useParams();
  const world = useWorld();
  useRequireSession("hospital");

  useEffect(() => {
    if (!world.connected) connect("hospital", hospitalId);
  }, [world.connected, hospitalId]);

  const hospital = world.hospitals.find((h) => h.id === hospitalId);
  const alerts = world.incoming.filter((i) => i.hospitalId === hospitalId);

  if (!hospital) {
    return (
      <main className="p-6">
        <p className="text-sm text-muted-foreground">Unknown hospital.</p>
        <Link to="/login" onClick={() => clearSession()} className="text-sm font-semibold text-primary">
          Back to sign in
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl p-4 lg:p-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-success" />
            Hospital desk
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{hospital.name}</h1>
        </div>
        <Link
          to="/login" onClick={() => clearSession()}
          className="rounded-lg border border-input bg-surface px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          Sign out
        </Link>
      </header>

      <section className="rounded-xl bg-card p-4 shadow-card">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-wide uppercase text-muted-foreground">
          <BellRing className="h-4 w-4" /> Incoming alerts ({alerts.length})
        </h2>
        {alerts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No inbound patients right now.</p>
        ) : (
          <ul className="space-y-3">
            {alerts.map((a) => (
              <li
                key={a.patientId}
                className={`rounded-lg border-2 p-4 ${
                  a.tier === 1
                    ? "border-tier-1 bg-tier-1/6"
                    : a.tier === 2
                      ? "border-tier-2 bg-tier-2/6"
                      : "border-tier-3 bg-muted"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold">{a.patientId}</span>
                    <TierPill tier={a.tier} />
                  </div>
                  <span className="font-mono text-2xl font-bold tabular-nums">
                    {Math.ceil(a.etaSeconds)}s
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Requires {a.requiredSpecialist} · {a.requiredMedicine}
                </p>
                <button
                  disabled={a.acked}
                  onClick={() => emit("hospitalAck", { patientId: a.patientId, hospitalId })}
                  className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:bg-success disabled:opacity-100"
                >
                  {a.acked ? "Prepping — acknowledged" : "Acknowledge / Prepping"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <CapacityPanel hospitalId={hospitalId} />
        <section className="rounded-xl bg-card p-3 shadow-card">
          <h2 className="mb-2 px-1 text-sm font-semibold tracking-wide uppercase text-muted-foreground">
            Catchment
          </h2>
          <MapPanel focusNodeId={hospital.nodeId} className="h-64 w-full" />
        </section>
      </div>
    </main>
  );
}

function CapacityPanel({ hospitalId }: { hospitalId: string }) {
  const world = useWorld();
  const hospital = world.hospitals.find((h) => h.id === hospitalId)!;
  const [beds, setBeds] = useState(hospital.beds);
  const [stock, setStock] = useState<Record<string, number>>({ ...hospital.medicineStock });
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) {
      setBeds(hospital.beds);
      setStock({ ...hospital.medicineStock });
    }
  }, [hospital.beds, hospital.medicineStock, dirty]);

  const save = () => {
    emit("hospitalCapacityUpdate", { hospitalId, beds, medicineStock: stock });
    setDirty(false);
  };

  return (
    <section className="rounded-xl bg-card p-4 shadow-card">
      <h2 className="mb-3 text-sm font-semibold tracking-wide uppercase text-muted-foreground">
        Capacity
      </h2>

      <Row label="Free beds">
        <Stepper
          value={beds}
          onChange={(v) => {
            setBeds(v);
            setDirty(true);
          }}
        />
      </Row>

      {MEDICINES.map((m) => (
        <Row key={m} label={m}>
          <Stepper
            value={stock[m] ?? 0}
            onChange={(v) => {
              setStock((s) => ({ ...s, [m]: v }));
              setDirty(true);
            }}
          />
        </Row>
      ))}

      <p className="mt-3 text-xs text-muted-foreground">
        Specialists on duty: {hospital.specialists.join(" · ")}
      </p>

      <button
        onClick={save}
        disabled={!dirty}
        className="mt-3 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {dirty ? "Publish capacity to dispatch" : "Capacity in sync"}
      </button>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-2 last:border-0">
      <span className="text-sm">{label}</span>
      {children}
    </div>
  );
}

function Stepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onChange(Math.max(0, value - 1))}
        aria-label="Decrease"
        className="flex h-7 w-7 items-center justify-center rounded-md border border-input hover:bg-accent"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-7 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button
        onClick={() => onChange(value + 1)}
        aria-label="Increase"
        className="flex h-7 w-7 items-center justify-center rounded-md border border-input hover:bg-accent"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
