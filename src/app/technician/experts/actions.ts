"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession, requireRole, supabaseAdmin } from "@/lib/supabase/server";
import { notify } from "@/lib/ai/investigation";

type Result = { error?: string; ok?: string };

/** Technician opens a consultation with an expert on one of their jobs. */
export async function askExpert(_: Result | null, form: FormData): Promise<Result> {
  const s = await requireRole("technician");
  const v = z.object({ repair_id: z.string().uuid(), expert_id: z.string().uuid(), question: z.string().trim().min(10).max(2000) }).safeParse(Object.fromEntries(form));
  if (!v.success) return { error: "Pick a job, an expert and write at least 10 characters." };
  const { data: r } = await s.sb.from("repair_requests").select("id, code, status, assigned_technician_id").eq("id", v.data.repair_id).maybeSingle();
  if (!r || r.assigned_technician_id !== s.user.id) return { error: "Pick one of your jobs." };
  const db = supabaseAdmin();
  const { data: ex } = await db.from("profiles").select("id, full_name, role").eq("id", v.data.expert_id).maybeSingle();
  if (!ex || ex.role !== "expert") return { error: "Expert not found." };
  const { data: c } = await db.from("expert_consultations").insert({ repair_id: r.id, technician_id: s.user.id, expert_id: ex.id, question: v.data.question }).select("id").single();
  await db.from("expert_messages").insert({ consultation_id: c!.id, author_id: s.user.id, text: v.data.question });
  if (["under_investigation"].includes(r.status)) await db.from("repair_requests").update({ status: "awaiting_expert", updated_by: s.user.id }).eq("id", r.id).eq("status", r.status);
  await notify(ex.id, "assignment", `Consultation request on ${r.code}`, `${s.profile.full_name}: ${v.data.question.slice(0, 120)}`, `/expert?c=${c!.id}`);
  revalidatePath("/technician/experts");
  redirect(`/technician/experts?c=${c!.id}`);
}

/** Message from either party. Expert replies are recorded as attributed expert advice on the repair. */
export async function sendExpertMessage(consultationId: string, text: string): Promise<Result> {
  const s = await getSession();
  if (!s) return { error: "Please sign in again." };
  const t = text.trim();
  if (t.length < 2 || t.length > 2000) return { error: "Message must be 2–2000 characters." };
  const db = supabaseAdmin();
  const { data: c } = await db.from("expert_consultations").select("id, repair_id, technician_id, expert_id, status, repair:repair_requests(code)").eq("id", consultationId).maybeSingle();
  if (!c || (c.technician_id !== s.user.id && c.expert_id !== s.user.id)) return { error: "Consultation not found." };
  if (c.status === "closed") return { error: "This consultation is closed." };
  const code = (c.repair as unknown as { code: string } | null)?.code ?? "";
  await db.from("expert_messages").insert({ consultation_id: c.id, author_id: s.user.id, text: t });
  if (s.user.id === c.expert_id) {
    await db.from("expert_consultations").update({ status: "answered" }).eq("id", c.id);
    await db.from("repair_work_log").insert({ repair_id: c.repair_id, author_id: s.user.id, kind: "expert_advice", text: t, provenance: "expert_advice" });
    await notify(c.technician_id, "repair_update", `Expert replied on ${code}`, t.slice(0, 140), `/technician/experts?c=${c.id}`);
  } else if (c.expert_id) {
    await notify(c.expert_id, "assignment", `New message on ${code}`, t.slice(0, 140), `/expert?c=${c.id}`);
  }
  revalidatePath("/technician/experts");
  revalidatePath("/expert");
  return { ok: "Sent" };
}

export async function closeConsultation(consultationId: string): Promise<Result> {
  const s = await requireRole("technician");
  const { data } = await supabaseAdmin().from("expert_consultations").update({ status: "closed" }).eq("id", consultationId).eq("technician_id", s.user.id).select("id").maybeSingle();
  revalidatePath("/technician/experts");
  return data ? { ok: "Closed" } : { error: "Consultation not found." };
}
