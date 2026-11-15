import Link from "next/link";
import { Package, AlertTriangle, XCircle, Bookmark } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatCard, ApplianceIcon, applianceType, EmptyState, fmtDate } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";
import { ReserveForm, SettleButtons } from "./client";

type Item = { id: string; sku: string; name: string; category: string; compatible_models: string | null; unit_price: number; stock_qty: number; reserved_qty: number; reorder_level: number; location: string };

// Parts & Inventory (REF-026): institution stock, reservations against my open jobs.
export default async function PartsPage(props: PageProps<"/technician/parts">) {
  const { cat = "all" } = (await props.searchParams) as { cat?: string };
  const { sb, user } = await requireRole("technician");
  const [{ data: items }, { data: jobs }, { data: mine }] = await Promise.all([
    sb.from("inventory_items").select("*").order("category").order("name"),
    sb.from("repair_requests").select("id, code, title").eq("assigned_technician_id", user.id).in("status", ["assigned", "under_investigation", "awaiting_expert", "awaiting_parts", "repair_in_progress", "awaiting_quality_check"]),
    sb.from("repair_parts").select("id, qty, status, created_at, item:inventory_items(name, sku, category), repair:repair_requests(code)").eq("technician_id", user.id).order("created_at", { ascending: false }).limit(20),
  ]);
  const all = (items ?? []) as Item[];
  const avail = (i: Item) => i.stock_qty - i.reserved_qty;
  const cats = [...new Set(all.map((i) => i.category))];
  const shown = cat === "all" ? all : all.filter((i) => i.category === cat);
  const jobOpts = (jobs ?? []).map((j) => ({ id: j.id, label: `${j.code} — ${j.title}` }));

  return (
    <div className="mx-auto max-w-7xl">
      <RealtimeRefresh table="inventory_items" />
      <PageHeader crumbs={[{ label: "Technician Workspace" }, { label: "Parts & Inventory" }]} title="Parts & Inventory" subtitle="Check stock at your service centre and reserve parts for your open jobs." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Package} value={all.length} label="Total SKUs" />
        <StatCard icon={AlertTriangle} value={all.filter((i) => avail(i) > 0 && avail(i) <= i.reorder_level).length} label="Low stock" tone="amber" />
        <StatCard icon={XCircle} value={all.filter((i) => avail(i) <= 0).length} label="Out of stock" tone="amber" />
        <StatCard icon={Bookmark} value={all.reduce((n, i) => n + i.reserved_qty, 0)} label="Units reserved" tone="blue" />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {["all", ...cats].map((c) => (
          <Link key={c} href={`?cat=${c}`} className={`pill px-3 py-1.5 ${cat === c ? "bg-plum-600 text-white" : "border border-lilac-200 bg-white"}`}>{c === "all" ? "All parts" : applianceType(c).label}</Link>
        ))}
      </div>
      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="card min-w-0 overflow-x-auto">
          {!shown.length ? <EmptyState icon={Package} title="No parts" text="Inventory for your service centre will appear here." /> : (
            <table className="w-full min-w-[820px] text-sm">
              <thead className="border-b border-lilac-200 text-left text-muted"><tr><th className="p-3">Part</th><th className="p-3">Fits</th><th className="p-3">Price</th><th className="p-3">Available</th><th className="p-3">Status</th><th className="p-3">Reserve for job</th></tr></thead>
              <tbody className="divide-y divide-lilac-200">{shown.map((i) => {
                const a = avail(i);
                const st = a <= 0 ? ["Out of stock", "bg-red-100 text-red-700"] : a <= i.reorder_level ? ["Low stock", "bg-amber-100 text-amber-800"] : ["In stock", "bg-emerald-100 text-emerald-800"];
                return (
                  <tr key={i.id} className="hover:bg-lilac-50">
                    <td className="p-3"><div className="flex items-center gap-3"><ApplianceIcon category={i.category} size="sm" /><span><span className="block font-semibold">{i.name}</span><span className="text-xs text-muted">{i.sku} · {i.location}</span></span></div></td>
                    <td className="max-w-48 p-3 text-xs text-muted">{i.compatible_models ?? applianceType(i.category).label}</td>
                    <td className="p-3">₹{Number(i.unit_price).toLocaleString("en-IN")}</td>
                    <td className="p-3"><b>{Math.max(0, a)}</b><span className="text-xs text-muted"> / {i.stock_qty}{i.reserved_qty ? ` (${i.reserved_qty} reserved)` : ""}</span></td>
                    <td className="p-3"><span className={`pill ${st[1]}`}>{st[0]}</span></td>
                    <td className="p-3">{a > 0 ? <ReserveForm itemId={i.id} jobs={jobOpts} max={a} /> : <span className="text-xs text-muted">Unavailable</span>}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          )}
        </div>
        <aside className="card h-fit p-5">
          <h2 className="mb-3 font-bold">My reservations</h2>
          {!mine?.length ? <p className="text-sm text-muted">No parts reserved yet. Reserve a part against one of your open jobs.</p> : (
            <ul className="space-y-3">{mine.map((m) => {
              const it = m.item as unknown as { name: string; sku: string; category: string };
              const rp = m.repair as unknown as { code: string };
              return (
                <li key={m.id} className="rounded-xl border border-lilac-200 p-3 text-sm">
                  <div className="flex items-center gap-2"><ApplianceIcon category={it.category} size="sm" /><span className="flex-1"><span className="block font-semibold">{it.name} ×{m.qty}</span><span className="text-xs text-muted">{rp.code} · {fmtDate(m.created_at, true)}</span></span>
                    <span className={`pill ${m.status === "reserved" ? "bg-blue-100 text-blue-800" : m.status === "used" ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>{m.status}</span></div>
                  {m.status === "reserved" && <SettleButtons id={m.id} />}
                </li>
              );
            })}</ul>
          )}
        </aside>
      </div>
    </div>
  );
}
