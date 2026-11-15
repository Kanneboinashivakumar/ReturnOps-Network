import Link from "next/link";
import { ClipboardList, CheckCircle2, Clock, Star, Timer, ShieldCheck, Wrench, Inbox, PlusCircle, Users, Package, BarChart3, Download } from "lucide-react";
import { institutionData, institutionMetrics, hoursSince, SLA_HOURS } from "@/lib/admin-data";
import { PageHeader, StatCard, STATUS, ACTIVE_STATUSES } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";
import { ActivityFeed } from "@/components/activity";
import { TrendChart, AIPipelineCard } from "@/components/admin-widgets";

// Admin Dashboard (REF-011 / owner screenshot). Every number derives from the institution's rows.
export default async function AdminDashboard() {
  const { sb, repairs, techs, institution } = await institutionData();
  const m = await institutionMetrics(sb, repairs);
  const { data: hist } = await sb.from("repair_status_history").select("id, to_status, created_at, repair_id, actor:profiles(full_name, role)").order("created_at", { ascending: false }).limit(6);
  const codeOf = new Map(repairs.map((r) => [r.id, r.code]));
  const active = repairs.filter((r) => ACTIVE_STATUSES.includes(r.status));
  const completed = repairs.filter((r) => r.status === "completed_verified");
  const unassigned = repairs.filter((r) => r.status === "ready_for_technician" && !r.assigned_technician_id);
  const late = active.filter((r) => hoursSince(r.created_at) > SLA_HOURS.complete).length + unassigned.filter((r) => hoursSince(r.updated_at) > SLA_HOURS.assign).length;
  const sla = active.length + completed.length ? Math.round(((active.length + completed.length - late) / (active.length + completed.length)) * 100) : null;
  const busyTechs = new Set(active.map((r) => r.assigned_technician_id).filter(Boolean)).size;

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <RealtimeRefresh table="repair_requests" />
      <RealtimeRefresh table="repair_status_history" />
      <PageHeader crumbs={[{ label: "Institution Workspace" }, { label: "Dashboard" }]} title="Admin Dashboard" subtitle={`${institution} — oversee operations, track performance and ensure seamless service delivery.`}
        action={<a href="/api/admin/export" className="btn-secondary"><Download className="h-4 w-4" /> Export Report</a>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ClipboardList} value={repairs.length} label="Total service requests" href="/admin/requests" />
        <StatCard icon={CheckCircle2} value={completed.length} label="Resolved (verified)" tone="green" href="/admin/requests?tab=completed" />
        <StatCard icon={Clock} value={active.length} label={`Pending · ${unassigned.length} unassigned`} tone="amber" href="/admin/requests?tab=active" />
        <StatCard icon={Star} value={m.avgRating ? `${m.avgRating.toFixed(1)} / 5` : "—"} label={`Customer rating (${m.ratingCount})`} tone="blue" href="/admin/quality" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <TrendChart trend={m.trend} />
        <AIPipelineCard stt={m.stt} reasoning={m.reasoning} tts={m.tts} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Operations Overview</h2>
          <div className="grid grid-cols-3 gap-3">
            {[[Timer, m.avgResolutionH !== null ? `${m.avgResolutionH.toFixed(1)} h` : "—", "Avg resolution"], [ShieldCheck, completed.length ? "100%" : "—", "QC pass on close"], [Star, m.avgRating ? m.avgRating.toFixed(1) : "—", "Customer rating"],
              [Clock, sla !== null ? `${sla}%` : "—", "SLA compliance"], [Wrench, `${busyTechs}/${techs.length}`, "Techs on jobs"], [Inbox, unassigned.length, "Awaiting assign"]].map(([I, v, l]) => {
              const Icon = I as typeof Star;
              return <div key={l as string} className="rounded-xl bg-lilac-50 p-3 text-center"><Icon className="mx-auto h-5 w-5 text-plum-600" /><div className="mt-1 text-xl font-bold">{v as string}</div><div className="text-xs text-muted">{l as string}</div></div>;
            })}
          </div>
        </section>
        <ActivityFeed title="Recent Activity" items={(hist ?? []).map((h) => { const a = h.actor as unknown as { full_name: string; role: string } | null; return { id: String(h.id), summary: `${codeOf.get(h.repair_id) ?? "Repair"} → ${STATUS[h.to_status]?.label ?? h.to_status}${a ? ` by ${a.full_name}` : ""}`, provenance: a?.role === "technician" ? "technician_observed" : a?.role === "customer" ? "customer_reported" : "system_event", created_at: h.created_at, repair_id: h.repair_id }; })} empty="Status changes appear here in real time." linkFor={(id) => `/admin/requests/${id}`} />
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-2">
            {[["/admin/requests?tab=unassigned", PlusCircle, "Assign Requests"], ["/admin/technicians", Users, "Manage Technicians"], ["/admin/inventory", Package, "Check Inventory"], ["/admin/analytics", BarChart3, "View Reports"]].map(([h, I, l]) => {
              const Icon = I as typeof Star;
              return <Link key={h as string} href={h as string} className="flex flex-col items-center gap-2 rounded-xl bg-lilac-100 px-2 py-4 text-center text-sm font-medium hover:bg-lilac-200"><Icon className="h-6 w-6 text-plum-600" />{l as string}</Link>;
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
