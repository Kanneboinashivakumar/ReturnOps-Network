import Link from "next/link";
import { redirect } from "next/navigation";
import { IdCard } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, EmptyState } from "@/components/ui";

// Repair Passport index: open the most recently added appliance's passport.
export default async function PassportIndex() {
  const { sb } = await requireRole("customer");
  const { data } = await sb.from("appliances").select("id").order("created_at", { ascending: false }).limit(1);
  if (data?.[0]) redirect(`/customer/passport/${data[0].id}`);
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: "Repair Passport" }]} title="Repair Passport" />
      <div className="card"><EmptyState icon={IdCard} title="No passports yet" text="Each appliance you add gets a Repair Passport — a verified, lifelong service history." action={<Link href="/customer/appliances/new" className="btn-primary">Add Appliance</Link>} /></div>
    </div>
  );
}
