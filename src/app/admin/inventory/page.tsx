import Link from "next/link";
import { Package, AlertTriangle, XCircle, Bookmark, IndianRupee } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatCard, ApplianceIcon, applianceType, fmtDate } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";

// Parts & Inventory Management (REF-038): institution stock, reservations and reorder needs (real rows).
export default async function AdminInventory(props: PageProps<"/admin/inventory">) {
  const { cat } = (await props.searchParams) as { cat?: string };
  const { sb, profile } = await requireRole("admin");
  const [{ data: items }, { data: res }] = await Promise.all([
    sb.from("inventory_items").select("*").eq("institution_id", profile.institution_id!).order("category"),
    sb.from("repair_parts").select("id, qty, status, created_at, item:inventory_items(name, sku), repair:repair_requests(code), tech:profiles(full_name)").order("created_at", { ascending: false }).limit(10),
  ]);
  const all = items ?? [];
  const avail = (i: (typeof all)[number]) => i.stock_qty - i.reserved_qty;
  const low = all.filter((i) => avail(i) > 0 && avail(i) <= i.reorder_level);
  const out = all.filter((i) => avail(i) <= 0);
  const value = all.reduce((s, i) => s + Number(i.unit_price) * i.stock_qty, 0);
  const cats = [...new Set(all.map((i) => i.category))];
  const shown = cat ? all.filter((i) => i.category === cat) : all;
  return (
    <div className="mx-auto max-w-[1500px]">
      <RealtimeRefresh table="inventory_items" />
      <PageHeader crumbs={[{ label: "Institution Workspace" }, { label: "Parts & Inventory" }]} title="Parts & Inventory Management" subtitle="Stock across your stores and vans, live reservations from technicians, and reorder needs." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Package} value={all.length} label="Total SKUs" />
        <StatCard icon={IndianRupee} value={`₹${Math.round(value).toLocaleString("en-IN")}`} label="Stock value" tone="green" />
        <StatCard icon={AlertTriangle} value={low.length} label="Low stock" tone="amber" />
        <StatCard icon={XCircle} value={out.length} label="Out of stock" tone="amber" />
        <StatCard icon={Bookmark} value={all.reduce((s, i) => s + i.reserved_qty, 0)} label="Units reserved" tone="blue" />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="?" className={`pill px-3 py-1.5 ${!cat ? "bg-plum-600 text-white" : "border border-lilac-200 bg-white"}`}>All parts</Link>
        {cats.map((c) => <Link key={c} href={`?cat=${c}`} className={`pill px-3 py-1.5 ${cat === c ? "bg-plum-600 text-white" : "border border-lilac-200 bg-white"}`}>{applianceType(c).label}</Link>)}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="card min-w-0 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-lilac-100 text-left text-xs text-plum-800"><tr><th className="p-3">Part</th><th className="p-3">Fits</th><th className="p-3">Location</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Status</th></tr></thead>
            <tbody className="divide-y divide-lilac-200">{shown.map((i) => {
              const a = avail(i);
              return (
                <tr key={i.id} className="hover:bg-lilac-50">
                  <td className="p-3"><div className="flex items-center gap-3"><ApplianceIcon category={i.category} size="sm" /><span><span className="block font-semibold">{i.name}</span><span className="text-xs text-muted">{i.sku}</span></span></div></td>
                  <td className="max-w-40 p-3 text-xs text-muted">{i.compatible_models}</td>
                  <td className="p-3 text-xs">{i.location}</td>
                  <td className="p-3">₹{Number(i.unit_price).toLocaleString("en-IN")}</td>
                  <td className="p-3"><b>{a}</b><span className="text-xs text-muted"> / {i.stock_qty}{i.reserved_qty ? ` (${i.reserved_qty} reserved)` : ""}</span></td>
                  <td className="p-3">{a <= 0 ? <span className="pill bg-red-100 text-red-700">Out · reorder</span> : a <= i.reorder_level ? <span className="pill bg-amber-100 text-amber-800">Low</span> : <span className="pill bg-emerald-100 text-emerald-700">In stock</span>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-bold">Reorder list</h2>
            {![...out, ...low].length ? <p className="text-sm text-muted">All parts above reorder level.</p> : (
              <ul className="space-y-2 text-sm">{[...out, ...low].map((i) => <li key={i.id} className={`flex justify-between rounded-lg p-2 ${avail(i) <= 0 ? "bg-red-50" : "bg-amber-50"}`}><span>{i.name} <span className="text-xs text-muted">{i.sku}</span></span><b>{Math.max(0, avail(i))} left</b></li>)}</ul>
            )}
          </section>
          <section className="card p-5">
            <h2 className="mb-3 font-bold">Recent technician reservations</h2>
            {!res?.length ? <p className="text-sm text-muted">No reservations yet. Technicians reserve parts from their Parts & Inventory screen.</p> : (
              <ul className="space-y-2 text-sm">{res.map((r) => {
                const it = r.item as unknown as { name: string; sku: string }; const rp = r.repair as unknown as { code: string } | null; const t = r.tech as unknown as { full_name: string } | null;
                return <li key={r.id} className="rounded-lg bg-lilac-50 p-2"><div className="flex justify-between"><span className="font-medium">{it?.name} × {r.qty}</span><span className="pill bg-white capitalize text-plum-700">{r.status}</span></div><div className="text-xs text-muted">{rp?.code} · {t?.full_name} · {fmtDate(r.created_at, true)}</div></li>;
              })}</ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
