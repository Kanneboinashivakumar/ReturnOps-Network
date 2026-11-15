"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireRole, supabaseAdmin } from "@/lib/supabase/server";
import { notify } from "@/lib/ai/investigation";
import { QUALITY_CHECKS } from "@/lib/repair";

type Result = { error?: string; ok?: string };

// Allowed technician transitions (server-enforced).
const NEXT: Record<string, string[]> = {
  assigned: ["under_investigation"],
  under_investigation: ["repair_in_progress", "awaiting_expert", "awaiting_parts"],
  awaiting_expert: ["under_investigation", "repair_in_progress"],
  awaiting_parts: ["repair_in_progress"],
  repair_in_progress: ["awaiting_quality_check"],
  awaiting_quality_check: ["repair_in_progress"], // completion handled by completeRepair()
};

const LABEL: Record<string, string> = {
  under_investigation: "Technician started diagnosis",
  repair_in_progress: "Repair in progress",
  awaiting_expert: "Expert assistance requested",
  awaiting_parts: "Waiting for parts",
  awaiting_quality_check: "Repair done — quality check started",
};

async function myJob(id: string) {
  const s = await requireRole("technician");
  const { data: r } = await s.sb.from("repair_requests").select("id, code, status, customer_id, appliance_id, assigned_technician_id, institution_id").eq("id", id).maybeSingle();
  return { s, r };
}

/** Atomic claim: succeeds only if still unassigned + ready (prevents two technicians taking one job). */
export async function acceptJob(id: string): Promise<Result> {
  const { s, r } = await myJob(id);
  if (!r) return { error: "Job not found." };
  const db = supabaseAdmin();
  const { data, error } = await db.from("repair_requests")
    .update({ assigned_technician_id: s.user.id, status: "assigned", updated_by: s.user.id })
    .eq("id", id).is("assigned_technician_id", null).eq("status", "ready_for_technician").eq("institution_id", s.profile.institution_id!)
    .select("id").maybeSingle();
  if (error || !data) return { error: "This job was already taken or is no longer available." };
  await db.from("passport_events").insert({ appliance_id: r.appliance_id, repair_id: id, event_type: "assigned", summary: `Technician ${s.profile.full_name} assigned to ${r.code}`, provenance: "system_event", actor_id: s.user.id });
  await db.from("audit_logs").insert({ actor_id: s.user.id, action: "repair.accept", entity_type: "repair_request", entity_id: id });
  await notify(r.customer_id, "assignment", `Technician assigned to ${r.code}`, `${s.profile.full_name} will handle your repair.`, `/customer/repairs/${id}`);
  revalidatePath("/technician", "layout");
  return { ok: "Job accepted" };
}

export async function moveStatus(id: string, to: string): Promise<Result> {
  const { s, r } = await myJob(id);
  if (!r || r.assigned_technician_id !== s.user.id) return { error: "This job is not assigned to you." };
  if (!NEXT[r.status]?.includes(to)) return { error: `Cannot move from ${r.status} to ${to}.` };
  if (to === "repair_in_progress") {
    const { count } = await s.sb.from("repair_work_log").select("id", { count: "exact", head: true }).eq("repair_id", id).eq("kind", "root_cause");
    if (!count) return { error: "Record the confirmed root cause before starting the repair." };
  }
  const db = supabaseAdmin();
  // Optimistic concurrency: only update if status is unchanged since we read it.
  const { data } = await db.from("repair_requests").update({ status: to, updated_by: s.user.id }).eq("id", id).eq("status", r.status).select("id").maybeSingle();
  if (!data) return { error: "The job changed in the meantime. Refresh and try again." };
  if (to === "awaiting_quality_check") {
    await db.from("quality_checks").upsert(QUALITY_CHECKS.map((c) => ({ repair_id: id, check_name: c })), { onConflict: "repair_id,check_name", ignoreDuplicates: true });
  }
  await notify(r.customer_id, "repair_update", `${r.code}: ${LABEL[to] ?? to}`, "Open your repair to see the latest progress.", `/customer/repairs/${id}`);
  revalidatePath("/technician", "layout");
  return { ok: LABEL[to] };
}

const LogSchema = z.object({
  kind: z.enum(["observation", "root_cause", "action", "part", "test", "expert_advice", "note"]),
  text: z.string().trim().min(3).max(2000),
  audioPath: z.string().max(300).nullish(),
});

