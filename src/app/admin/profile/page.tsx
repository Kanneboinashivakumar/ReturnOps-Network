import { requireRole } from "@/lib/supabase/server";
import { ProfileView } from "@/components/views/profile";

// Profile & Settings (REF-037)
export default async function AdminProfile() {
  const { sb, profile, user } = await requireRole("admin");
  const [{ data: inst }, { count: reqs }, { count: techs }] = await Promise.all([
    sb.from("institutions").select("name").eq("id", profile.institution_id!).maybeSingle(),
    sb.from("repair_requests").select("id", { count: "exact", head: true }),
    sb.from("profiles").select("id", { count: "exact", head: true }).eq("role", "technician").eq("institution_id", profile.institution_id!),
  ]);
  return <ProfileView profile={profile} user={user} home="/admin" workspace="Institution Workspace" roleLabel="Institution Admin" extra={inst?.name} stats={[["Requests", reqs ?? 0], ["Technicians", techs ?? 0]]} />;
}
