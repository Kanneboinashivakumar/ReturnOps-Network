import { PageHeader } from "@/components/ui";
import { ApplianceWizard } from "./wizard";

export default function AddAppliancePage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: "Saved Appliances", href: "/customer/appliances" }, { label: "Add Appliance" }]}
        title="Add Appliance" subtitle="Register an appliance once to report repairs faster and keep its complete service history." />
      <ApplianceWizard />
    </div>
  );
}
