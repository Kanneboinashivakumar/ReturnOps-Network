import { requireRole } from "@/lib/supabase/server";
import { ProfileView } from "@/components/views/profile";

// Profile & Settings (REF-031)
export default async function ProfilePage() {
  const { sb, profile, user } = await requireRole("customer");
  const [{ count: apps }, { count: repairs }] = await Promise.all([
    sb.from("appliances").select("id", { count: "exact", head: true }),
    sb.from("repair_requests").select("id", { count: "exact", head: true }),
  ]);
  return <ProfileView profile={profile} user={user} home="/customer" workspace="Dashboard" roleLabel="Customer" stats={[["Appliances", apps ?? 0], ["Repairs", repairs ?? 0]]} />;
}
