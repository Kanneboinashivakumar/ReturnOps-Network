import { getSession } from "@/lib/supabase/server";

// CSV export of the admin's institution repairs (RLS-scoped read).
export async function GET() {
  const s = await getSession();
  if (!s || s.profile.role !== "admin") return new Response("Forbidden", { status: 403 });
  const { data } = await s.sb.from("repair_requests")
    .select("code, title, status, urgency, created_at, scheduled_at, completed_at, appliance:appliances(category, brand, model), technician:profiles!repair_requests_assigned_technician_id_fkey(full_name)")
    .order("created_at", { ascending: false });
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = (data ?? []).map((r) => {
    const a = r.appliance as unknown as { category: string; brand: string; model: string | null } | null;
    const t = r.technician as unknown as { full_name: string } | null;
    return [r.code, r.title, r.status, r.urgency, a?.category, a?.brand, a?.model, t?.full_name, r.created_at, r.scheduled_at, r.completed_at].map(esc).join(",");
  });
  const csv = ["code,title,status,urgency,appliance,brand,model,technician,created_at,scheduled_at,completed_at", ...rows].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="repairops-report-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
