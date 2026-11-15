import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";

// Server-side Gnani + Google adapters. Keys never leave the server.
const GNANI = "https://api.vachana.ai";
export const PRISMA_MODEL = "prisma-v3.0";
export const TIMBRE_MODEL = "timbre-v3.0";
export const TIMBRE_VOICE = process.env.TIMBRE_VOICE || "Shivani"; // v3.0 voices speak all 10 languages
// Ordered fallback chain: on quota (429), unavailable (404) or 5xx the next model is tried. Never labelled Evon.
export const GEMINI_MODELS = (process.env.GEMINI_MODELS || "gemini-3-flash-preview,gemini-3.5-flash,gemini-flash-lite-latest").split(",").map((m) => m.trim()).filter(Boolean);
export const GEMINI_MODEL = GEMINI_MODELS[0];

export class ProviderError extends Error {
  constructor(public code: string, message: string, public retryable = true, public detail?: unknown) {
    super(message);
  }
}

type RunCtx = { repairId?: string | null; conversationId?: string | null; actorId?: string | null; language?: string };

async function logRun(ctx: RunCtx, row: Record<string, unknown>) {
  // Metadata only — never raw audio or secrets.
  await supabaseAdmin().from("ai_model_runs").insert({
    repair_id: ctx.repairId ?? null,
    conversation_id: ctx.conversationId ?? null,
    actor_id: ctx.actorId ?? null,
    language: ctx.language ?? null,
    ...row,
  });
}

function key(name: "GNANI_API_KEY" | "GEMINI_API_KEY") {
  const k = process.env[name];
  if (!k) throw new ProviderError("PROVIDER_UNAVAILABLE", `${name} is not configured on the server`, false);
  return k;
}

