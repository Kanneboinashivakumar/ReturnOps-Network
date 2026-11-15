import { ClipboardList, CheckCircle2, Timer, Star, Target, Lightbulb, Download, PieChart, BarChart3 } from "lucide-react";
import { institutionData, institutionMetrics, hoursSince, SLA_HOURS } from "@/lib/admin-data";
import { PageHeader, StatCard, STATUS, ACTIVE_STATUSES, applianceType, ApplianceIcon } from "@/components/ui";
import { TrendChart, AIPipelineCard } from "@/components/admin-widgets";

// Analytics & Reports (REF-035): computed from the institution's repairs; CSV export is real.
export default async function Analytics() {
  const { sb, repairs } = await institutionData();
  const m = await institutionMetrics(sb, repairs);
  const done = repairs.filter((r) => r.status === "completed_verified");
  const active = repairs.filter((r) => ACTIVE_STATUSES.includes(r.status));
  const late = active.filter((r) => hoursSince(r.created_at) > SLA_HOURS.complete).length;
  const byCat = new Map<string, number>();
  for (const r of repairs) { const c = r.appliance?.category ?? "other"; byCat.set(c, (byCat.get(c) ?? 0) + 1); }
  const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const byStatus = Object.entries(repairs.reduce<Record<string, number>>((a, r) => ({ ...a, [r.status]: (a[r.status] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const maxS = Math.max(1, ...byStatus.map(([, n]) => n));
  const COLORS = ["#6d28d9", "#a78bfa", "#c084fc", "#93c5fd", "#fcd34d", "#d1d5db"];
  const pct = cats.map(([, n]) => (n / Math.max(1, repairs.length)) * 100);
  const donut = pct.map((p, i) => { const from = pct.slice(0, i).reduce((a, b) => a + b, 0); return `${COLORS[i % COLORS.length]} ${from}% ${from + p}%`; }).join(", ");
  const insights = [
    cats[0] && `Most requests are for ${applianceType(cats[0][0]).label.toLowerCase()}s (${Math.round((cats[0][1] / repairs.length) * 100)}%).`,
    m.reasoning.calls && `Gemini produced ${m.reasoning.calls} case analyses; ${m.tts.calls} questions/briefs were spoken by Timbre.`,
    m.avgResolutionH !== null && `Average report-to-verified-completion time is ${m.avgResolutionH.toFixed(1)} h.`,
    `${late} active request${late === 1 ? "" : "s"} past the ${SLA_HOURS.complete} h resolution SLA.`,
  ].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      <PageHeader crumbs={[{ label: "Institution Workspace" }, { label: "Analytics & Reports" }]} title="Analytics & Reports" subtitle="Track performance and generate reports across your repair network."
        action={<a href="/api/admin/export" className="btn-primary"><Download className="h-4 w-4" /> Export CSV Report</a>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={ClipboardList} value={repairs.length} label="Total requests" />
        <StatCard icon={CheckCircle2} value={done.length} label="Resolved (verified)" tone="green" />
        <StatCard icon={Timer} value={m.avgResolutionH !== null ? `${m.avgResolutionH.toFixed(1)} h` : "—"} label="Avg resolution" tone="blue" />
        <StatCard icon={Star} value={m.avgRating ? `${m.avgRating.toFixed(1)} / 5` : "—"} label={`Customer rating (${m.ratingCount})`} tone="amber" />
        <StatCard icon={Target} value={active.length + done.length ? `${Math.round(((active.length + done.length - late) / (active.length + done.length)) * 100)}%` : "—"} label="SLA compliance" tone="green" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <TrendChart trend={m.trend} title="Service Requests Trend" />
        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><PieChart className="h-5 w-5 text-plum-600" /> Requests by Appliance</h2>
          <div className="flex items-center gap-5">
            <div className="relative grid h-36 w-36 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(${donut || "#eee6f3 0 100%"})` }}>
              <div className="grid h-24 w-24 place-items-center rounded-full bg-white text-center"><div><div className="text-2xl font-extrabold">{repairs.length}</div><div className="text-xs text-muted">requests</div></div></div>
            </div>
            <ul className="space-y-1.5 text-sm">{cats.map(([c, n], i) => <li key={c} className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} /><span className="flex-1">{applianceType(c).label}</span><b>{Math.round((n / repairs.length) * 100)}%</b></li>)}</ul>
          </div>
        </section>
        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><BarChart3 className="h-5 w-5 text-plum-600" /> Status Distribution</h2>
          <ul className="space-y-2">{byStatus.map(([s, n]) => <li key={s} className="text-sm"><div className="mb-1 flex justify-between"><span>{STATUS[s]?.label ?? s}</span><b>{n}</b></div><div className="h-2 rounded-full bg-lilac-100"><div className="h-2 rounded-full bg-plum-600" style={{ width: `${(n / maxS) * 100}%` }} /></div></li>)}</ul>
        </section>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <AIPipelineCard stt={m.stt} reasoning={m.reasoning} tts={m.tts} title="AI – Operational Insights" />
        <section className="card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Lightbulb className="h-5 w-5 text-plum-600" /> Key Insights</h2>
          <ul className="space-y-2 text-sm">{insights.map((t) => <li key={t} className="flex gap-2 rounded-xl bg-lilac-50 p-3"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />{t}</li>)}</ul>
          <h3 className="mt-5 mb-2 font-bold">Top appliances</h3>
          <div className="flex flex-wrap gap-2">{cats.slice(0, 4).map(([c, n]) => <span key={c} className="flex items-center gap-2 rounded-xl border border-lilac-200 px-3 py-1.5 text-sm"><ApplianceIcon category={c} size="sm" />{applianceType(c).label} · {n}</span>)}</div>
        </section>
      </div>
    </div>
  );
}
