import Link from "next/link";
import { History, Wrench, CheckCircle2, Star, Timer, User, MapPin, CalendarDays, ShieldCheck, Package, Sparkles, ChevronRight } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatCard, EmptyState, fmtDate, applianceType, ApplianceIcon } from "@/components/ui";

type Row = {
  id: string; code: string; title: string; created_at: string; completed_at: string | null; visit_address: string | null;
  case_brief: { headline?: string; possible_causes?: { cause: string; likelihood: string }[] } | null;
  appliance: { category: string; brand: string; model: string | null } | null;
  customer: { full_name: string } | null;
  review: { rating: number; comment: string | null }[] | { rating: number; comment: string | null } | null;
};
const one = <T,>(v: T[] | T | null) => (Array.isArray(v) ? v[0] ?? null : v);

// Service History (REF-030): verified repairs completed by this technician, with a detail panel.
export default async function HistoryPage(props: PageProps<"/technician/history">) {
  const { job } = (await props.searchParams) as { job?: string };
  const { sb, user } = await requireRole("technician");
  const { data } = await sb.from("repair_requests")
    .select("id, code, title, created_at, completed_at, visit_address, case_brief, appliance:appliances(category, brand, model), customer:profiles!repair_requests_customer_id_fkey(full_name), review:repair_reviews(rating, comment)")
    .eq("assigned_technician_id", user.id).eq("status", "completed_verified").order("completed_at", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];
  const sel = rows.find((r) => r.id === job) ?? rows[0];
  const { data: log } = sel ? await sb.from("repair_work_log").select("kind, text").eq("repair_id", sel.id).order("created_at") : { data: [] };
  const ratings = rows.map((r) => one(r.review)?.rating).filter((v): v is number => !!v);
  const hrs = rows.filter((r) => r.completed_at).map((r) => (new Date(r.completed_at!).getTime() - new Date(r.created_at).getTime()) / 36e5);
  const pick = (k: string) => (log ?? []).filter((l) => l.kind === k).map((l) => l.text);
  const rev = sel ? one(sel.review) : null;

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader crumbs={[{ label: "Technician Workspace" }, { label: "Service History" }]} title="Service History" subtitle="Your past repairs, diagnoses, parts used and outcomes." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wrench} value={rows.length} label="Verified repairs" />
        <StatCard icon={CheckCircle2} value={rows.length ? "100%" : "—"} label="Passed 5/5 quality checks" tone="green" />
        <StatCard icon={Timer} value={hrs.length ? `${(hrs.reduce((a, b) => a + b, 0) / hrs.length).toFixed(1)} h` : "—"} label="Avg report → completion" tone="blue" />
        <StatCard icon={Star} value={ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : "—"} label={`Avg rating (${ratings.length})`} tone="amber" />
      </div>
      {!rows.length ? <div className="card"><EmptyState icon={History} title="No completed repairs yet" text="Verified repairs will be listed here." /></div> : (
        <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
          <section className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-lilac-100 text-left text-xs text-plum-800"><tr><th className="p-3">Job</th><th className="p-3">Appliance</th><th className="p-3">Issue</th><th className="p-3">Completed</th><th className="p-3">Rating</th><th /></tr></thead>
              <tbody className="divide-y divide-lilac-200">{rows.map((r) => {
                const rt = one(r.review)?.rating;
                return (
                  <tr key={r.id} className={sel?.id === r.id ? "bg-lilac-50" : "hover:bg-lilac-50"}>
                    <td className="p-3 font-semibold"><Link href={`?job=${r.id}`} scroll={false} className="text-plum-700 hover:underline">{r.code}</Link></td>
                    <td className="p-3"><div className="flex items-center gap-2"><ApplianceIcon category={r.appliance?.category ?? "other"} size="sm" /><span><span className="block font-medium">{r.appliance ? applianceType(r.appliance.category).label : "—"}</span><span className="text-xs text-muted">{r.appliance?.brand}</span></span></div></td>
                    <td className="p-3">{r.title}</td>
                    <td className="p-3">{fmtDate(r.completed_at)}</td>
                    <td className="p-3">{rt ? <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{rt.toFixed(1)}</span> : "—"}</td>
                    <td className="p-3"><Link href={`?job=${r.id}`} scroll={false} aria-label="Details"><ChevronRight className="h-4 w-4 text-muted" /></Link></td>
                  </tr>
                );
              })}</tbody>
            </table>
          </section>
          {sel && (
            <section className="card p-5">
              <div className="flex items-start gap-3">
                <ApplianceIcon category={sel.appliance?.category ?? "other"} size="lg" />
                <div className="flex-1"><div className="flex items-center gap-2"><h2 className="text-lg font-bold">{sel.code}</h2><span className="pill bg-emerald-100 text-emerald-700">Resolved</span></div><p className="text-sm text-muted">{sel.appliance ? applianceType(sel.appliance.category).label : ""} – {sel.title}</p></div>
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div className="flex gap-2"><User className="h-4 w-4 text-plum-600" /><div><dt className="text-muted">Customer</dt><dd className="font-medium">{sel.customer?.full_name ?? "—"}</dd></div></div>
                <div className="flex gap-2"><MapPin className="h-4 w-4 text-plum-600" /><div><dt className="text-muted">Location</dt><dd className="font-medium">{sel.visit_address?.split(",").slice(-1)[0]?.trim() ?? "—"}</dd></div></div>
                <div className="flex gap-2"><CalendarDays className="h-4 w-4 text-plum-600" /><div><dt className="text-muted">Completed</dt><dd className="font-medium">{fmtDate(sel.completed_at, true)}</dd></div></div>
                <div className="flex gap-2"><Star className="h-4 w-4 text-amber-500" /><div><dt className="text-muted">Customer rating</dt><dd className="font-medium">{rev ? `${rev.rating}/5` : "Not rated"}</dd></div></div>
              </dl>
              <div className="mt-4 space-y-2 text-sm">
                {[[ShieldCheck, "Root cause", pick("root_cause")], [Wrench, "Repair action", pick("action")], [Package, "Parts used", pick("part")]].map(([I, l, v]) => {
                  const Icon = I as typeof Star;
                  return <div key={l as string} className="flex gap-2 rounded-xl bg-lilac-50 p-3"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-plum-600" /><div><div className="font-semibold">{l as string}</div><div className="text-muted">{(v as string[]).join("; ") || "—"}</div></div></div>;
                })}
                {rev?.comment && <blockquote className="rounded-xl border border-lilac-200 p-3 italic">“{rev.comment}”</blockquote>}
              </div>
              {sel.case_brief && (
                <div className="mt-4 rounded-xl border border-lilac-200 p-3 text-sm">
                  <div className="mb-1 flex items-center gap-1.5 font-semibold"><Sparkles className="h-4 w-4 text-plum-600" /> AI investigation (Prisma · Gemini · Timbre)</div>
                  <p className="text-muted">{sel.case_brief.headline}</p>
                  <ul className="mt-1">{(sel.case_brief.possible_causes ?? []).slice(0, 3).map((c) => <li key={c.cause}>• {c.cause} <span className="text-xs text-muted">({c.likelihood})</span></li>)}</ul>
                </div>
              )}
              <Link href={`/technician/jobs/${sel.id}`} className="btn-secondary mt-4 w-full">Open full job record</Link>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
