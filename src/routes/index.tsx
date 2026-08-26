import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  Ambulance,
  Building2,
  Map,
  Radio,
  ShieldCheck,
  Siren,
  Timer,
} from "lucide-react";
import logo from "@/assets/rural-pulse-logo.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rural Pulse — Rural Emergency Dispatch Network" },
      {
        name: "description",
        content:
          "Rural Pulse connects rural dispatchers, ambulance crews and hospitals on one live map with tiered triage, dynamic road closures and real-time ETAs.",
      },
      { property: "og:title", content: "Rural Pulse — Rural Emergency Dispatch Network" },
      {
        property: "og:description",
        content:
          "One live dispatch network for rural emergencies: tiered triage, smart routing around closed roads and hospital capacity in real time.",
      },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: Map,
    title: "Live district map",
    body: "Every village, junction and hospital on a real OpenStreetMap view, with ambulances moving in real time and a schematic fallback for low-bandwidth field use.",
  },
  {
    icon: Siren,
    title: "Tiered triage queue",
    body: "Symptoms map to Tier 1–3 severity automatically, so the most critical patient is always at the top of the dispatch queue.",
  },
  {
    icon: Activity,
    title: "Closure-aware routing",
    body: "Shortest-path routing recalculates instantly when a road is marked closed, and flags unroutable patients instead of silently losing them.",
  },
  {
    icon: Timer,
    title: "Arrival countdowns",
    body: "Hospitals see inbound patients with a live ETA, required specialist and required medicine before the ambulance reaches the door.",
  },
  {
    icon: Building2,
    title: "Capacity in the open",
    body: "Beds, specialists and medicine stock are published by each hospital, so dispatch never routes a patient to a facility that cannot treat them.",
  },
  {
    icon: ShieldCheck,
    title: "Role-scoped views",
    body: "Dispatchers, crews and hospital desks each see only what they need — no training, no clutter, no missed alerts.",
  },
];

const ROLES = [
  {
    icon: Radio,
    title: "Dispatcher",
    body: "Full network map, priority queue, fleet status, hospital capacity and road closure control.",
  },
  {
    icon: Ambulance,
    title: "Ambulance crew",
    body: "Your assignment, your route, and one-tap arrival confirmation from the field.",
  },
  {
    icon: Building2,
    title: "Hospital desk",
    body: "Incoming alerts with ETA countdowns, acknowledgement, and live capacity editing.",
  },
];

const STEPS = [
  { n: "01", t: "Emergency reported", d: "A village call is logged with symptoms; Rural Pulse assigns a severity tier." },
  { n: "02", t: "Nearest unit routed", d: "The closest free ambulance is dispatched along the fastest open road." },
  { n: "03", t: "Hospital alerted", d: "A matching hospital is notified with ETA, specialist and medicine needs." },
  { n: "04", t: "Handover confirmed", d: "The crew confirms arrival, capacity updates, and the unit returns to standby." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <img
              src={logo}
              alt="Rural Pulse logo"
              width={32}
              height={32}
              className="h-8 w-8"
            />
            Rural Pulse
          </div>

          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how" className="hover:text-foreground">How it works</a>
            <a href="#roles" className="hover:text-foreground">Roles</a>
          </nav>
          <Link
            to="/login"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 pt-20 pb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3 py-1 text-xs font-medium tracking-wide text-muted-foreground uppercase backdrop-blur">
            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
            Live simulation running
          </div>
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl">
            Emergency dispatch for districts where minutes are measured in kilometres.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            Rural Pulse puts dispatchers, ambulance crews and rural hospitals on a single live
            network. Triage severity, ambulance position, hospital capacity and blocked roads all
            update in the same second — so no patient waits on a phone tree.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              to="/login"
              className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Sign in to the network
            </Link>
            <a
              href="#features"
              className="rounded-lg border border-border bg-card/60 px-6 py-3 text-sm font-medium backdrop-blur transition-colors hover:bg-card"
            >
              See what it does
            </a>
          </div>
          <dl className="mt-14 grid gap-4 sm:grid-cols-3">
            {[
              ["3 roles", "One shared dispatch network"],
              ["Tier 1–3", "Automatic severity triage"],
              ["Live ETA", "Hospitals prepare before arrival"],
            ].map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl border border-border/70 bg-card/50 p-5 backdrop-blur"
              >
                <dt className="text-2xl font-semibold tracking-tight">{k}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-3xl font-semibold tracking-tight">What Rural Pulse does</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Everything a district control room needs to move a patient from a village call to the
            right hospital bed.
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <article
                key={title}
                className="rounded-xl border border-border/70 bg-card/50 p-6 backdrop-blur"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-3xl font-semibold tracking-tight">How a call becomes a handover</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <li
                key={s.n}
                className="rounded-xl border border-border/70 bg-card/50 p-6 backdrop-blur"
              >
                <span className="text-sm font-semibold text-primary">{s.n}</span>
                <h3 className="mt-3 font-semibold">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="roles" className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-3xl font-semibold tracking-tight">Three seats, one network</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {ROLES.map(({ icon: Icon, title, body }) => (
              <article
                key={title}
                className="flex flex-col rounded-xl border border-border/70 bg-card/50 p-6 backdrop-blur"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
                <Link
                  to="/login"
                  className="mt-5 rounded-lg border border-border bg-surface/70 px-4 py-2 text-center text-sm font-medium transition-colors hover:bg-card"
                >
                  Sign in as {title.split(" ")[0]}
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="rounded-2xl border border-border/70 bg-card/60 p-10 text-center backdrop-blur">
            <h2 className="text-3xl font-semibold tracking-tight">Ready to take a seat?</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Sign in and pick your role — the live district simulation is already running.
            </p>
            <Link
              to="/login"
              className="mt-7 inline-block rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Sign in
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 text-sm text-muted-foreground">
          <span>Rural Pulse · rural emergency dispatch</span>
          <span>Demo environment — simulated patients and units.</span>
        </div>
      </footer>
    </div>
  );
}
