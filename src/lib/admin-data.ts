import "server-only";
import { requireRole } from "@/lib/supabase/server";

export type AdminRepair = {
  id: string; code: string; title: string; status: string; urgency: string; created_at: string; updated_at: string; completed_at: string | null;
  scheduled_at: string | null; assigned_technician_id: string | null; case_brief: { headline?: string } | null;
  appliance: { id: string; category: string; brand: string; model: string | null } | null;
  customer: { full_name: string } | null;
  technician: { full_name: string } | null;
};

/** All repairs + technicians of the admin's institution (RLS restricts rows to the institution). */
export async function institutionData() {
  const s = await requireRole("admin");
  const [{ data: repairs }, { data: techs }, { data: inst }] = await Promise.all([
    s.sb.from("repair_requests")
      .select("id, code, title, status, urgency, created_at, updated_at, completed_at, scheduled_at, assigned_technician_id, case_brief, appliance:appliances(id, category, brand, model), customer:profiles!repair_requests_customer_id_fkey(full_name), technician:profiles!repair_requests_assigned_technician_id_fkey(full_name)")
      .order("created_at", { ascending: false }),
    s.sb.from("profiles").select("id, full_name, email, phone, created_at").eq("role", "technician").eq("institution_id", s.profile.institution_id!),
    s.sb.from("institutions").select("name").eq("id", s.profile.institution_id!).maybeSingle(),
  ]);
  return { ...s, repairs: (repairs ?? []) as unknown as AdminRepair[], techs: techs ?? [], institution: inst?.name ?? "Institution" };
}

export const hoursSince = (iso: string) => (Date.now() - new Date(iso).getTime()) / 36e5;
// ponytail: fixed SLA targets; move to an institution settings table when admins need to edit them.
export const SLA_HOURS = { assign: 4, complete: 72 };

/** Extra institution metrics: AI pipeline usage, reviews, weekly trend. All derived from stored rows (RLS-scoped). */
export async function institutionMetrics(sb: Awaited<ReturnType<typeof institutionData>>["sb"], repairs: AdminRepair[]) {
  const ids = repairs.map((r) => r.id);
  const [{ data: runs }, { data: reviews }] = await Promise.all([
    ids.length ? sb.from("ai_model_runs").select("task, status, latency_ms, created_at").in("repair_id", ids) : Promise.resolve({ data: [] as { task: string; status: string; latency_ms: number | null; created_at: string }[] }),
    ids.length ? sb.from("repair_reviews").select("rating, repair_id").in("repair_id", ids) : Promise.resolve({ data: [] as { rating: number; repair_id: string }[] }),
  ]);
  const ai = (task: string) => {
    const rs = (runs ?? []).filter((r) => r.task === task);
    const ok = rs.filter((r) => r.status === "success");
    const ms = ok.map((r) => r.latency_ms ?? 0).sort((a, b) => a - b);
    return { calls: rs.length, success: rs.length ? Math.round((ok.length / rs.length) * 100) : null, medianMs: ms.length ? ms[Math.floor(ms.length / 2)] : null };
  };
  const ratings = (reviews ?? []).map((r) => r.rating);
  const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
  // last 6 ISO-ish weeks (Mon start)
  const weeks = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * (5 - i)); return d; });
  const trend = weeks.map((start, i) => {
    const end = weeks[i + 1]?.getTime() ?? Infinity;
    const inWeek = (iso: string | null) => !!iso && new Date(iso).getTime() >= start.getTime() && new Date(iso).getTime() < end;
    return { label: start.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), requests: repairs.filter((r) => inWeek(r.created_at)).length, resolved: repairs.filter((r) => inWeek(r.completed_at)).length };
  });
  const done = repairs.filter((r) => r.completed_at);
  const hrs = done.map((r) => (new Date(r.completed_at!).getTime() - new Date(r.created_at).getTime()) / 36e5);
  return { stt: ai("stt"), reasoning: ai("reasoning"), tts: ai("tts"), avgRating, ratingCount: ratings.length, trend, avgResolutionH: hrs.length ? hrs.reduce((a, b) => a + b, 0) / hrs.length : null };
}
