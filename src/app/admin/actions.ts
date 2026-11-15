"use server";
import { revalidatePath } from "next/cache";
import { requireRole, supabaseAdmin } from "@/lib/supabase/server";
import { notify } from "@/lib/ai/investigation";

const OPEN = ["intake_processing", "awaiting_customer_information", "ready_for_technician", "assigned", "under_investigation", "awaiting_expert", "awaiting_parts", "repair_in_progress"];

/** Assign or reassign a technician. Both the repair and the technician must belong to the admin's institution. */
export async function assignTechnician(repairId: string, technicianId: string): Promise<{ error?: string; ok?: string }> {
  const { sb, user, profile } = await requireRole("admin");
  const { data: r } = await sb.from("repair_requests").select("id, code, status, customer_id, appliance_id, assigned_technician_id, institution_id").eq("id", repairId).maybeSingle();
  if (!r || r.institution_id !== profile.institution_id) return { error: "Repair not found in your institution." };
  if (!OPEN.includes(r.status)) return { error: "Closed repairs cannot be reassigned." };
  if (r.status === "intake_processing" || r.status === "awaiting_customer_information") return { error: "Wait until the AI intake is complete (case brief ready)." };
  const { data: tech } = await sb.from("profiles").select("id, full_name, role, institution_id").eq("id", technicianId).maybeSingle();
  if (!tech || tech.role !== "technician" || tech.institution_id !== profile.institution_id) return { error: "Technician not found in your institution." };
  if (r.assigned_technician_id === tech.id) return { ok: "Already assigned" };

  const db = supabaseAdmin();
  const update: Record<string, unknown> = { assigned_technician_id: tech.id, updated_by: user.id };
  if (r.status === "ready_for_technician") update.status = "assigned";
  const { data } = await db.from("repair_requests").update(update).eq("id", repairId).eq("status", r.status).select("id").maybeSingle();
  if (!data) return { error: "The repair changed in the meantime. Refresh and try again." };
  const verb = r.assigned_technician_id ? "reassigned" : "assigned";
  await db.from("passport_events").insert({ appliance_id: r.appliance_id, repair_id: r.id, event_type: "assigned", summary: `${tech.full_name} ${verb} to ${r.code} by service centre`, provenance: "system_event", actor_id: user.id });
  await db.from("audit_logs").insert({ actor_id: user.id, action: `repair.${verb}`, entity_type: "repair_request", entity_id: r.id, metadata: { technician_id: tech.id, previous: r.assigned_technician_id } });
  await notify(tech.id, "assignment", `New job ${r.code}`, `You were ${verb} by ${profile.full_name}.`, `/technician/jobs/${r.id}`);
  if (r.assigned_technician_id) await notify(r.assigned_technician_id, "assignment", `${r.code} reassigned`, "This job was moved to another technician.", "/technician/jobs");
  await notify(r.customer_id, "assignment", `Technician ${verb} for ${r.code}`, `${tech.full_name} will handle your repair.`, `/customer/repairs/${r.id}`);
  revalidatePath("/admin", "layout");
  return { ok: `${tech.full_name} ${verb}` };
}
