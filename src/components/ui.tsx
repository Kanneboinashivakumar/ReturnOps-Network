import Link from "next/link";
import {
  WashingMachine, Refrigerator, AirVent, Tv, Microwave, Fan, Droplets, CookingPot, Wrench, ChevronRight, type LucideIcon,
} from "lucide-react";

export function Logo({ light = false, className = "" }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2.5 ${className}`} aria-label="RepairOps Network home">
      <svg viewBox="0 0 32 32" className="h-9 w-9 shrink-0" aria-hidden>
        <path fill={light ? "#fff" : "#2a0a35"} d="M16 2l2.6 3.2 4-1 .9 4 3.9 1.4-1.3 3.9 2.7 3.1-3.2 2.6 1 4-4 .9-1.4 3.9-3.9-1.3L16 30l-2.6-3.2-4 1-.9-4-3.9-1.4 1.3-3.9L2.3 16l3.2-2.6-1-4 4-.9 1.4-3.9 3.9 1.3z" />
        <circle cx="16" cy="16" r="6" fill={light ? "#2a0a35" : "#fff"} />
        <circle cx="16" cy="16" r="3" fill={light ? "#c084fc" : "#6d28d9"} />
      </svg>
      <span className={`text-lg font-bold leading-[1.05] ${light ? "text-white" : "text-plum-900"}`}>
        RepairOps<br />Network
      </span>
    </Link>
  );
}

// Appliance catalogue. Photos (public/appliances/*.webp) come from the owner's appliance reference sheet.
export const APPLIANCE_TYPES: { value: string; label: string; icon: LucideIcon; photo?: string }[] = [
  { value: "washing_machine", label: "Washing Machine", icon: WashingMachine, photo: "washing_machine" },
  { value: "refrigerator", label: "Refrigerator", icon: Refrigerator, photo: "refrigerator" },
  { value: "air_conditioner", label: "Air Conditioner", icon: AirVent, photo: "air_conditioner" },
  { value: "television", label: "Television", icon: Tv, photo: "television" },
  { value: "microwave", label: "Microwave Oven", icon: Microwave, photo: "microwave" },
  { value: "dishwasher", label: "Dishwasher", icon: Droplets, photo: "dishwasher" },
  { value: "water_purifier", label: "Water Purifier (RO)", icon: Droplets, photo: "water_purifier" },
  { value: "geyser", label: "Geyser", icon: Droplets, photo: "geyser" },
  { value: "chimney", label: "Kitchen Chimney", icon: CookingPot, photo: "chimney" },
  { value: "induction", label: "Induction Cooktop", icon: CookingPot, photo: "induction" },
  { value: "mixer_grinder", label: "Mixer Grinder", icon: CookingPot, photo: "mixer_grinder" },
  { value: "fan", label: "Ceiling Fan", icon: Fan, photo: "fan" },
  { value: "rice_cooker", label: "Rice Cooker", icon: CookingPot, photo: "rice_cooker" },
  { value: "kettle", label: "Electric Kettle", icon: CookingPot, photo: "kettle" },
  { value: "toaster", label: "Toaster", icon: CookingPot, photo: "toaster" },
  { value: "iron", label: "Iron", icon: Wrench, photo: "iron" },
  { value: "vacuum_cleaner", label: "Vacuum Cleaner", icon: Wrench, photo: "vacuum_cleaner" },
  { value: "room_heater", label: "Room Heater", icon: Wrench, photo: "room_heater" },
  { value: "kitchen", label: "Other Kitchen Appliance", icon: CookingPot },
  { value: "other", label: "Other", icon: Wrench },
];
export const applianceType = (v: string) => APPLIANCE_TYPES.find((t) => t.value === v) ?? APPLIANCE_TYPES[APPLIANCE_TYPES.length - 1];

export function ApplianceIcon({ category, size = "md" }: { category: string; size?: "sm" | "md" | "lg" }) {
  const t = applianceType(category);
  const s = size === "sm" ? "h-10 w-10" : size === "lg" ? "h-20 w-20" : "h-14 w-14";
  const i = size === "sm" ? "h-5 w-5" : size === "lg" ? "h-10 w-10" : "h-7 w-7";
  return (
    <div className={`${s} grid shrink-0 place-items-center overflow-hidden rounded-xl border border-lilac-200 bg-white`}>
      {t.photo
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={`/appliances/${t.photo}.webp`} alt={t.label} className="h-full w-full object-contain p-0.5" loading="lazy" />
        : <t.icon className={`${i} text-plum-600`} strokeWidth={1.6} />}
    </div>
  );
}

// Customer-facing status vocabulary for the shared repair_status enum.
export const STATUS: Record<string, { label: string; cls: string; step: number }> = {
  draft: { label: "Draft", cls: "bg-gray-100 text-gray-700", step: 0 },
  intake_processing: { label: "AI Investigation", cls: "bg-lilac-100 text-plum-700", step: 1 },
  awaiting_customer_information: { label: "Needs Your Input", cls: "bg-amber-100 text-amber-800", step: 1 },
  ready_for_technician: { label: "Reported", cls: "bg-amber-100 text-amber-800", step: 2 },
  assigned: { label: "Assigned", cls: "bg-violet-100 text-violet-800", step: 3 },
  under_investigation: { label: "Diagnosing", cls: "bg-blue-100 text-blue-800", step: 4 },
  awaiting_expert: { label: "Expert Review", cls: "bg-blue-100 text-blue-800", step: 4 },
  awaiting_parts: { label: "Awaiting Parts", cls: "bg-orange-100 text-orange-800", step: 4 },
  repair_in_progress: { label: "In Progress", cls: "bg-blue-100 text-blue-800", step: 4 },
  awaiting_quality_check: { label: "Quality Check", cls: "bg-indigo-100 text-indigo-800", step: 5 },
  awaiting_customer_confirmation: { label: "Confirm Repair", cls: "bg-amber-100 text-amber-800", step: 5 },
  completed_verified: { label: "Completed", cls: "bg-emerald-100 text-emerald-800", step: 6 },
  closed_unverified: { label: "Closed", cls: "bg-gray-100 text-gray-700", step: 6 },
  cancelled: { label: "Cancelled", cls: "bg-red-100 text-red-700", step: 0 },
};
export const ACTIVE_STATUSES = Object.keys(STATUS).filter((s) => !["completed_verified", "closed_unverified", "cancelled", "draft"].includes(s));

export function StatusPill({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, cls: "bg-gray-100 text-gray-700" };
  return <span className={`pill ${s.cls}`}>{s.label}</span>;
}

export function PageHeader({ crumbs, title, subtitle, action }: { crumbs?: { label: string; href?: string }[]; title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1.5 text-sm text-muted">
            {crumbs.map((c, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {c.href ? <Link href={c.href} className="hover:text-plum-700">{c.label}</Link> : <span className="font-medium text-ink">{c.label}</span>}
                {i < crumbs.length - 1 && <ChevronRight className="h-3.5 w-3.5" />}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ icon: Icon, value, label, href, tone = "plum" }: { icon: LucideIcon; value: number | string; label: string; href?: string; tone?: "plum" | "green" | "amber" | "blue" }) {
  const tones = { plum: "bg-lilac-100 text-plum-600", green: "bg-emerald-100 text-emerald-600", amber: "bg-amber-100 text-amber-600", blue: "bg-blue-100 text-blue-600" };
  const body = (
    <div className="card flex items-center gap-4 p-4 transition hover:border-lilac-300">
      <div className={`grid h-12 w-12 place-items-center rounded-xl ${tones[tone]}`}><Icon className="h-6 w-6" /></div>
      <div className="flex-1">
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-sm text-muted">{label}</div>
      </div>
      {href && <ChevronRight className="h-5 w-5 text-muted" />}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-lilac-100"><Icon className="h-7 w-7 text-plum-600" /></div>
      <div className="font-semibold">{title}</div>
      <p className="max-w-sm text-sm text-muted">{text}</p>
      {action}
    </div>
  );
}

export const fmtDate = (d: string | null | undefined, withTime = false) =>
  d ? new Date(d).toLocaleString("en-IN", withTime ? { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" }) : "—";

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "U";
