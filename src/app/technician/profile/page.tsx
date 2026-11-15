import { requireRole } from "@/lib/supabase/server";
import { ProfileView } from "@/components/views/profile";

// Profile & Settings (REF-008)
export default async function TechProfile() {
  const { sb, profile, user } = await requireRole("technician");
  const [{ data: inst }, { count: open }, { count: done }] = await Promise.all([
    profile.institution_id ? sb.from("institutions").select("name").eq("id", profile.institution_id).maybeSingle() : Promise.resolve({ data: null }),
    sb.from("repair_requests").select("id", { count: "exact", head: true }).eq("assigned_technician_id", user.id).neq("status", "completed_verified"),
    sb.from("repair_requests").select("id", { count: "exact", head: true }).eq("assigned_technician_id", user.id).eq("status", "completed_verified"),
  ]);
  return <ProfileView profile={profile} user={user} home="/technician" workspace="Technician Workspace" roleLabel="Technician" extra={inst?.name} stats={[["Open jobs", open ?? 0], ["Verified", done ?? 0]]} />;
}
