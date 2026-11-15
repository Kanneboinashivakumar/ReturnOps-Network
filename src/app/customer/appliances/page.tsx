import Link from "next/link";
import { Plus, Bookmark, ShieldCheck, ShieldAlert, Wrench, IdCard } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatCard, ApplianceIcon, applianceType, EmptyState, fmtDate, APPLIANCE_TYPES, ACTIVE_STATUSES } from "@/components/ui";

// Saved Appliances (REF-052)
export default async function AppliancesPage(props: PageProps<"/customer/appliances">) {
  const { type } = (await props.searchParams) as { type?: string };
  const { sb } = await requireRole("customer");
  const [{ data: apps }, { data: repairs }] = await Promise.all([
    sb.from("appliances").select("*").order("created_at", { ascending: false }),
    sb.from("repair_requests").select("appliance_id, status"),
  ]);
  const list = apps ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const inWarranty = list.filter((a) => a.warranty_expiry && a.warranty_expiry >= today).length;
  const activeBy = new Map<string, number>();
  for (const r of repairs ?? []) if (ACTIVE_STATUSES.includes(r.status)) activeBy.set(r.appliance_id, (activeBy.get(r.appliance_id) ?? 0) + 1);
  const shown = type ? list.filter((a) => a.category === type) : list;
  const cats = [...new Set(list.map((a) => a.category))];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: "Saved Appliances" }]} title="Saved Appliances"
        subtitle="All your registered appliances, their warranty and repair status."
        action={<Link href="/customer/appliances/new" className="btn-primary"><Plus className="h-4 w-4" /> Add Appliance</Link>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Bookmark} value={list.length} label="Total Appliances" />
        <StatCard icon={ShieldCheck} value={inWarranty} label="Under Warranty" tone="green" />
        <StatCard icon={ShieldAlert} value={list.filter((a) => a.warranty_expiry && a.warranty_expiry < today).length} label="Warranty Expired" tone="amber" />
        <StatCard icon={Wrench} value={activeBy.size} label="With Active Repairs" tone="blue" />
      </div>
      {cats.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <Link href="/customer/appliances" className={`pill px-3 py-1.5 ${!type ? "bg-plum-600 text-white" : "bg-white border border-lilac-200"}`}>All</Link>
          {cats.map((c) => (
            <Link key={c} href={`?type=${c}`} className={`pill px-3 py-1.5 ${type === c ? "bg-plum-600 text-white" : "border border-lilac-200 bg-white"}`}>{APPLIANCE_TYPES.find((t) => t.value === c)?.label ?? c}</Link>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <div className="card"><EmptyState icon={Bookmark} title="No appliances yet" text="Add your first appliance to report repairs faster and start its Repair Passport." action={<Link href="/customer/appliances/new" className="btn-primary">Add Appliance</Link>} /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((a) => {
            const warranty = a.warranty_expiry ? (a.warranty_expiry >= today ? "active" : "expired") : "unknown";
            const active = activeBy.get(a.id) ?? 0;
            return (
              <div key={a.id} className="card p-5">
                <div className="flex gap-4">
                  <ApplianceIcon category={a.category} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold">{a.nickname || `${a.brand} ${applianceType(a.category).label}`}</h3>
                        <p className="text-sm text-muted">{[a.brand, a.model, a.capacity].filter(Boolean).join(" · ")}</p>
                      </div>
                      {active > 0 ? <span className="pill bg-blue-100 text-blue-800">Repair in progress</span> : <span className="pill bg-emerald-100 text-emerald-800">No open repairs</span>}
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                      <div><dt className="text-muted">Location</dt><dd>{a.location || "—"}</dd></div>
                      <div><dt className="text-muted">Purchased</dt><dd>{fmtDate(a.purchase_date)}</dd></div>
                      <div><dt className="text-muted">Warranty</dt>
                        <dd className={warranty === "active" ? "text-emerald-700" : warranty === "expired" ? "text-amber-700" : ""}>{warranty === "unknown" ? "Not provided" : `${warranty === "active" ? "Until" : "Expired"} ${fmtDate(a.warranty_expiry)}`}</dd></div>
                      <div><dt className="text-muted">Serial</dt><dd className="truncate">{a.serial_number || "—"}</dd></div>
                    </dl>
                  </div>
                </div>
                <div className="mt-4 flex gap-2 border-t border-lilac-200 pt-4">
                  <Link href={`/customer/report?appliance=${a.id}`} className="btn-primary flex-1 py-2"><Wrench className="h-4 w-4" /> Report Issue</Link>
                  <Link href={`/customer/passport/${a.id}`} className="btn-secondary flex-1 py-2"><IdCard className="h-4 w-4" /> Repair Passport</Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
