import { NextResponse } from "next/server";
import { route, apiError } from "@/lib/api";
import { prismaTranscribe } from "@/lib/ai/providers";
import { supabaseAdmin } from "@/lib/supabase/server";
import { getLanguage, LANGUAGE_CODES } from "@/lib/languages";

const MAX_BYTES = 5 * 1024 * 1024; // ~30 s of 16 kHz mono WAV is ~1 MB

// Customer voice -> Prisma. Audio is kept privately so the transcript can be traced back to it.
export const POST = route<object>(async (s, req) => {
  const form = await req.formData();
  const audio = form.get("audio");
  const language = String(form.get("language") ?? "en-IN");
  const repairId = form.get("repairId") ? String(form.get("repairId")) : null;
  if (!(audio instanceof Blob) || audio.size === 0) return apiError("INVALID_INPUT", "No audio received. Please record again.", 400);
  if (audio.size > MAX_BYTES) return apiError("FILE_TOO_LARGE", "Recording is too large. Keep it under 30 seconds.", 413);
  // Inspect the file header, not just the browser-supplied type.
  const head = new Uint8Array(await audio.slice(0, 12).arrayBuffer());
  const isWav = String.fromCharCode(...head.slice(0, 4)) === "RIFF" && String.fromCharCode(...head.slice(8, 12)) === "WAVE";
  if (!isWav) return apiError("UNSUPPORTED_AUDIO", "Unsupported audio format. Please use the in-app recorder.", 415);
  if (!(LANGUAGE_CODES as string[]).includes(language)) return apiError("INVALID_INPUT", "Unsupported language.", 400);

  if (repairId) {
    const { data } = await s.sb.from("repair_requests").select("id").eq("id", repairId).maybeSingle();
    if (!data) return apiError("FORBIDDEN", "You cannot add audio to this repair.", 403);
  }

  const path = `${s.user.id}/${repairId ?? "intake"}/rec-${crypto.randomUUID()}.wav`;
  await supabaseAdmin().storage.from("audio").upload(path, audio, { contentType: "audio/wav" });

  const lang = getLanguage(language);
  const out = await prismaTranscribe(audio, lang.prismaCode, { repairId, actorId: s.user.id, language });
  return NextResponse.json({ transcript: out.transcript, detectedLanguage: out.detectedLanguage, audioPath: path, model: "prisma-v3.0" });
});
