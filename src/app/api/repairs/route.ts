import { NextResponse } from "next/server";
import { z } from "zod";
import { route, apiError } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabase/server";
import { LANGUAGE_CODES } from "@/lib/languages";
import { notify } from "@/lib/ai/investigation";

const Body = z.object({
  applianceId: z.string().uuid(),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(3).max(2000),
  originalTranscript: z.string().max(2000).nullish(),
  audioPath: z.string().max(300).nullish(),
  inputMode: z.enum(["text", "voice", "photo"]),
  language: z.enum(LANGUAGE_CODES),
  urgency: z.enum(["low", "normal", "high"]).default("normal"),
  idempotencyKey: z.string().min(8).max(80),
});

// Creates a repair request + AI conversation + first customer message. Idempotent on idempotencyKey.
export const POST = route<object>(async (s, req) => {
  if (s.profile.role !== "customer") return apiError("FORBIDDEN", "Only customers can report repairs.", 403);
  const b = Body.parse(await req.json());
  const db = supabaseAdmin();

  const { data: dup } = await db.from("repair_requests").select("id, customer_id").eq("idempotency_key", b.idempotencyKey).maybeSingle();
  if (dup) {
    if (dup.customer_id !== s.user.id) return apiError("FORBIDDEN", "Invalid request key.", 403);
    return NextResponse.json({ id: dup.id, duplicate: true });
  }
  if (b.audioPath && !b.audioPath.startsWith(`${s.user.id}/`)) return apiError("FORBIDDEN", "Invalid audio reference.", 403);

  const { data: inst } = await db.from("institutions").select("id").eq("is_default", true).maybeSingle();
  // Ownership is verified through the user's RLS-scoped client; the insert itself uses the service role
  // (RETURNING under RLS cannot see the brand-new row via can_view_repair()).
  const { data: owned } = await s.sb.from("appliances").select("id").eq("id", b.applianceId).eq("owner_id", s.user.id).maybeSingle();
  if (!owned) return apiError("FORBIDDEN", "Please choose one of your saved appliances.", 403);
  const { data: repair, error } = await db.from("repair_requests").insert({
    customer_id: s.user.id, appliance_id: b.applianceId, institution_id: inst?.id ?? null,
    title: b.title, description: b.description, input_mode: b.inputMode, language: b.language,
    urgency: b.urgency, idempotency_key: b.idempotencyKey, status: "intake_processing",
  }).select("id, code").single();
  if (error || !repair) {
    console.error("repair insert failed", error);
    return apiError("CREATE_FAILED", "Could not save the repair. Please retry.", 500, true);
  }

  const { data: conv } = await db.from("ai_conversations").insert({ repair_id: repair.id, language: b.language, state: "reasoning" }).select("id").single();
  await db.from("ai_messages").insert({
    conversation_id: conv!.id, repair_id: repair.id, role: "customer", text: b.description,
    original_transcript: b.originalTranscript ?? null, input_mode: b.inputMode, language: b.language,
    audio_path: b.audioPath ?? null, provenance: b.originalTranscript && b.originalTranscript !== b.description ? "customer_confirmed" : "customer_reported",
  });
  await db.from("passport_events").insert({
    appliance_id: b.applianceId, repair_id: repair.id, event_type: "repair_reported",
    summary: `Repair ${repair.code} reported: ${b.title}`, provenance: "customer_reported", actor_id: s.user.id,
  });
  await db.from("audit_logs").insert({ actor_id: s.user.id, action: "repair.create", entity_type: "repair_request", entity_id: repair.id, metadata: { input_mode: b.inputMode, language: b.language } });
  await notify(s.user.id, "repair_update", `Repair ${repair.code} created`, "Our AI assistant will ask a few questions to prepare your technician.", `/customer/repairs/${repair.id}/investigate`);
  return NextResponse.json({ id: repair.id, code: repair.code });
});
