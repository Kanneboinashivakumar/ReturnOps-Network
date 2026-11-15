import Link from "next/link";
import { Search } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatusPill, ApplianceIcon, applianceType, EmptyState } from "@/components/ui";

// Top-bar search across the customer's own repairs and appliances (RLS-scoped).
export default async function SearchPage(props: PageProps<"/customer/search">) {
  const { q = "" } = (await props.searchParams) as { q?: string };
  const term = q.trim().slice(0, 60).replace(/[%,()]/g, " ");
  const { sb } = await requireRole("customer");
  const [{ data: repairs }, { data: apps }] = term
    ? await Promise.all([
        sb.from("repair_requests").select("id, code, title, status").or(`title.ilike.%${term}%,code.ilike.%${term}%,description.ilike.%${term}%`).limit(20),
        sb.from("appliances").select("id, category, brand, model, nickname").or(`brand.ilike.%${term}%,model.ilike.%${term}%,nickname.ilike.%${term}%,category.ilike.%${term}%`).limit(20),
      ])
    : [{ data: [] }, { data: [] }];
  const none = !repairs?.length && !apps?.length;
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: "Search" }]} title={term ? `Results for “${term}”` : "Search"} />
      {none ? <div className="card"><EmptyState icon={Search} title="No matches" text="Try a repair ID (e.g. RP-10001), an appliance brand or a symptom." /></div> : (
        <div className="space-y-6">
          {!!repairs?.length && <section className="card p-4"><h2 className="mb-2 font-bold">Repairs</h2><ul className="divide-y divide-lilac-200">{repairs.map((r) => (
            <li key={r.id}><Link href={`/customer/repairs/${r.id}`} className="flex items-center justify-between gap-3 py-3"><span><span className="font-medium">{r.title}</span> <span className="text-xs text-muted">{r.code}</span></span><StatusPill status={r.status} /></Link></li>))}</ul></section>}
          {!!apps?.length && <section className="card p-4"><h2 className="mb-2 font-bold">Appliances</h2><ul className="divide-y divide-lilac-200">{apps.map((a) => (
            <li key={a.id}><Link href={`/customer/passport/${a.id}`} className="flex items-center gap-3 py-3"><ApplianceIcon category={a.category} size="sm" /><span>{a.nickname || applianceType(a.category).label} <span className="text-sm text-muted">{a.brand} {a.model}</span></span></Link></li>))}</ul></section>}
        </div>
      )}
    </div>
  );
}
