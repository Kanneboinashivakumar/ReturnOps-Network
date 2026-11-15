import { CheckCircle2, Star, Timer, Briefcase, Target, Lightbulb, BarChart3, PieChart } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatCard, applianceType, ApplianceIcon } from "@/components/ui";

type J = { status: string; created_at: string; completed_at: string | null; appliance: { category: string } | null; review: { rating: number }[] | { rating: number } | null };

// Performance (REF-025): every figure is computed from this technician's own repairs and reviews. No targets invented.
export default async function PerformancePage() {
  const { sb, user } = await requireRole("technician");
  const { data } = await sb.from("repair_requests").select("status, created_at, completed_at, appliance:appliances(category), review:repair_reviews(rating)").eq("assigned_technician_id", user.id);
  const jobs = (data ?? []) as unknown as J[];
  const done = jobs.filter((j) => j.status === "completed_verified");
  const ratings = done.flatMap((j) => (Array.isArray(j.review) ? j.review.map((x) => x.rating) : j.review ? [j.review.rating] : []));
  const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : "—";
  const hours = done.filter((j) => j.completed_at).map((j) => (new Date(j.completed_at!).getTime() - new Date(j.created_at).getTime()) / 36e5).sort((a, b) => a - b);
  const median = hours.length ? hours[Math.floor(hours.length / 2)] : null;
  const byMonth = new Map<string, number>();
  for (const j of [...done].sort((a, b) => a.completed_at!.localeCompare(b.completed_at!))) { const k = new Date(j.completed_at!).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }); byMonth.set(k, (byMonth.get(k) ?? 0) + 1); }
  const maxM = Math.max(1, ...byMonth.values());
  const byCat = new Map<string, number>();
  for (const j of jobs) { const c = j.appliance?.category ?? "other"; byCat.set(c, (byCat.get(c) ?? 0) + 1); }
  const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const dist = [5, 4, 3, 2, 1].map((s) => [s, ratings.filter((r) => r === s).length] as const);
  const rate = jobs.length ? Math.round((done.length / jobs.length) * 100) : 0;
  const insights = [
    cats[0] && `Most of your work is on ${applianceType(cats[0][0]).label.toLowerCase()}s (${cats[0][1]} job${cats[0][1] > 1 ? "s" : ""}).`,
    ratings.length && `${Math.round((ratings.filter((r) => r >= 4).length / ratings.length) * 100)}% of your reviews are 4★ or higher.`,
    median !== null && `Median time from customer report to verified completion: ${median.toFixed(1)} h.`,
    jobs.length - done.length > 0 && `${jobs.length - done.length} job${jobs.length - done.length > 1 ? "s are" : " is"} still open — check My Jobs for scheduled visits.`,
  ].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader crumbs={[{ label: "Technician Workspace" }, { label: "Performance" }]} title="Performance" subtitle="Calculated from your assigned jobs, verified completions and customer reviews." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Briefcase} value={jobs.length} label="Jobs assigned" />
        <StatCard icon={CheckCircle2} value={done.length} label="Verified completions" tone="green" />
        <StatCard icon={Target} value={`${rate}%`} label="Completion rate" tone="blue" />
        <StatCard icon={Star} value={avg} label={`Avg rating (${ratings.length})`} tone="amber" />
        <StatCard icon={Timer} value={median !== null ? `${median.toFixed(1)} h` : "—"} label="Median resolution" tone="blue" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 font-bold"><BarChart3 className="h-5 w-5 text-plum-600" /> Verified completions by month</h2>
          {!byMonth.size ? <p className="text-sm text-muted">No completed repairs yet.</p> : (
            <div className="flex h-52 items-end gap-6 border-b border-lilac-200 px-2">
              {[...byMonth.entries()].map(([m, n]) => (
                <div key={m} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-xs font-semibold">{n}</span>
                  <div className="w-full max-w-14 rounded-t-lg bg-gradient-to-t from-plum-700 to-violet-brand" style={{ height: `${(n / maxM) * 85}%` }} title={`${n} in ${m}`} />
                  <span className="text-xs text-muted">{m}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 font-bold"><PieChart className="h-5 w-5 text-plum-600" /> Jobs by appliance</h2>
          <ul className="space-y-3">{cats.map(([c, n]) => (
            <li key={c} className="flex items-center gap-3 text-sm"><ApplianceIcon category={c} size="sm" /><span className="w-36 truncate">{applianceType(c).label}</span>
              <span className="h-2 flex-1 rounded-full bg-lilac-100"><span className="block h-2 rounded-full bg-plum-600" style={{ width: `${(n / Math.max(1, jobs.length)) * 100}%` }} /></span><b className="w-6 text-right">{n}</b></li>
          ))}</ul>
        </section>
        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 font-bold"><Star className="h-5 w-5 text-amber-500" /> Rating distribution</h2>
          {!ratings.length ? <p className="text-sm text-muted">No reviews yet.</p> : (
            <ul className="space-y-2">{dist.map(([s, n]) => (
              <li key={s} className="flex items-center gap-3 text-sm"><span className="w-8">{s}★</span><span className="h-2 flex-1 rounded-full bg-lilac-100"><span className="block h-2 rounded-full bg-amber-400" style={{ width: `${(n / ratings.length) * 100}%` }} /></span><span className="w-6 text-right text-muted">{n}</span></li>
            ))}</ul>
          )}
        </section>
        <section className="card p-5">
          <h2 className="mb-4 flex items-center gap-2 font-bold"><Lightbulb className="h-5 w-5 text-plum-600" /> Insights</h2>
          {!insights.length ? <p className="text-sm text-muted">Insights appear once you complete jobs.</p> : <ul className="space-y-2 text-sm">{insights.map((t) => <li key={t} className="rounded-xl bg-lilac-50 p-3">{t}</li>)}</ul>}
          <p className="mt-3 text-xs text-muted">Computed from your records only — no comparison targets are assumed.</p>
        </section>
      </div>
    </div>
  );
}
