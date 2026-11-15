"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole, supabaseAdmin } from "@/lib/supabase/server";
import { LANGUAGE_CODES } from "@/lib/languages";
import { notify } from "@/lib/ai/investigation";

export type ActionState = { error?: string; ok?: string } | null;

const opt = (s: z.ZodType<string>) => s.optional().transform((v) => (v && v.trim() ? v.trim() : null));
const MAX_DOC = 5 * 1024 * 1024;
const DOC_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

const ApplianceSchema = z.object({
  category: z.string().min(2).max(40),
  brand: z.string().trim().min(1, "Brand is required").max(60),
  model: opt(z.string().max(80)),
  serial_number: opt(z.string().max(80)),
  nickname: opt(z.string().max(60)),
  location: opt(z.string().max(60)),
  capacity: opt(z.string().max(40)),
  purchase_date: opt(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal(""))),
  purchase_price: z.string().optional().transform((v) => (v ? Number(v) : null)).pipe(z.number().min(0).max(10_000_000).nullable()),
  retailer: opt(z.string().max(80)),
  invoice_number: opt(z.string().max(60)),
  warranty_provider: opt(z.string().max(80)),
  warranty_type: opt(z.string().max(40)),
  warranty_expiry: opt(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal(""))),
});

export async function createAppliance(_: ActionState, form: FormData): Promise<ActionState> {
  const { sb, user } = await requireRole("customer");
  const parsed = ApplianceSchema.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join("; ") };
  const v = parsed.data;
  if (v.purchase_date && v.warranty_expiry && v.warranty_expiry < v.purchase_date) return { error: "Warranty expiry cannot be before the purchase date." };

  const file = form.get("invoice");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_DOC) return { error: "Invoice must be under 5 MB." };
    if (!DOC_TYPES.includes(file.type)) return { error: "Invoice must be a PDF, JPG, PNG or WEBP file." };
  }

  const { data: app, error } = await sb.from("appliances").insert({ ...v, owner_id: user.id }).select("id").single();
  if (error || !app) return { error: "Could not save the appliance. Please try again." };

  if (file instanceof File && file.size > 0) {
    const path = `${user.id}/${app.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]/g, "_").slice(-60)}`;
    const up = await sb.storage.from("documents").upload(path, file, { contentType: file.type });
    if (!up.error) await sb.from("appliance_documents").insert({ appliance_id: app.id, owner_id: user.id, kind: "invoice", storage_path: path, file_name: file.name, media_type: file.type, size_bytes: file.size });
  }
  await supabaseAdmin().from("passport_events").insert({ appliance_id: app.id, event_type: "registered", summary: `Appliance registered: ${v.brand} ${v.model ?? ""}`.trim(), provenance: "customer_reported", actor_id: user.id });
  await notify(user.id, "system", "Appliance added", `${v.brand} ${v.model ?? ""} was added to your appliances.`.replace(/\s+/g, " "), `/customer/passport/${app.id}`);
  revalidatePath("/customer", "layout");
  redirect(`/customer/appliances/${app.id}/added`);
}

export async function deleteAppliance(id: string) {
  const { sb } = await requireRole("customer");
  const { count } = await sb.from("repair_requests").select("id", { count: "exact", head: true }).eq("appliance_id", id);
  if (count) return { error: "This appliance has repair history and cannot be removed." };
  await sb.from("appliances").delete().eq("id", id);
  revalidatePath("/customer", "layout");
  return { ok: "Removed" };
}



export async function createTicket(_: ActionState, form: FormData): Promise<ActionState> {
  const { sb, user } = await requireRole("customer");
  const T = z.object({
    category: z.enum(["general", "repair", "billing", "account", "technical"]),
    subject: z.string().trim().min(4).max(120),
    message: z.string().trim().min(10).max(2000),
    repair_id: z.string().uuid().optional().or(z.literal("")).transform((v) => v || null),
  });
  const r = T.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join("; ") };
  const { data, error } = await sb.from("support_tickets").insert({ ...r.data, user_id: user.id }).select("code").single();
  if (error) return { error: "Could not submit your ticket." };
  await notify(user.id, "system", `Support ticket ${data.code} received`, r.data.subject, "/customer/help");
  revalidatePath("/customer/help");
  return { ok: `Ticket ${data.code} submitted. Our team will respond soon.` };
}



