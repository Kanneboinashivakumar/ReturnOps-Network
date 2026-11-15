import Link from "next/link";
import { ClipboardList, Loader, CheckCircle2, Star, MapPin, CalendarDays, Sparkles, ArrowRight, Package, Users, BookOpen, ShieldCheck, Timer, Target, Inbox, Square, CheckSquare } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatCard, StatusPill, ApplianceIcon, applianceType, fmtDate } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";
import { ActivityFeed } from "@/components/activity";
import { AcceptButton } from "./client";

type Job = {
  id: string; code: string; title: string; status: string; urgency: string; created_at: string; completed_at: string | null; scheduled_at: string | null; visit_address: string | null;
  assigned_technician_id: string | null; case_brief: { headline?: string; possible_causes?: { cause: string; likelihood: string }[] } | null;
  appliance: { category: string; brand: string; model: string | null; serial_number: string | null; warranty_expiry: string | null } | null;
  review: { rating: number }[] | { rating: number } | null;
};
const CHECKLIST = ["Confirm issue with customer", "Run diagnostic tests / error code", "Identify root cause", "Repair or replace faulty part", "Verify and close with customer"];
const weekAgoMs = () => Date.now() - 7 * 864e5;
const STEP: Record<string, number> = { assigned: 0, under_investigation: 2, awaiting_expert: 2, awaiting_parts: 3, repair_in_progress: 3, awaiting_quality_check: 4 };
const OPEN = (s: string) => !["completed_verified", "closed_unverified", "cancelled"].includes(s);

