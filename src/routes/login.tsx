import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Ambulance, Building2, Radio } from "lucide-react";
import { AMBULANCES, HOSPITALS } from "@/lib/mediroute/seed";
import { emit } from "@/lib/mediroute/store";
import { setSession } from "@/lib/mediroute/session";
import type { Role } from "@/lib/mediroute/types";
import logo from "@/assets/rural-pulse-logo.png";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — Rural Pulse Dispatch Network" },
      {
        name: "description",
        content:
          "Sign in to Rural Pulse: choose your seat as district dispatcher, ambulance crew or hospital desk and join the live dispatch network.",
      },
      { property: "og:title", content: "Sign in — Rural Pulse Dispatch Network" },
      {
        property: "og:description",
        content: "Choose your role — dispatcher, ambulance crew or hospital desk — and join the live network.",
      },
    ],
  }),
  component: Login,
});

const ROLE_TABS: { role: Role; label: string; icon: typeof Radio; hint: string }[] = [
  { role: "dispatcher", label: "Dispatcher", icon: Radio, hint: "District control room" },
  { role: "ambulance", label: "Ambulance", icon: Ambulance, hint: "Field crew unit" },
  { role: "hospital", label: "Hospital", icon: Building2, hint: "Receiving desk" },
];

function Login() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("dispatcher");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [ambulanceId, setAmbulanceId] = useState(AMBULANCES[0]?.id ?? "A1");
  const [hospitalId, setHospitalId] = useState(HOSPITALS[0]?.id ?? "H1");
  const [error, setError] = useState("");

  const emailValue = contact.trim().toLowerCase();
  const selectedRoleHint = ROLE_TABS.find((tab) => tab.role === role)?.hint ?? "Demo access";

  const enterNetwork = () => {
    const id = role === "ambulance" ? ambulanceId : role === "hospital" ? hospitalId : null;
    setSession({
      role,
      id,
      name: name.trim(),
      email: emailValue,
      at: Date.now(),
    });

    emit("identify", { role, id });

    if (role === "dispatcher") navigate({ to: "/dispatcher" });
    else if (role === "ambulance")
      navigate({ to: "/ambulance/$ambulanceId", params: { ambulanceId } });
    else navigate({ to: "/hospital/$hospitalId", params: { hospitalId } });
  };

  const handleDemoLogin = (e: FormEvent) => {
    e.preventDefault();
    const operator = name.trim();
    if (operator.length < 2) {
      setError("Enter the name of the operator on duty (2+ characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
      setError("Enter a valid work email address.");
      return;
    }
    setError("");
    enterNetwork();
  };


  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <img
              src={logo}
              alt="Rural Pulse logo"
              width={32}
              height={32}
              loading="lazy"
              className="h-8 w-8"
            />
            Rural Pulse
          </Link>

          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
            Back to overview
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-14">
        <div className="w-full max-w-md rounded-2xl border border-border/70 bg-card/60 p-8 backdrop-blur">
          <h1 className="text-2xl font-semibold tracking-tight">Demo sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter your work email and choose the seat you want to preview.
          </p>

          <form onSubmit={handleDemoLogin} className="mt-7 space-y-5">
            <div>
              <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                Role
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {ROLE_TABS.map(({ role: r, label, icon: Icon }) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    aria-pressed={role === r}
                    className={`flex flex-col items-center gap-1.5 rounded-lg border px-2 py-3 text-xs font-medium transition-colors ${
                      role === r
                        ? "border-primary bg-primary/15 text-foreground"
                        : "border-border bg-surface/60 text-muted-foreground hover:bg-card"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {selectedRoleHint}
              </p>
            </div>

            <label className="block">
              <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                Operator on duty
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. R. Kumar"
                autoComplete="name"
                className="mt-2 w-full rounded-lg border border-input bg-surface/60 px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </label>

            {role === "ambulance" && (
              <label className="block">
                <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  Unit
                </span>
                <select
                  value={ambulanceId}
                  onChange={(e) => setAmbulanceId(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-input bg-surface/60 px-3 py-2.5 text-sm"
                >
                  {AMBULANCES.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {role === "hospital" && (
              <label className="block">
                <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  Facility
                </span>
                <select
                  value={hospitalId}
                  onChange={(e) => setHospitalId(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-input bg-surface/60 px-3 py-2.5 text-sm"
                >
                  {HOSPITALS.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block">
              <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                Work email
              </span>
              <input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                type="email"
                placeholder="you@district-health.gov"
                autoComplete="email"
                className="mt-2 w-full rounded-lg border border-input bg-surface/60 px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
              <span className="mt-1.5 block text-xs text-muted-foreground">
                Demo access only. This email labels your session.
              </span>
            </label>


            {error && <p className="text-sm text-tier-1">{error}</p>}

            <button
              type="submit"
              className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              Enter demo network
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
