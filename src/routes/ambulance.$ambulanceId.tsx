import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { MapPanel } from "@/components/MapPanel";
import { connect, emit } from "@/lib/mediroute/store";
import { useWorld } from "@/lib/mediroute/useWorld";
import { clearSession, useRequireSession } from "@/lib/mediroute/session";
import { StatusPill, TierPill } from "@/components/Pills";

export const Route = createFileRoute("/ambulance/$ambulanceId")({
  head: () => ({
    meta: [
      { title: "Ambulance Crew View — Rural Pulse" },
      {
        name: "description",
        content:
          "Field view for an ambulance crew: current assignment, patient tier, live route to follow and manual arrival confirmations.",
      },
      { property: "og:title", content: "Ambulance Crew View — Rural Pulse" },
      {
        property: "og:description",
        content: "Follow your assigned route and confirm arrivals from the field.",
      },
    ],
  }),
  component: AmbulanceView,
});

const HEADLINE: Record<string, string> = {
  idle: "Idle — standing by",
  enroute_patient: "En route to patient",
  enroute_hospital: "En route to hospital",
};

function AmbulanceView() {
  const { ambulanceId } = Route.useParams();
  const world = useWorld();
  useRequireSession("ambulance");

  useEffect(() => {
    if (!world.connected) connect("ambulance", ambulanceId);
  }, [world.connected, ambulanceId]);

  const amb = world.ambulances.find((a) => a.id === ambulanceId);
  const patient = world.patients.find((p) => p.id === amb?.patientId);
  const hospital = world.hospitals.find((h) => h.id === amb?.hospitalId);

  if (!amb) {
    return (
      <main className="p-6">
        <p className="text-sm text-muted-foreground">Unknown ambulance.</p>
        <Link to="/login" onClick={() => clearSession()} className="text-sm font-semibold text-primary">
          Back to sign in
        </Link>
      </main>
    );
  }

  const action =
    amb.status === "enroute_patient"
      ? { label: "Mark arrived at patient", status: "arrived_patient" as const }
      : amb.status === "enroute_hospital"
        ? { label: "Mark arrived at hospital", status: "arrived_hospital" as const }
        : null;

  return (
    <main className="mx-auto min-h-screen max-w-md p-4">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-success" />
            {amb.label}
          </div>
          <h1 className="text-xl font-bold tracking-tight">Crew console</h1>
        </div>
        <Link to="/login" onClick={() => clearSession()} className="text-xs font-semibold text-primary">
          Sign out
        </Link>
      </header>

      <section className="rounded-xl bg-card p-5 shadow-card">
        <StatusPill status={amb.status} />
        <h2 className="mt-2 text-2xl font-bold tracking-tight">{HEADLINE[amb.status]}</h2>
        {patient ? (
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{patient.id}</span>
              <TierPill tier={patient.tier} />
            </div>
            <p className="text-muted-foreground">
              Pickup: {world.nodes.find((n) => n.id === patient.nodeId)?.name}
            </p>
            <p className="text-muted-foreground">
              Needs: {patient.requiredSpecialist} · {patient.requiredMedicine}
            </p>
            {hospital && <p className="text-muted-foreground">Destination: {hospital.name}</p>}
            {patient.etaSeconds > 0 && (
              <p className="font-semibold text-primary">ETA {Math.ceil(patient.etaSeconds)}s</p>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            No assignment. Waiting for dispatch at{" "}
            {world.nodes.find((n) => n.id === amb.nodeId)?.name}.
          </p>
        )}
      </section>

      <section className="mt-4 rounded-xl bg-card p-3 shadow-card">
        <h2 className="mb-2 px-1 text-sm font-semibold tracking-wide uppercase text-muted-foreground">
          Route
        </h2>
        <MapPanel focusAmbulanceId={amb.id} className="h-64 w-full" />
        {amb.path.length > 1 && (
          <p className="mt-2 px-1 text-xs text-muted-foreground">
            {amb.path.map((id) => world.nodes.find((n) => n.id === id)?.name).join(" → ")}
          </p>
        )}
      </section>

      {action && (
        <button
          onClick={() => emit("ambulanceStatusUpdate", { ambulanceId: amb.id, status: action.status })}
          className="mt-4 w-full rounded-xl bg-primary px-4 py-4 text-base font-semibold text-primary-foreground hover:bg-primary/90"
        >
          {action.label}
        </button>
      )}
    </main>
  );
}
