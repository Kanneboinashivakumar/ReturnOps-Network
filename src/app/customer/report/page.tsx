import Link from "next/link";
import { Plus, Bookmark } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, EmptyState } from "@/components/ui";
import { ReportForm } from "./report-form";

// Report a Repair (REF-051)
export default async function ReportPage(props: PageProps<"/customer/report">) {
  const { appliance } = (await props.searchParams) as { appliance?: string };
  const { sb, profile } = await requireRole("customer");
  const { data: apps } = await sb.from("appliances").select("id, category, brand, model, nickname").order("created_at", { ascending: false });
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: "Report a Repair" }]} title="Report a Repair"
        subtitle="Tell us what's wrong — speak in your language or type. Our AI assistant will ask a few questions to prepare your technician." />
      {!apps?.length ? (
        <div className="card"><EmptyState icon={Bookmark} title="Add an appliance first" text="Repairs are linked to an appliance so its Repair Passport stays complete."
          action={<Link href="/customer/appliances/new" className="btn-primary"><Plus className="h-4 w-4" /> Add Appliance</Link>} /></div>
      ) : (
        <ReportForm appliances={apps} defaultAppliance={appliance} defaultLanguage={profile.preferred_language} />
      )}
    </div>
  );
}
