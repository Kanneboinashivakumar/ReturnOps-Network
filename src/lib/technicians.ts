import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";

export type TechCard = {
  id: string; full_name: string; avatar_url: string | null; specialty: string | null; years_experience: number | null;
  service_area: string | null; phone: string | null; completed: number; open: number; rating: number | null; reviews: number;
};

/** Technicians of an institution with stats aggregated from real repairs/reviews (aggregates only, no customer data). */
export async function technicianDirectory(institutionId: string): Promise<TechCard[]> {
  const db = supabaseAdmin();
  const [{ data: techs }, { data: reps }] = await Promise.all([
    db.from("profiles").select("id, full_name, avatar_url, specialty, years_experience, service_area, phone").eq("role", "technician").eq("institution_id", institutionId),
    db.from("repair_requests").select("assigned_technician_id, status, review:repair_reviews(rating)").eq("institution_id", institutionId).not("assigned_technician_id", "is", null),
  ]);
  return (techs ?? []).map((t) => {
    const mine = (reps ?? []).filter((r) => r.assigned_technician_id === t.id);
    const ratings = mine.flatMap((r) => { const v = r.review as unknown as { rating: number }[] | { rating: number } | null; return Array.isArray(v) ? v.map((x) => x.rating) : v ? [v.rating] : []; });
    return {
      ...t,
      completed: mine.filter((r) => r.status === "completed_verified").length,
      open: mine.filter((r) => !["completed_verified", "closed_unverified", "cancelled"].includes(r.status)).length,
      rating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
      reviews: ratings.length,
    };
  }).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.completed - a.completed);
}