export async function submitReview(_: ActionState, form: FormData): Promise<ActionState> {
  const { sb, user } = await requireRole("customer");
  const R = z.object({ repair_id: z.string().uuid(), rating: z.coerce.number().int().min(1).max(5), comment: opt(z.string().max(1000)) });
  const r = R.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: "Please choose a rating from 1 to 5." };
  const { error } = await sb.from("repair_reviews").insert({ ...r.data, customer_id: user.id });
  if (error) return { error: error.code === "23505" ? "You have already reviewed this repair." : "Could not save your review." };
  revalidatePath(`/customer/repairs/${r.data.repair_id}`);
  return { ok: "Thanks for your feedback!" };
}

/** Customer schedules/reschedules a visit. Status is not changed — only a technician/admin assigns. */
export async function scheduleVisit(_: ActionState, form: FormData): Promise<ActionState> {
  const { sb, user } = await requireRole("customer");
  const S = z.object({ repair_id: z.string().uuid(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), slot: z.string().regex(/^\d{2}:\d{2}$/), address: z.string().trim().min(5).max(200), technician_id: z.string().uuid().optional().or(z.literal("")).transform((v) => v || null) });
  const r = S.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: "Please choose a date, a time slot and enter the visit address." };
  const when = new Date(`${r.data.date}T${r.data.slot}:00+05:30`);
  if (when.getTime() < Date.now() + 30 * 60 * 1000) return { error: "Please choose a time at least 30 minutes from now." };
  const { data: repair } = await sb.from("repair_requests").select("id, customer_id, code, status, institution_id, appliance_id").eq("id", r.data.repair_id).single();
  if (!repair || repair.customer_id !== user.id) return { error: "Repair not found." };
  if (["completed_verified", "closed_unverified", "cancelled"].includes(repair.status)) return { error: "This repair is already closed." };
  const db = supabaseAdmin();
  // Preferred technician: honoured only before work starts and only for technicians of the repair's institution.
  let techName: string | null = null;
  const upd: Record<string, unknown> = { scheduled_at: when.toISOString(), visit_address: r.data.address, updated_by: user.id };
  if (r.data.technician_id && ["ready_for_technician", "assigned"].includes(repair.status)) {
    const { data: t } = await db.from("profiles").select("id, full_name, role, institution_id").eq("id", r.data.technician_id).maybeSingle();
    if (!t || t.role !== "technician" || t.institution_id !== repair.institution_id) return { error: "Please choose an available technician." };
    Object.assign(upd, { assigned_technician_id: t.id, status: "assigned" });
    techName = t.full_name;
  }
  await db.from("repair_requests").update(upd).eq("id", repair.id);
  if (techName) {
    await db.from("passport_events").insert({ appliance_id: repair.appliance_id, repair_id: repair.id, event_type: "assigned", summary: `${techName} booked for ${repair.code}`, provenance: "customer_reported", actor_id: user.id });
    await notify(r.data.technician_id!, "assignment", `New job ${repair.code}`, `Booked by customer for ${when.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}`, `/technician/jobs/${repair.id}`);
  }
  await db.from("passport_events").insert({ appliance_id: repair.appliance_id, repair_id: repair.id, event_type: "visit_scheduled", summary: `Visit requested for ${when.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}`, provenance: "customer_reported", actor_id: user.id });
  await notify(user.id, "repair_update", `Visit requested for ${repair.code}`, techName ? `${techName} will visit at the chosen time.` : "The service centre will confirm your technician.", `/customer/repairs/${repair.id}`);
  if (repair.institution_id) {
    const { data: admins } = await db.from("profiles").select("id").eq("institution_id", repair.institution_id).eq("role", "admin");
    for (const a of admins ?? []) await notify(a.id, "assignment", `Visit requested: ${repair.code}`, when.toISOString(), `/admin/requests/${repair.id}`);
  }
  revalidatePath("/customer", "layout");
  redirect(`/customer/repairs/${repair.id}?scheduled=1`);
}

export async function cancelRepair(id: string) {
  const { sb, user } = await requireRole("customer");
  const { data: repair } = await sb.from("repair_requests").select("id, customer_id, status, appliance_id, code").eq("id", id).single();
  if (!repair || repair.customer_id !== user.id) return { error: "Repair not found." };
  if (!["intake_processing", "awaiting_customer_information", "ready_for_technician", "assigned"].includes(repair.status)) return { error: "This repair can no longer be cancelled online. Please contact support." };
  const db = supabaseAdmin();
  await db.from("repair_requests").update({ status: "cancelled", updated_by: user.id }).eq("id", id);
  await db.from("passport_events").insert({ appliance_id: repair.appliance_id, repair_id: id, event_type: "cancelled", summary: `Repair ${repair.code} cancelled by customer`, provenance: "customer_reported", actor_id: user.id });
  revalidatePath("/customer", "layout");
  return { ok: "Cancelled" };
}
