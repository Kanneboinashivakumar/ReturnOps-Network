// Re-generates stored Timbre clips that came back empty (header-only WAV). Usage: node --env-file=.env.local scripts/fix-empty-tts.mjs
import { createClient } from "@supabase/supabase-js";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const V25 = { "en-IN": "Kaveri", "hi-IN": "Nalini", "te-IN": "Lavanya" };
const lang = (l) => (l === "te-en" ? "te-IN" : l || "en-IN");
const { data: msgs } = await db.from("ai_messages").select("id, text, language, tts_audio_path").not("tts_audio_path", "is", null);
let fixed = 0;
for (const m of msgs) {
  const { data: blob } = await db.storage.from("audio").download(m.tts_audio_path);
  if (blob && blob.size >= 2000) continue;
  for (const [model, voice] of [["timbre-v3.0", "Shivani"], ["timbre-v2.5", V25[lang(m.language)] ?? "Kaveri"]]) {
    const r = await fetch("https://api.vachana.ai/api/v1/tts/inference", { method: "POST", headers: { "X-API-Key-ID": process.env.GNANI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ text: m.text, voice, model, language: lang(m.language), speed: 1.0, audio_config: { sample_rate: 22050, num_channels: 1, sample_width: 2, encoding: "linear_pcm", container: "wav" } }) });
    const buf = Buffer.from(await r.arrayBuffer());
    if (r.ok && buf.length >= 2000) { await db.storage.from("audio").upload(m.tts_audio_path, buf, { contentType: "audio/wav", upsert: true }); fixed++; console.log("fixed", m.id, model, buf.length); break; }
  }
}
console.log(`checked ${msgs.length}, fixed ${fixed}`);