// Technician Dashboard (REF-055): everything is derived from rows visible to this technician (RLS).
export default async function TechDashboard(props: PageProps<"/technician">) {
  const { job: selectedId } = (await props.searchParams) as { job?: string };
  const { sb, profile, user } = await requireRole("technician");
  const [{ data }, { data: notes }] = await Promise.all([
    sb.from("repair_requests")
      .select("id, code, title, status, urgency, created_at, completed_at, scheduled_at, visit_address, assigned_technician_id, case_brief, appliance:appliances(category, brand, model, serial_number, warranty_expiry), review:repair_reviews(rating)")
      .order("scheduled_at", { ascending: true, nullsFirst: false }),
    sb.from("notifications").select("id, title, body, created_at, link, type").order("created_at", { ascending: false }).limit(5),
  ]);
  const jobs = (data ?? []) as unknown as Job[];
  const mine = jobs.filter((j) => j.assigned_technician_id === user.id);
  const queue = jobs.filter((j) => !j.assigned_technician_id && j.status === "ready_for_technician");
  const active = mine.filter((j) => OPEN(j.status));
  const done = mine.filter((j) => j.status === "completed_verified");
  const weekAgo = weekAgoMs();
  const ratings = done.flatMap((j) => (Array.isArray(j.review) ? j.review.map((r) => r.rating) : j.review ? [j.review.rating] : []));
  const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : "—";
  const hrs = done.filter((j) => j.completed_at).map((j) => (new Date(j.completed_at!).getTime() - new Date(j.created_at).getTime()) / 36e5).sort((a, b) => a - b);
  const listed = [...active, ...queue];
  const sel = listed.find((j) => j.id === selectedId) ?? listed[0];
  const { data: ev } = sel ? await sb.from("repair_evidence").select("storage_path, description").eq("repair_id", sel.id).limit(1) : { data: null };
  const photo = ev?.[0] ? (await sb.storage.from("evidence").createSignedUrl(ev[0].storage_path, 600)).data?.signedUrl : null;
  const stepDone = (i: number) => !!sel && (STEP[sel.status] ?? 0) > i;

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <RealtimeRefresh table="repair_requests" />
      <PageHeader crumbs={[{ label: "Technician Workspace" }, { label: "Dashboard" }]} title="Technician Dashboard"
        subtitle={`Welcome back, ${profile.full_name}. Manage your repair jobs, get AI case insights and collaborate with experts.`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ClipboardList} value={active.length} label="Open jobs" href="/technician/jobs" />
        <StatCard icon={Loader} value={active.filter((j) => ["under_investigation", "repair_in_progress", "awaiting_quality_check"].includes(j.status)).length} label="In progress" tone="blue" />
        <StatCard icon={CheckCircle2} value={done.filter((j) => j.completed_at && new Date(j.completed_at).getTime() > weekAgo).length} label="Completed (this week)" tone="green" href="/technician/history" />
        <StatCard icon={Star} value={avg} label={`Customer rating (${ratings.length})`} tone="amber" href="/technician/performance" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-bold"><CalendarDays className="h-5 w-5 text-plum-600" /> Job Queue ({listed.length})</h2><Link href="/technician/jobs" className="text-sm font-semibold text-plum-600">View all →</Link></div>
          {!listed.length ? <div className="py-10 text-center text-sm text-muted"><Inbox className="mx-auto mb-2 h-8 w-8 text-plum-500" />No open jobs. New cases appear here live.</div> : (
            <ul className="space-y-2">{listed.slice(0, 6).map((j) => (
              <li key={j.id}><Link href={`/technician?job=${j.id}`} scroll={false} className={`flex items-center gap-3 rounded-xl border p-3 transition ${sel?.id === j.id ? "border-plum-500 bg-lilac-100" : "border-lilac-200 hover:border-lilac-300"}`}>
                <ApplianceIcon category={j.appliance?.category ?? "other"} size="sm" />
                <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-muted">{j.code}</span><span className="block truncate font-semibold">{j.appliance ? applianceType(j.appliance.category).label : ""} – {j.title}</span>
                  <span className="flex items-center gap-2 text-xs text-muted"><MapPin className="h-3 w-3" />{j.visit_address?.split(",").slice(-1)[0]?.trim() ?? "Address on accept"}<CalendarDays className="h-3 w-3" />{j.scheduled_at ? fmtDate(j.scheduled_at, true) : "Not scheduled"}</span></span>
                {j.assigned_technician_id ? <StatusPill status={j.status} /> : <span className="pill bg-amber-100 text-amber-800">Open</span>}
              </Link></li>
            ))}</ul>
          )}
        </section>

        <section className="card overflow-hidden p-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Sparkles className="h-5 w-5 text-plum-600" /> AI Case Brief</h2>
          {!sel?.case_brief ? <p className="text-sm text-muted">Select a job to see its brief.</p> : (
            <div className="space-y-3 text-sm">
              <p className="rounded-xl bg-lilac-50 p-3 font-semibold">{sel.case_brief.headline}</p>
              <div className="rounded-xl border border-lilac-200 p-3">
                <div className="mb-1 text-xs font-semibold text-plum-700">Likely causes · Gemini (unconfirmed)</div>
                <ul className="space-y-1">{(sel.case_brief.possible_causes ?? []).slice(0, 3).map((c) => <li key={c.cause} className="flex justify-between gap-2"><span>• {c.cause}</span><span className="pill bg-lilac-100 text-plum-700">{c.likelihood}</span></li>)}</ul>
              </div>
              {photo && <div><div className="mb-1 text-xs font-semibold text-muted">Customer photo</div>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={photo} alt={ev?.[0]?.description ?? ""} className="h-32 w-full rounded-xl border border-lilac-200 object-contain" /></div>}
              <Link href={`/technician/jobs/${sel.id}`} className="btn-secondary w-full">Open full brief & conversation <ArrowRight className="h-4 w-4" /></Link>
            </div>
          )}
        </section>

        <section className="card p-5">
          {!sel ? <p className="text-sm text-muted">No job selected.</p> : (
            <>
              <div className="flex items-start justify-between gap-2"><div><h2 className="text-lg font-bold">Job {sel.code}</h2><p className="text-sm text-muted">{sel.title}</p></div>{sel.assigned_technician_id ? <StatusPill status={sel.status} /> : <span className="pill bg-amber-100 text-amber-800">Open</span>}</div>
              <div className="mt-3 flex gap-3">
                <ApplianceIcon category={sel.appliance?.category ?? "other"} size="lg" />
                <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-muted">Brand</dt><dd className="font-medium">{sel.appliance?.brand}</dd>
                  <dt className="text-muted">Model</dt><dd className="font-medium">{sel.appliance?.model ?? "—"}</dd>
                  <dt className="text-muted">Serial</dt><dd className="truncate font-medium">{sel.appliance?.serial_number ?? "—"}</dd>
                  <dt className="text-muted">Warranty</dt><dd className={sel.appliance?.warranty_expiry && new Date(sel.appliance.warranty_expiry) > new Date() ? "font-medium text-emerald-700" : "font-medium text-amber-700"}>{sel.appliance?.warranty_expiry ? `till ${fmtDate(sel.appliance.warranty_expiry)}` : "Unknown"}</dd>
                </dl>
              </div>
              <h3 className="mt-4 mb-2 flex items-center justify-between text-sm font-bold">Service Checklist <span className="text-muted">{CHECKLIST.filter((_, i) => stepDone(i)).length}/5</span></h3>
              <ul className="space-y-1.5 text-sm">{CHECKLIST.map((c, i) => <li key={c} className="flex items-center gap-2">{stepDone(i) ? <CheckSquare className="h-4 w-4 text-emerald-600" /> : <Square className="h-4 w-4 text-lilac-300" />}{c}</li>)}</ul>
              <div className="mt-4">{sel.assigned_technician_id ? <Link href={`/technician/jobs/${sel.id}`} className="btn-primary w-full py-3">{sel.status === "assigned" ? "Start Investigation" : "Continue Job"} <ArrowRight className="h-4 w-4" /></Link> : <div className="flex justify-end"><AcceptButton id={sel.id} /></div>}</div>
            </>
          )}
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">My Performance</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[[CheckCircle2, done.length, "Jobs completed", "text-emerald-600"], [Timer, hrs.length ? `${hrs[Math.floor(hrs.length / 2)].toFixed(1)} h` : "—", "Median resolution", "text-plum-600"], [Star, avg, "Customer rating", "text-amber-500"], [Target, done.length ? `${Math.round((done.length / Math.max(1, mine.length)) * 100)}%` : "—", "Completion rate", "text-blue-600"]].map(([I, v, l, c]) => {
              const Icon = I as typeof Star;
              return <div key={l as string} className="rounded-xl bg-lilac-50 p-3 text-center"><Icon className={`mx-auto h-5 w-5 ${c as string}`} /><div className="mt-1 text-xl font-bold">{v as string}</div><div className="text-xs text-muted">{l as string}</div></div>;
            })}
          </div>
        </section>
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Quick Actions</h2>
          <div className="grid grid-cols-3 gap-2">
            {[["/technician/parts", Package, "Check Parts Stock"], ["/technician/experts", Users, "Ask an Expert"], ["/technician/briefs", BookOpen, "AI Case Briefs"]].map(([h, I, l]) => {
              const Icon = I as typeof Star;
              return <Link key={h as string} href={h as string} className="flex flex-col items-center gap-2 rounded-xl bg-lilac-50 px-2 py-4 text-center text-sm font-medium hover:bg-lilac-100"><Icon className="h-6 w-6 text-plum-600" />{l as string}</Link>;
            })}
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Completion requires a confirmed root cause and 5/5 quality checks.</p>
        </section>
        <ActivityFeed title="Latest Updates" items={(notes ?? []).map((n) => ({ id: n.id, summary: `${n.title} — ${n.body}`, provenance: n.type === "assignment" ? "system_event" : "technician_observed", created_at: n.created_at, repair_id: n.link?.split("/").pop() ?? null }))} empty="Assignments and job updates will appear here live." linkFor={(id) => `/technician/jobs/${id}`} />
      </div>
    </div>
  );
}
