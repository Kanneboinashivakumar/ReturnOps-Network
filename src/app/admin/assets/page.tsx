import Link from "next/link";
import { Building2 } from "lucide-react";
import { institutionData } from "@/lib/admin-data";
import { PageHeader, EmptyState, ApplianceIcon, applianceType, StatusPill, fmtDate } from "@/components/ui";

// Appliance & Asset Management (REF-033): appliances serviced through this institution, with repair history.
export default async function AssetsPage() {
  const { repairs } = await institutionData();
  const byAppliance = new Map<string, { appliance: NonNullable<(typeof repairs)[number]["appliance"]>; owner: string; repairs: typeof repairs }>();
  for (const r of repairs) {
    if (!r.appliance) continue;
    const e = byAppliance.get(r.appliance.id) ?? { appliance: r.appliance, owner: r.customer?.full_name ?? "—", repairs: [] };
    e.repairs.push(r);
    byAppliance.set(r.appliance.id, e);
  }
  const assets = [...byAppliance.values()];
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader crumbs={[{ label: "Institution Workspace" }, { label: "Appliance & Asset Management" }]} title="Appliance & Asset Management" subtitle="Every appliance your service centre has handled, with its repair history." />
      <div className="card">
        {!assets.length ? <EmptyState icon={Building2} title="No assets yet" text="Appliances appear once a repair for them is routed to your institution." /> : (
          <ul className="divide-y divide-lilac-200">{assets.map(({ appliance: a, owner, repairs: rs }) => (
            <li key={a.id} className="flex flex-wrap items-center gap-4 p-4">
              <ApplianceIcon category={a.category} size="sm" />
              <div className="min-w-0 flex-1"><div className="font-semibold">{a.brand} {applianceType(a.category).label}</div><div className="text-xs text-muted">{a.model ?? "Model unknown"} · Owner: {owner}</div></div>
              <div className="text-sm text-muted">{rs.length} repair{rs.length > 1 ? "s" : ""} · last {fmtDate(rs[0].created_at)}</div>
              <Link href={`/admin/requests/${rs[0].id}`} className="flex items-center gap-2"><StatusPill status={rs[0].status} /></Link>
            </li>
          ))}</ul>
        )}
      </div>
    </div>
  );
}