/** Prisma STT (REST, max 30 s audio). */
export async function prismaTranscribe(audio: Blob, languageCode: string, ctx: RunCtx) {
  const t0 = Date.now();
  const form = new FormData();
  form.append("audio_file", audio, "audio.wav");
  form.append("model", PRISMA_MODEL);
  form.append("language_code", languageCode);
  form.append("format", "transcribe");
  try {
    const res = await fetch(`${GNANI}/stt/v3`, {
      method: "POST",
      headers: { "X-API-Key-ID": key("GNANI_API_KEY") },
      body: form,
      signal: AbortSignal.timeout(30_000),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) {
      const type = json?.error?.type ?? `HTTP_${res.status}`;
      const unreadable = type === "AUDIO_CONVERSION_ERROR";
      throw new ProviderError(
        unreadable ? "UNSUPPORTED_AUDIO" : "PROVIDER_BAD_RESPONSE",
        unreadable ? "Prisma could not read this audio. Please record again." : "Speech recognition failed. Please retry or type your answer.",
        res.status >= 500,
        { type, status: res.status },
      );
    }
    const out = { transcript: String(json.transcript ?? ""), detectedLanguage: (json.detected_language_code as string) ?? null, requestId: json.request_id as string };
    await logRun(ctx, {
      provider: "gnani", model: PRISMA_MODEL, task: "stt", status: "success", latency_ms: Date.now() - t0,
      request_meta: { bytes: audio.size, language_code: languageCode },
      response_meta: { request_id: out.requestId, detected_language_code: out.detectedLanguage, chars: out.transcript.length },
    });
    return out;
  } catch (e) {
    const err = toProviderError(e, "Speech recognition");
    await logRun(ctx, { provider: "gnani", model: PRISMA_MODEL, task: "stt", status: "error", latency_ms: Date.now() - t0, error: { code: err.code, detail: err.detail ?? null } });
    throw err;
  }
}

// Timbre v2.5 voices per language (verified), used when v3.0 returns an empty clip.
const TIMBRE_V25_VOICE: Record<string, string> = { "en-IN": "Kaveri", "hi-IN": "Nalini", "te-IN": "Lavanya" };
const MIN_AUDIO_BYTES = 2000; // a 44-byte WAV is header-only (observed: Timbre occasionally returns 200 with no samples)

/** Timbre TTS (REST) -> WAV bytes. Rejects empty clips; retries once, then falls back to a v2.5 voice. */
export async function timbreSpeak(text: string, language: string, ctx: RunCtx) {
  const attempts: [string, string][] = [[TIMBRE_MODEL, TIMBRE_VOICE], [TIMBRE_MODEL, TIMBRE_VOICE]];
  if (TIMBRE_V25_VOICE[language]) attempts.push(["timbre-v2.5", TIMBRE_V25_VOICE[language]]);
  let last: ProviderError | null = null;
  for (const [model, voice] of attempts) {
    const t0 = Date.now();
    try {
      const res = await fetch(`${GNANI}/api/v1/tts/inference`, {
        method: "POST",
        headers: { "X-API-Key-ID": key("GNANI_API_KEY"), "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          text, voice, model, language, speed: 1.0,
          audio_config: { sample_rate: 22050, num_channels: 1, sample_width: 2, encoding: "linear_pcm", container: "wav" },
        }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok || !(res.headers.get("content-type") ?? "").includes("audio")) {
        const body = await res.text().catch(() => "");
        throw new ProviderError("PROVIDER_BAD_RESPONSE", "Voice reply could not be generated. You can still read the text.", res.status >= 500, { status: res.status, body: body.slice(0, 200) });
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < MIN_AUDIO_BYTES) throw new ProviderError("PROVIDER_BAD_RESPONSE", "Voice reply came back empty. You can still read the text.", true, { bytes: buf.length });
      await logRun(ctx, {
        provider: "gnani", model, task: "tts", status: "success", latency_ms: Date.now() - t0,
        request_meta: { chars: text.length, voice, language }, response_meta: { bytes: buf.length },
      });
      return buf;
    } catch (e) {
      last = toProviderError(e, "Voice generation");
      await logRun(ctx, { provider: "gnani", model, task: "tts", status: "error", latency_ms: Date.now() - t0, error: { code: last.code, detail: last.detail ?? null } });
      if (!last.retryable) break;
    }
  }
  throw last!;
}

/** Gemini structured JSON generation. Caller validates with zod. */
export async function geminiJSON(system: string, prompt: string, jsonSchema: object, ctx: RunCtx & { label: string }): Promise<{ data: unknown; model: string }> {
  let last: ProviderError | null = null;
  for (const model of GEMINI_MODELS) {
    try {
      return { data: await geminiOnce(model, system, prompt, jsonSchema, ctx), model };
    } catch (e) {
      last = e as ProviderError;
      const st = (last.detail as { status?: number } | undefined)?.status ?? 0;
      if (!(st === 429 || st === 404 || st >= 500 || last.code === "PROVIDER_TIMEOUT")) throw last;
    }
  }
  throw last ?? new ProviderError("PROVIDER_UNAVAILABLE", "No reasoning model available.", true);
}

async function geminiOnce(model: string, system: string, prompt: string, jsonSchema: object, ctx: RunCtx & { label: string }) {
  const t0 = Date.now();
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key("GEMINI_API_KEY"), "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: jsonSchema, temperature: 0.3, thinkingConfig: { thinkingLevel: "low" } },
      }),
      signal: AbortSignal.timeout(60_000),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new ProviderError(
        res.status === 429 ? "RATE_LIMITED" : "PROVIDER_BAD_RESPONSE",
        "The reasoning model is unavailable right now. Your answer is saved — please retry.",
        res.status >= 500 || res.status === 429,
        { status: res.status, message: String(json?.error?.message ?? "").slice(0, 300) },
      );
    }
    type Part = { text?: string; thought?: boolean };
    const parts: Part[] = json?.candidates?.[0]?.content?.parts ?? [];
    const text = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new ProviderError("MODEL_OUTPUT_INVALID", "The AI returned an unreadable answer. Please retry.", true);
    }
    await logRun(ctx, {
      provider: "google", model, task: "reasoning", status: "success", latency_ms: Date.now() - t0,
      request_meta: { label: ctx.label, prompt_chars: prompt.length }, response_meta: { usage: json?.usageMetadata ?? null },
    });
    return parsed;
  } catch (e) {
    const err = toProviderError(e, "Reasoning");
    await logRun(ctx, { provider: "google", model, task: "reasoning", status: "error", latency_ms: Date.now() - t0, error: { code: err.code, detail: err.detail ?? null, label: ctx.label } });
    throw err;
  }
}

function toProviderError(e: unknown, what: string): ProviderError {
  if (e instanceof ProviderError) return e;
  if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError"))
    return new ProviderError("PROVIDER_TIMEOUT", `${what} took too long. Your input is saved — please retry.`, true);
  return new ProviderError("PROVIDER_UNAVAILABLE", `${what} service could not be reached. Your input is saved — please retry.`, true, { message: String(e) });
}
