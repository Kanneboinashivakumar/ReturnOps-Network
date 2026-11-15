import { requireRole } from "@/lib/supabase/server";
import { Shell } from "@/components/shell";

export default async function CustomerLayout({ children }: LayoutProps<"/customer">) {
  const { sb, profile, user } = await requireRole("customer");
  const { count } = await sb.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
  return (
    <Shell role="customer" name={profile.full_name} email={profile.email ?? ""} unread={count ?? 0} userId={user.id}>
      {children}
    </Shell>
  );
}
