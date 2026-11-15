import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Wrench, IdCard, Plus, LayoutGrid } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { ApplianceIcon, applianceType, fmtDate } from "@/components/ui";

// Registration Success (REF-027)
export default async function AddedPage(props: PageProps<"/customer/appliances/[id]/added">) {
  const { id } = await props.params;
  const { sb } = await requireRole("customer");
  const { data: a } = await sb.from("appliances").select("*").eq("id", id).maybeSingle();
  if (!a) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <div className="card p-8 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
        <h1 className="mt-4 text-2xl font-bold">Appliance Added Successfully!</h1>
        <p className="mt-1 text-muted">Your appliance is saved and its Repair Passport has started.</p>
        <div className="mx-auto mt-6 flex max-w-md items-center gap-4 rounded-xl border border-lilac-200 p-4 text-left">
          <ApplianceIcon category={a.category} />
          <div>
            <div className="font-semibold">{a.nickname || `${a.brand} ${applianceType(a.category).label}`}</div>
            <div className="text-sm text-muted">{[a.brand, a.model].filter(Boolean).join(" · ")}</div>
            <div className="text-xs text-muted">Warranty until {fmtDate(a.warranty_expiry)}</div>
          </div>
        </div>
      </div>
      <h2 className="mt-8 mb-3 font-bold">What you can do next?</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { href: `/customer/report?appliance=${a.id}`, icon: Wrench, t: "Report a Repair", d: "Describe a problem by voice or text" },
          { href: `/customer/passport/${a.id}`, icon: IdCard, t: "View Repair Passport", d: "See this appliance's service history" },
          { href: "/customer/appliances/new", icon: Plus, t: "Add Another Appliance", d: "Register more appliances" },
          { href: "/customer/appliances", icon: LayoutGrid, t: "Go to My Appliances", d: "Manage saved appliances" },
        ].map((x) => (
          <Link key={x.t} href={x.href} className="card flex items-center gap-4 p-4 hover:border-lilac-300">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-lilac-100"><x.icon className="h-5 w-5 text-plum-600" /></span>
            <span><span className="block font-semibold">{x.t}</span><span className="text-sm text-muted">{x.d}</span></span>
          </Link>
        ))}
      </div>
    </div>
  );
}
