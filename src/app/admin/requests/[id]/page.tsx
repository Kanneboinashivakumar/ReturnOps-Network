import { notFound } from "next/navigation";
import { Sparkles, User, Wrench, History } from "lucide-react";
import { institutionData } from "@/lib/admin-data";
import { PageHeader, StatusPill, ApplianceIcon, applianceType, fmtDate, STATUS } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";
import { AssignSelect } from "../assign";

// Request detail: complete operational history of one repair (customer intake -> AI -> technician -> verification).
export default async function RequestDetail(props: PageProps<"/admin/requests/[id]">) {
  const { id } = await props.params;
  const { sb, repairs, techs } = await institutionData();
  const r = repairs.find((x) => x.id === id);
  if (!r) notFound();
  const [{ data: hist }, { data: log }, { data: checks }, { data: runs }, { data: review }] = await Promise.all([
    sb.from("repair_status_history").select("to_status, note, created_at, actor:profiles(full_name)").eq("repair_id", id).order("created_at"),
    sb.from("repair_work_log").select("kind, text, created_at, author:profiles(full_name)").eq("repair_id", id).order("created_at"),
    sb.from("quality_checks").select("check_name, passed, confirmed_at").eq("repair_id", id),
    sb.from("ai_model_runs").select("task, model, status, latency_ms, created_at").eq("repair_id", id).order("created_at"),
    sb.from("repair_reviews").select("rating, comment").eq("repair_id", id).maybeSingle(),
  ]);
  const brief = r.case_brief as null | { headline: string; summary: string; possible_causes: { cause: string; likelihood: string }[] };
  return (
    <div className="mx-auto max-w-7xl">
      <RealtimeRefresh table="repair_requests" filter={`id=eq.${id}`} />
      <PageHeader crumbs={[{ label: "Institution Workspace" }, { label: "Service Requests", href: "/admin/requests" }, { label: r.code }]} title={r.title}
        action={<StatusPill status={r.status} />} />
      <div className="card mb-6 grid gap-4 p-5 md:grid-cols-[auto_1fr_1fr_1.2fr]">
        {r.appliance && <ApplianceIcon category={r.appliance.category} size="lg" />}
        <div><div className="text-sm text-muted">Appliance</div><div className="font-semibold">{r.appliance ? `${r.appliance.brand} ${applianceType(r.appliance.category).label}` : "—"}</div><div className="text-sm text-muted">{r.appliance?.model ?? ""}</div></div>
        <div><div className="text-sm text-muted">Customer</div><div className="flex items-center gap-1 font-semibold"><User className="h-4 w-4" />{r.customer?.full_name}</div><div className="text-sm text-muted">Visit: {r.scheduled_at ? fmtDate(r.scheduled_at, true) : "not scheduled"}</div></div>
        <div><div className="mb-1 text-sm text-muted">Technician</div><AssignSelect repairId={r.id} status={r.status} current={r.assigned_technician_id} techs={techs.map((t) => ({ id: t.id, name: t.full_name }))} /></div>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Sparkles className="h-5 w-5 text-plum-600" /> AI Case Brief <span className="ml-auto pill bg-lilac-100 text-plum-700">Gemini · suggestion</span></h2>
            {brief ? <div className="space-y-2 text-sm"><p className="font-semibold">{brief.headline}</p><p className="text-muted">{brief.summary}</p><ul>{brief.possible_causes.map((c) => <li key={c.cause}>• {c.cause} <span className="text-xs text-muted">({c.likelihood})</span></li>)}</ul></div> : <p className="text-sm text-muted">AI intake in progress.</p>}
          </section>
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Wrench className="h-5 w-5 text-plum-600" /> Technician work & quality</h2>
            {!log?.length ? <p className="text-sm text-muted">No technician entries yet.</p> : <ul className="space-y-2 text-sm">{log.map((l, i) => <li key={i} className="rounded-lg bg-lilac-50 p-2"><span className="text-xs font-semibold text-plum-700">{l.kind.replace("_", " ")} · {(l.author as unknown as { full_name: string })?.full_name} · {fmtDate(l.created_at, true)}</span><p>{l.text}</p></li>)}</ul>}
            {!!checks?.length && <ul className="mt-3 space-y-1 text-sm">{checks.map((c) => <li key={c.check_name} className="flex justify-between"><span>{c.check_name}</span><span className={c.passed ? "text-emerald-700" : c.passed === false ? "text-red-600" : "text-muted"}>{c.passed ? "Pass" : c.passed === false ? "Fail" : "Pending"}</span></li>)}</ul>}
            {review && <p className="mt-3 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-800">Customer rating: {review.rating}/5{review.comment ? ` — “${review.comment}”` : ""}</p>}
          </section>
        </div>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><History className="h-5 w-5 text-plum-600" /> Status history</h2>
            <ol className="space-y-2 text-sm">{(hist ?? []).map((h, i) => <li key={i} className="flex justify-between gap-3"><span>{STATUS[h.to_status]?.label ?? h.to_status} <span className="text-xs text-muted">by {(h.actor as unknown as { full_name: string })?.full_name ?? "system"}</span></span><span className="shrink-0 text-xs text-muted">{fmtDate(h.created_at, true)}</span></li>)}</ol>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-bold">AI model calls</h2>
            {!runs?.length ? <p className="text-sm text-muted">None.</p> : (
              <table className="w-full text-sm"><thead className="text-left text-muted"><tr><th>Task</th><th>Model</th><th>Status</th><th className="text-right">Latency</th></tr></thead>
                <tbody>{runs.map((x, i) => <tr key={i}><td>{x.task.toUpperCase()}</td><td>{x.model}</td><td className={x.status === "success" ? "text-emerald-700" : "text-red-600"}>{x.status}</td><td className="text-right">{x.latency_ms ? `${(x.latency_ms / 1000).toFixed(1)} s` : "—"}</td></tr>)}</tbody></table>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
