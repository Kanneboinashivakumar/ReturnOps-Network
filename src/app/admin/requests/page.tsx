import Link from "next/link";
import { ClipboardList, Sparkles, User, MapPin, Clock, CheckCircle2, Circle, Download, ExternalLink, Flag } from "lucide-react";
import { institutionData, hoursSince, SLA_HOURS } from "@/lib/admin-data";
import { PageHeader, StatusPill, EmptyState, fmtDate, applianceType, ApplianceIcon, ACTIVE_STATUSES, STATUS } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";
import { AssignSelect } from "./assign";

const TABS = { all: "All", unassigned: "New / Unassigned", active: "In Progress", completed: "Resolved", cancelled: "Cancelled" } as const;
const PRIORITY: Record<string, string> = { high: "bg-red-100 text-red-700", normal: "bg-amber-100 text-amber-800", low: "bg-lilac-100 text-plum-700" };

// Service Requests (REF-029): filterable table + detail panel for the selected request.
export default async function RequestsPage(props: PageProps<"/admin/requests">) {
  const { tab = "all", sel: selId } = (await props.searchParams) as { tab?: keyof typeof TABS; sel?: string };
  const { sb, repairs, techs } = await institutionData();
  const match = (r: (typeof repairs)[number], t: string) =>
    t === "unassigned" ? r.status === "ready_for_technician" && !r.assigned_technician_id
    : t === "active" ? ACTIVE_STATUSES.includes(r.status)
    : t === "completed" ? r.status === "completed_verified"
    : t === "cancelled" ? r.status === "cancelled" : true;
  const list = repairs.filter((r) => match(r, tab));
  const sel = list.find((r) => r.id === selId) ?? list[0];
  const [{ data: hist }, { data: full }] = sel ? await Promise.all([
    sb.from("repair_status_history").select("to_status, created_at").eq("repair_id", sel.id).order("created_at"),
    sb.from("repair_requests").select("description, visit_address, customer:profiles!repair_requests_customer_id_fkey(full_name, phone)").eq("id", sel.id).maybeSingle(),
  ]) : [{ data: [] }, { data: null }];
  const brief = sel?.case_brief as null | { headline?: string; possible_causes?: { cause: string; likelihood: string }[] };
  const cust = full?.customer as unknown as { full_name: string; phone: string | null } | null;
  const slaDue = sel ? new Date(new Date(sel.created_at).getTime() + SLA_HOURS.complete * 36e5) : null;
  const slaLeftH = sel && ACTIVE_STATUSES.includes(sel.status) ? SLA_HOURS.complete - hoursSince(sel.created_at) : null;
  const q = (t: string, id?: string) => `?tab=${t}${id ? `&sel=${id}` : ""}`;

  return (
    <div className="mx-auto max-w-[1500px]">
      <RealtimeRefresh table="repair_requests" />
      <PageHeader crumbs={[{ label: "Institution Workspace" }, { label: "Service Requests" }]} title="Service Requests" subtitle="Manage, assign and monitor all repair requests across your institution."
        action={<a href="/api/admin/export" className="btn-secondary"><Download className="h-4 w-4" /> Export</a>} />
      <div className="mb-4 flex flex-wrap gap-2">
        {Object.entries(TABS).map(([k, l]) => <Link key={k} href={q(k)} className={`pill px-4 py-2 text-sm ${tab === k ? "bg-plum-600 text-white" : "border border-lilac-200 bg-white"}`}>{l} ({repairs.filter((r) => match(r, k)).length})</Link>)}
      </div>
      {!list.length ? <div className="card"><EmptyState icon={ClipboardList} title="No requests" text="Nothing matches this filter." /></div> : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section className="card min-w-0 overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-lilac-100 text-left text-xs text-plum-800"><tr><th className="p-3">Request</th><th className="p-3">Customer</th><th className="p-3">Appliance</th><th className="p-3">Priority</th><th className="p-3">Status</th></tr></thead>
              <tbody className="divide-y divide-lilac-200">{list.map((r) => (
                <tr key={r.id} className={sel?.id === r.id ? "bg-lilac-50" : "hover:bg-lilac-50"}>
                  <td className="p-3"><Link href={q(tab, r.id)} scroll={false} className="font-semibold text-plum-700 hover:underline">{r.code}</Link><div className="max-w-44 truncate text-xs text-muted">{r.title}</div></td>
                  <td className="p-3">{r.customer?.full_name}</td>
                  <td className="p-3" title={r.appliance ? applianceType(r.appliance.category).label : ""}><ApplianceIcon category={r.appliance?.category ?? "other"} size="sm" /></td>
                  <td className="p-3"><span className={`pill capitalize ${PRIORITY[r.urgency] ?? PRIORITY.normal}`}>{r.urgency}</span></td>
                  <td className="p-3"><StatusPill status={r.status} /></td>
                </tr>
              ))}</tbody>
            </table>
          </section>
          {sel && (
            <section className="card space-y-4 p-5">
              <div className="flex items-start gap-3">
                <ApplianceIcon category={sel.appliance?.category ?? "other"} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-bold">{sel.code}</h2><StatusPill status={sel.status} /></div>
                  <p className="font-medium">{sel.appliance ? applianceType(sel.appliance.category).label : ""} – {sel.title}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted"><span className="flex items-center gap-1"><User className="h-3 w-3" />{cust?.full_name}</span>{full?.visit_address && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{full.visit_address}</span>}<span>Created {fmtDate(sel.created_at, true)}</span></p>
                </div>
                <Link href={`/admin/requests/${sel.id}`} className="btn-ghost px-2" aria-label="Open full record"><ExternalLink className="h-4 w-4" /></Link>
              </div>
              <div className="rounded-xl bg-lilac-50 p-4 text-sm">
                <div className="mb-2 flex items-center gap-2 font-bold"><Sparkles className="h-4 w-4 text-plum-600" /> AI Case Brief <span className="ml-auto pill bg-white text-plum-700">Prisma · Gemini · Timbre</span></div>
                <p className="text-muted">“{full?.description}”</p>
                {brief?.headline ? <><p className="mt-2 font-semibold">{brief.headline}</p><ul className="mt-1">{(brief.possible_causes ?? []).slice(0, 3).map((c) => <li key={c.cause}>• {c.cause} <span className="text-xs text-muted">({c.likelihood})</span></li>)}</ul></> : <p className="mt-2 text-muted">AI intake in progress.</p>}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-lilac-200 p-4 text-sm">
                  <h3 className="mb-2 font-bold">Assignment & SLA</h3>
                  <AssignSelect repairId={sel.id} status={sel.status} current={sel.assigned_technician_id} techs={techs.map((t) => ({ id: t.id, name: t.full_name }))} />
                  <dl className="mt-3 space-y-1.5">
                    <div className="flex justify-between"><dt className="text-muted">Priority</dt><dd className="capitalize">{sel.urgency}</dd></div>
                    <div className="flex justify-between"><dt className="text-muted">Visit</dt><dd>{sel.scheduled_at ? fmtDate(sel.scheduled_at, true) : "—"}</dd></div>
                    <div className="flex justify-between"><dt className="text-muted">SLA (resolution)</dt><dd>{slaDue ? fmtDate(slaDue.toISOString(), true) : "—"}</dd></div>
                  </dl>
                  {slaLeftH !== null && <span className={`pill mt-2 ${slaLeftH > 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}><Clock className="h-3 w-3" />{slaLeftH > 0 ? `${Math.floor(slaLeftH)} h left` : "SLA breached"}</span>}
                </div>
                <div className="rounded-xl border border-lilac-200 p-4 text-sm">
                  <h3 className="mb-2 font-bold">Request Timeline</h3>
                  <ol className="space-y-2">{(hist ?? []).map((h, i) => (
                    <li key={i} className="flex gap-2">{i === (hist?.length ?? 0) - 1 && ACTIVE_STATUSES.includes(sel.status) ? <Circle className="mt-0.5 h-4 w-4 text-plum-600" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500" />}
                      <span><span className="block font-medium">{STATUS[h.to_status]?.label ?? h.to_status}</span><span className="text-xs text-muted">{fmtDate(h.created_at, true)}</span></span></li>
                  ))}</ol>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
