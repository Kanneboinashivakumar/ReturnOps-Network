import { z } from "zod";
import { route } from "@/lib/api";
import { timbreSpeak } from "@/lib/ai/providers";
import { getLanguage, LANGUAGE_CODES } from "@/lib/languages";

const Body = z.object({ text: z.string().trim().min(1).max(600), language: z.enum(LANGUAGE_CODES), repairId: z.string().uuid().nullish() });

// Timbre read-aloud for summaries/guidance already shown on screen.
export const POST = route<object>(async (s, req) => {
  const b = Body.parse(await req.json());
  const wav = await timbreSpeak(b.text, getLanguage(b.language).timbre, { repairId: b.repairId ?? null, actorId: s.user.id, language: b.language });
  return new Response(new Uint8Array(wav), { headers: { "Content-Type": "audio/wav", "Cache-Control": "private, max-age=300" } });
});
