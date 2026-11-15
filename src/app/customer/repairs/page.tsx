import Link from "next/link";
import { Plus, Inbox, ChevronRight } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatusPill, ApplianceIcon, applianceType, EmptyState, fmtDate, ACTIVE_STATUSES } from "@/components/ui";

const FILTERS = { all: "All", active: "Active", completed: "Completed", cancelled: "Cancelled" } as const;

export default async function RepairsPage(props: PageProps<"/customer/repairs">) {
  const { filter = "all" } = (await props.searchParams) as { filter?: keyof typeof FILTERS };
  const { sb } = await requireRole("customer");
  const { data } = await sb.from("repair_requests").select("id, code, title, status, created_at, updated_at, scheduled_at, appliance:appliances(category, brand, model, nickname)").order("created_at", { ascending: false });
  const all = data ?? [];
  const list = all.filter((r) =>
    filter === "active" ? ACTIVE_STATUSES.includes(r.status) : filter === "completed" ? ["completed_verified", "closed_unverified"].includes(r.status) : filter === "cancelled" ? r.status === "cancelled" : true);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: "My Repairs" }]} title="My Repairs" subtitle="Every repair you've reported, with live status."
        action={<Link href="/customer/report" className="btn-primary"><Plus className="h-4 w-4" /> Report a Repair</Link>} />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {Object.entries(FILTERS).map(([k, l]) => (
          <Link key={k} href={`?filter=${k}`} role="tab" aria-selected={filter === k} className={`pill px-3 py-1.5 ${filter === k ? "bg-plum-600 text-white" : "border border-lilac-200 bg-white"}`}>{l}</Link>
        ))}
      </div>
      <div className="card">
        {list.length === 0 ? <EmptyState icon={Inbox} title="No repairs here" text="Repairs you report will appear here with their live status." action={<Link href="/customer/report" className="btn-primary">Report a Repair</Link>} /> : (
          <ul className="divide-y divide-lilac-200">
            {list.map((r) => {
              const a = r.appliance as unknown as { category: string; brand: string; model: string | null; nickname: string | null };
              return (
                <li key={r.id}>
                  <Link href={`/customer/repairs/${r.id}`} className="flex items-center gap-4 p-4 hover:bg-lilac-50">
                    <ApplianceIcon category={a.category} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{r.title}</span><span className="text-xs text-muted">{r.code}</span></div>
                      <div className="text-sm text-muted">{a.nickname || `${a.brand} ${applianceType(a.category).label}`} · Reported {fmtDate(r.created_at)}{r.scheduled_at ? ` · Visit ${fmtDate(r.scheduled_at, true)}` : ""}</div>
                    </div>
                    <StatusPill status={r.status} />
                    <ChevronRight className="h-5 w-5 text-muted" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
