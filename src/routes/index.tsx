import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Ambulance, Building2, Radio } from "lucide-react";
import { AMBULANCES, HOSPITALS } from "@/lib/mediroute/seed";
import { emit } from "@/lib/mediroute/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MediRoute — Rural Emergency Dispatch Control" },
      {
        name: "description",
        content:
          "MediRoute coordinates rural ambulances, hospitals and dispatchers on one live network map with tiered triage and dynamic road closures.",
      },
      { property: "og:title", content: "MediRoute — Rural Emergency Dispatch Control" },
      {
        property: "og:description",
        content:
          "Pick your role — dispatcher, ambulance or hospital — and join the live rural dispatch simulation.",
      },
    ],
  }),
  component: RoleSelect,
});

function RoleSelect() {
  const navigate = useNavigate();
  const [ambulanceId, setAmbulanceId] = useState(AMBULANCES[0]!.id);
  const [hospitalId, setHospitalId] = useState(HOSPITALS[0]!.id);

  const go = (role: "dispatcher" | "ambulance" | "hospital", id: string | null) => {
    emit("identify", { role, id });
    if (role === "dispatcher") navigate({ to: "/dispatcher" });
    else if (role === "ambulance") navigate({ to: "/ambulance/$ambulanceId", params: { ambulanceId: id! } });
    else navigate({ to: "/hospital/$hospitalId", params: { hospitalId: id! } });
  };

  return (
    <main className="min-h-screen px-6 py-14">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-widest text-primary uppercase">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-success" />
          MediRoute · live network
        </div>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">Who are you?</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Three roles share one live dispatch network. Pick a seat to join the simulation — no login
          needed.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          <RoleCard
            icon={<Radio className="h-5 w-5" />}
            title="Dispatcher"
            body="Full network map, live priority queue, fleet and hospital capacity, road closure control."
          >
            <button
              onClick={() => go("dispatcher", null)}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Enter control room
            </button>
          </RoleCard>

          <RoleCard
            icon={<Ambulance className="h-5 w-5" />}
            title="Ambulance"
            body="Your assignment, your route, and manual status advance for the field."
          >
            <select
              value={ambulanceId}
              onChange={(e) => setAmbulanceId(e.target.value)}
              className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm"
              aria-label="Select ambulance"
            >
              {AMBULANCES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => go("ambulance", ambulanceId)}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Board ambulance
            </button>
          </RoleCard>

          <RoleCard
            icon={<Building2 className="h-5 w-5" />}
            title="Hospital"
            body="Incoming patient alerts with ETA countdown, acknowledge, and live capacity editing."
          >
            <select
              value={hospitalId}
              onChange={(e) => setHospitalId(e.target.value)}
              className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm"
              aria-label="Select hospital"
            >
              {HOSPITALS.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
            <button
              onClick={() => go("hospital", hospitalId)}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Open hospital desk
            </button>
          </RoleCard>
        </div>
      </div>
    </main>
  );
}

function RoleCard({
  icon,
  title,
  body,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl bg-card p-6 shadow-card">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary">
          {icon}
        </span>
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      <p className="flex-1 text-sm text-muted-foreground">{body}</p>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
