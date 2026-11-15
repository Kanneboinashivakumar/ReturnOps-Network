import Link from "next/link";
import { Briefcase, ChevronRight } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatusPill, ApplianceIcon, applianceType, EmptyState, fmtDate } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";

const TABS = { active: "Active", queue: "Open queue", completed: "Completed", all: "All" } as const;

// My Jobs (REF-032)
export default async function JobsPage(props: PageProps<"/technician/jobs">) {
  const { tab = "active" } = (await props.searchParams) as { tab?: keyof typeof TABS };
  const { sb, user } = await requireRole("technician");
  const { data } = await sb.from("repair_requests").select("id, code, title, status, urgency, created_at, scheduled_at, assigned_technician_id, appliance:appliances(category, brand, model)").order("created_at", { ascending: false });
  const jobs = (data ?? []).filter((j) => {
    const mine = j.assigned_technician_id === user.id;
    if (tab === "queue") return !j.assigned_technician_id;
    if (tab === "completed") return mine && j.status === "completed_verified";
    if (tab === "active") return mine && !["completed_verified", "closed_unverified", "cancelled"].includes(j.status);
    return true;
  });
  return (
    <div className="mx-auto max-w-6xl">
      <RealtimeRefresh table="repair_requests" />
      <PageHeader crumbs={[{ label: "Technician Workspace" }, { label: "My Jobs" }]} title="My Jobs" subtitle="Cases assigned to you and open cases you can accept." />
      <div className="mb-4 flex flex-wrap gap-2">{Object.entries(TABS).map(([k, l]) => <Link key={k} href={`?tab=${k}`} className={`pill px-3 py-1.5 ${tab === k ? "bg-plum-600 text-white" : "border border-lilac-200 bg-white"}`}>{l}</Link>)}</div>
      <div className="card">
        {!jobs.length ? <EmptyState icon={Briefcase} title="Nothing here" text="Jobs will appear here as customers complete their AI intake." /> : (
          <ul className="divide-y divide-lilac-200">{jobs.map((j) => {
            const a = j.appliance as unknown as { category: string; brand: string; model: string | null };
            return (
              <li key={j.id}><Link href={`/technician/jobs/${j.id}`} className="flex items-center gap-4 p-4 hover:bg-lilac-50">
                <ApplianceIcon category={a.category} size="sm" />
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2 font-semibold">{j.title}<span className="text-xs font-normal text-muted">{j.code}</span>{j.urgency === "high" && <span className="pill bg-red-100 text-red-700">High</span>}</div>
                  <div className="text-sm text-muted">{a.brand} {a.model ?? ""} {applianceType(a.category).label} · {fmtDate(j.created_at, true)}{j.scheduled_at ? ` · Visit ${fmtDate(j.scheduled_at, true)}` : ""}</div></div>
                <StatusPill status={j.status} /><ChevronRight className="h-5 w-5 text-muted" />
              </Link></li>
            );
          })}</ul>
        )}
      </div>
    </div>
  );
}
