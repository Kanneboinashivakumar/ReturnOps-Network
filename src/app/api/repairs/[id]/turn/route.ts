import { NextResponse } from "next/server";
import { z } from "zod";
import { route, apiError } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabase/server";
import { runInvestigationTurn, generateCaseBrief } from "@/lib/ai/investigation";

const Body = z.object({
  // Omit text to (re)run reasoning on the last saved customer message (first turn or retry after failure).
  text: z.string().trim().min(1).max(2000).optional(),
  originalTranscript: z.string().max(2000).nullish(),
  audioPath: z.string().max(300).nullish(),
  inputMode: z.enum(["text", "voice"]).default("text"),
  finish: z.boolean().optional(), // customer chooses to hand off now
});

export const POST = route<{ id: string }>(async (s, req, { id }) => {
  const b = Body.parse(await req.json());
  const { data: repair } = await s.sb.from("repair_requests").select("id, customer_id, language").eq("id", id).maybeSingle();
  if (!repair || repair.customer_id !== s.user.id) return apiError("FORBIDDEN", "You cannot access this repair.", 403);
  if (b.audioPath && !b.audioPath.startsWith(`${s.user.id}/`)) return apiError("FORBIDDEN", "Invalid audio reference.", 403);

  const db = supabaseAdmin();
  const { data: conv } = await db.from("ai_conversations").select("*").eq("repair_id", id).order("created_at", { ascending: false }).limit(1).single();
  if (!conv) return apiError("SESSION_NOT_FOUND", "Investigation not found.", 404);
  const ctx = { repairId: id, conversationId: conv.id, actorId: s.user.id, language: conv.language };

  if (conv.state === "ready_for_technician") return apiError("INVALID_STATE_TRANSITION", "This investigation is already complete.", 409);

  if (b.finish) {
    const brief = await generateCaseBrief(ctx);
    return NextResponse.json({ done: true, brief });
  }

  if (b.text) {
    // Prevent double-submit: only accept an answer when the assistant is waiting for one.
    const { data: last } = await db.from("ai_messages").select("role").eq("conversation_id", conv.id).order("created_at", { ascending: false }).limit(1).single();
    if (last?.role === "customer") return apiError("INVALID_STATE_TRANSITION", "Your previous answer is still being processed. Use retry.", 409, true);
    await db.from("ai_messages").insert({
      conversation_id: conv.id, repair_id: id, role: "customer", text: b.text, original_transcript: b.originalTranscript ?? null,
      input_mode: b.inputMode, language: conv.language, audio_path: b.audioPath ?? null,
      provenance: b.originalTranscript && b.originalTranscript !== b.text ? "customer_confirmed" : "customer_reported",
    });
  }

  const res = await runInvestigationTurn(ctx);
  return NextResponse.json({ done: res.done, ttsError: res.ttsError, messageId: res.messageId });
});
