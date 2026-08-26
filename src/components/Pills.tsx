const TIER_CLASS: Record<1 | 2 | 3, string> = {
  1: "bg-tier-1/12 text-tier-1 border-tier-1/40",
  2: "bg-tier-2/12 text-tier-2 border-tier-2/40",
  3: "bg-tier-3/12 text-tier-3 border-tier-3/40",
};

export function TierPill({ tier }: { tier: 1 | 2 | 3 }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase ${TIER_CLASS[tier]}`}
    >
      Tier {tier}
    </span>
  );
}

const LABELS: Record<string, string> = {
  idle: "Idle",
  enroute_patient: "To patient",
  enroute_hospital: "To hospital",
  waiting: "Waiting",
  assigned: "Assigned",
  enroute: "En route",
  delivered: "Delivered",
  unrouted: "Unrouted",
};

export function StatusPill({ status }: { status: string }) {
  const tone =
    status === "idle" || status === "delivered"
      ? "bg-success/12 text-success border-success/40"
      : status === "unrouted"
        ? "bg-tier-1/12 text-tier-1 border-tier-1/40"
        : status === "waiting"
          ? "bg-tier-2/12 text-tier-2 border-tier-2/40"
          : "bg-primary/12 text-primary border-primary/40";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase ${tone}`}
    >
      {LABELS[status] ?? status}
    </span>
  );
}
