import { requireRole } from "@/lib/supabase/server";
import { Shell } from "@/components/shell";

export default async function ExpertLayout({ children }: LayoutProps<"/expert">) {
  const { sb, profile, user } = await requireRole("expert");
  const { count } = await sb.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
  return <Shell role="expert" name={profile.full_name} email={profile.email ?? ""} unread={count ?? 0} userId={user.id}>{children}</Shell>;
}
