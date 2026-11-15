import Link from "next/link";
import { Sparkles, User, Wrench, ShieldCheck, CircleDot, Activity, Check, Bookmark, Mic, CalendarDays, IdCard } from "lucide-react";

const PROV: Record<string, { icon: typeof User; cls: string; label: string }> = {
  customer_reported: { icon: User, cls: "bg-amber-100 text-amber-700", label: "Customer" },
  customer_confirmed: { icon: User, cls: "bg-amber-100 text-amber-700", label: "Customer" },
  technician_observed: { icon: Wrench, cls: "bg-blue-100 text-blue-700", label: "Technician" },
  technician_confirmed: { icon: ShieldCheck, cls: "bg-emerald-100 text-emerald-700", label: "Verified" },
  ai_generated: { icon: Sparkles, cls: "bg-lilac-100 text-plum-700", label: "AI" },
  system_event: { icon: CircleDot, cls: "bg-gray-100 text-gray-600", label: "System" },
};

export const ago = (iso: string) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};

/** Timeline of stored events (passport events / status changes), newest first. */
export function ActivityFeed({ title = "Recent Activity", items, empty, linkFor }: {
  title?: string; items: { id: string; summary: string; provenance: string; created_at: string; repair_id?: string | null }[]; empty: string; linkFor?: (repairId: string) => string;
}) {
  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center gap-2"><Activity className="h-5 w-5 text-plum-600" /><h2 className="text-lg font-bold">{title}</h2>
        <span className="ml-auto flex items-center gap-1.5 text-xs font-medium text-emerald-700"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Live</span></div>
      {!items.length ? <p className="text-sm text-muted">{empty}</p> : (
        <ol className="space-y-3">
          {items.map((e) => {
            const p = PROV[e.provenance] ?? PROV.system_event;
            const body = (
              <span className="flex items-start gap-3">
                <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${p.cls}`}><p.icon className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm">{e.summary}</span><span className="text-xs text-muted">{p.label} · {ago(e.created_at)}</span></span>
              </span>
            );
            return <li key={e.id}>{e.repair_id && linkFor ? <Link href={linkFor(e.repair_id)} className="block rounded-lg hover:bg-lilac-50">{body}</Link> : body}</li>;
          })}
        </ol>
      )}
    </section>
  );
}

/** Customer onboarding: each step is ticked from real data, so it doubles as a "how it works" guide. */
export function JourneySteps({ hasAppliance, hasRepair, hasVoice, hasBrief, hasVisit, hasVerified, firstRepairId }: {
  hasAppliance: boolean; hasRepair: boolean; hasVoice: boolean; hasBrief: boolean; hasVisit: boolean; hasVerified: boolean; firstRepairId?: string;
}) {
  const steps = [
    { done: hasAppliance, icon: Bookmark, t: "Add an appliance", d: "Brand, model and warranty", href: "/customer/appliances/new" },
    { done: hasRepair && hasVoice, icon: Mic, t: "Report by voice", d: "Speak in English, Hindi or Telugu", href: "/customer/report" },
    { done: hasBrief, icon: Sparkles, t: "Answer AI questions", d: "Gemini asks, Timbre speaks", href: firstRepairId ? `/customer/repairs/${firstRepairId}/investigate` : "/customer/report" },
    { done: hasVisit, icon: CalendarDays, t: "Schedule a visit", d: "Pick a date and time slot", href: firstRepairId ? `/customer/repairs/${firstRepairId}/schedule` : "/customer/repairs" },
    { done: hasVerified, icon: IdCard, t: "Get a verified Passport", d: "Technician confirms the repair", href: "/customer/passport" },
  ];
  const n = steps.filter((s) => s.done).length;
  return (
    <section className="card p-5">
      <div className="mb-1 flex items-center justify-between"><h2 className="text-lg font-bold">Your Repair Journey</h2><span className="text-sm font-semibold text-plum-700">{n}/5 complete</span></div>
      <div className="mb-4 h-2 rounded-full bg-lilac-100"><div className="h-2 rounded-full bg-gradient-to-r from-plum-600 to-violet-brand transition-all" style={{ width: `${(n / 5) * 100}%` }} /></div>
      <ol className="grid gap-2 sm:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s.t}>
            <Link href={s.href} className={`flex h-full flex-col gap-2 rounded-xl border p-3 transition hover:border-plum-500 ${s.done ? "border-emerald-200 bg-emerald-50/60" : "border-lilac-200"}`}>
              <span className={`grid h-9 w-9 place-items-center rounded-full ${s.done ? "bg-emerald-500 text-white" : "bg-lilac-100 text-plum-700"}`}>{s.done ? <Check className="h-5 w-5" /> : <s.icon className="h-4 w-4" />}</span>
              <span className="text-sm font-semibold">{i + 1}. {s.t}</span>
              <span className="text-xs text-muted">{s.d}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