export async function addLog(id: string, input: z.input<typeof LogSchema>): Promise<Result> {
  const { s, r } = await myJob(id);
  if (!r || r.assigned_technician_id !== s.user.id) return { error: "This job is not assigned to you." };
  const v = LogSchema.safeParse(input);
  if (!v.success) return { error: "Please enter at least 3 characters." };
  if (v.data.audioPath && !v.data.audioPath.startsWith(`${s.user.id}/`)) return { error: "Invalid audio." };
  const prov = v.data.kind === "expert_advice" ? "expert_advice" : v.data.kind === "root_cause" || v.data.kind === "action" || v.data.kind === "part" ? "technician_confirmed" : "technician_observed";
  await supabaseAdmin().from("repair_work_log").insert({ repair_id: id, author_id: s.user.id, kind: v.data.kind, text: v.data.text, audio_path: v.data.audioPath ?? null, provenance: prov });
  revalidatePath(`/technician/jobs/${id}`);
  return { ok: "Saved" };
}

export async function setCheck(id: string, name: string, passed: boolean): Promise<Result> {
  const { s, r } = await myJob(id);
  if (!r || r.assigned_technician_id !== s.user.id) return { error: "This job is not assigned to you." };
  if (r.status !== "awaiting_quality_check") return { error: "Quality checks open after the repair is marked done." };
  await supabaseAdmin().from("quality_checks").update({ passed, confirmed_by: s.user.id, confirmed_at: new Date().toISOString() }).eq("repair_id", id).eq("check_name", name);
  revalidatePath(`/technician/jobs/${id}`);
  return { ok: "Saved" };
}

/** Completion requires: root cause + at least one action + every quality check passed by a human. */
export async function completeRepair(id: string): Promise<Result> {
  const { s, r } = await myJob(id);
  if (!r || r.assigned_technician_id !== s.user.id) return { error: "This job is not assigned to you." };
  if (r.status !== "awaiting_quality_check") return { error: "Finish the repair and quality check first." };
  const db = supabaseAdmin();
  const [{ data: log }, { data: checks }] = await Promise.all([
    db.from("repair_work_log").select("kind, text").eq("repair_id", id).order("created_at"),
    db.from("quality_checks").select("check_name, passed").eq("repair_id", id),
  ]);
  const clean = (t: string) => t.trim().replace(/[.\s]+$/, "");
  const root = (log ?? []).filter((l) => l.kind === "root_cause").map((l) => clean(l.text));
  const actions = (log ?? []).filter((l) => l.kind === "action").map((l) => clean(l.text));
  const parts = (log ?? []).filter((l) => l.kind === "part").map((l) => clean(l.text));
  if (!root.length || !actions.length) return { error: "Record the root cause and at least one repair action." };
  if (!checks?.length || checks.some((c) => c.passed !== true)) return { error: "All quality checks must be confirmed as passed." };

  const { data } = await db.from("repair_requests").update({ status: "completed_verified", completed_at: new Date().toISOString(), updated_by: s.user.id }).eq("id", id).eq("status", "awaiting_quality_check").select("id").maybeSingle();
  if (!data) return { error: "The job changed in the meantime. Refresh and try again." };
  await db.from("passport_events").insert([
    { appliance_id: r.appliance_id, repair_id: id, event_type: "repaired", provenance: "technician_confirmed", actor_id: s.user.id,
      summary: `Verified repair ${r.code} by ${s.profile.full_name}. Root cause: ${root.join("; ")}. Work: ${actions.join("; ")}${parts.length ? `. Parts: ${parts.join(", ")}` : ""}` },
    { appliance_id: r.appliance_id, repair_id: id, event_type: "verified", provenance: "technician_confirmed", actor_id: s.user.id, summary: `${checks.length}/${checks.length} quality checks passed` },
  ]);
  await db.from("audit_logs").insert({ actor_id: s.user.id, action: "repair.complete", entity_type: "repair_request", entity_id: id });
  await notify(r.customer_id, "repair_update", `${r.code} completed and verified`, "Your Repair Passport has been updated. Please rate the repair.", `/customer/repairs/${id}`);
  revalidatePath("/technician", "layout");
  return { ok: "Repair completed and verified" };
}
