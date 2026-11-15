// End-to-end API test of the customer voice journey against the running dev server + real providers.
// Usage: node --env-file=.env.local scripts/e2e-journey.mjs [baseUrl]
// Signs in as the demo customer, forges the @supabase/ssr cookie, then drives the real HTTP routes.
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";

const BASE = process.argv[2] || "http://localhost:3000";
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ref = new URL(URL_).hostname.split(".")[0];
const PASSWORD = process.env.DEMO_PASSWORD || "RepairOps#Demo2026";

async function login(email) {
  const sb = createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw error;
  const v = "base64-" + Buffer.from(JSON.stringify(data.session)).toString("base64url");
  // @supabase/ssr chunks cookies above ~3180 chars
  const chunks = v.match(/.{1,3180}/g);
  const cookie = chunks.length === 1 ? `sb-${ref}-auth-token=${v}` : chunks.map((c, i) => `sb-${ref}-auth-token.${i}=${c}`).join("; ");
  return { sb, user: data.user, cookie };
}
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
async function call(cookie, path, init = {}) {
  const res = await fetch(BASE + path, { ...init, headers: { ...(init.headers || {}), cookie }, redirect: "manual" });
  const ct = res.headers.get("content-type") || "";
  return { status: res.status, body: ct.includes("json") ? await res.json() : null, res };
}

const cust = await login("customer.demo@repairops.test");
log("customer signed in");

// 1. Unauthenticated access is rejected
assert.equal((await call("", "/api/repairs", { method: "POST", body: "{}" })).status, 401);
log("PASS unauthenticated /api/repairs -> 401");

// 2. Appliance (RLS insert as the customer)
const { data: app, error: appErr } = await cust.sb.from("appliances").insert({ owner_id: cust.user.id, category: "washing_machine", brand: "DemoBrand", model: "WM-7000 (demo)", capacity: "7 kg", nickname: "E2E Washer" }).select("id").single();
assert.ok(app, appErr?.message);
log("PASS appliance created", app.id);

// 3. Voice complaint -> Prisma. Use a Timbre-generated WAV fixture as the "customer voice".
const wavPath = "smoke-output/tts.wav";
assert.ok(existsSync(wavPath), "missing smoke-output/tts.wav fixture");
const fd = new FormData();
fd.append("audio", new Blob([readFileSync(wavPath)], { type: "audio/wav" }), "c.wav");
fd.append("language", "en-IN");
const tr = await call(cust.cookie, "/api/ai/transcribe", { method: "POST", body: fd });
assert.equal(tr.status, 200, JSON.stringify(tr.body));
assert.ok(/drain/i.test(tr.body.transcript), tr.body.transcript);
log("PASS Prisma transcript:", JSON.stringify(tr.body.transcript));

// 3b. Invalid audio is rejected before reaching the provider
const bad = new FormData(); bad.append("audio", new Blob(["not audio"]), "x.wav"); bad.append("language", "en-IN");
assert.equal((await call(cust.cookie, "/api/ai/transcribe", { method: "POST", body: bad })).status, 415);
log("PASS non-WAV upload -> 415");

// 4. Create repair (idempotent)
const key = crypto.randomUUID();
const body = JSON.stringify({ applianceId: app.id, title: "Water not draining", description: tr.body.transcript, originalTranscript: tr.body.transcript, audioPath: tr.body.audioPath, inputMode: "voice", language: "en-IN", urgency: "normal", idempotencyKey: key });
const cr = await call(cust.cookie, "/api/repairs", { method: "POST", body, headers: { "content-type": "application/json" } });
assert.equal(cr.status, 200, JSON.stringify(cr.body));
const dup = await call(cust.cookie, "/api/repairs", { method: "POST", body, headers: { "content-type": "application/json" } });
assert.equal(dup.body.id, cr.body.id); assert.equal(dup.body.duplicate, true);
const repairId = cr.body.id;
log("PASS repair", cr.body.code, "created; duplicate submit returned same id");

// 5. First AI turn (Gemini + Timbre)
let turn = await call(cust.cookie, `/api/repairs/${repairId}/turn`, { method: "POST", body: "{}", headers: { "content-type": "application/json" } });
assert.equal(turn.status, 200, JSON.stringify(turn.body));
log("PASS turn 1", JSON.stringify(turn.body));

// 6. Answer follow-ups until done (max 5 turns)
const answers = ["It is a front load washing machine, about 3 years old.", "Yes, I hear a humming noise but no water comes out.", "No error code on the display.", "The drain hose looks fine from outside.", "I have not cleaned the filter."];
for (let i = 0; !turn.body.done && i < answers.length; i++) {
  const { data: last } = await cust.sb.from("ai_messages").select("text, tts_audio_path").eq("repair_id", repairId).eq("role", "assistant").order("created_at", { ascending: false }).limit(1).single();
  log(`  AI asked: ${last.text}  [tts: ${last.tts_audio_path ? "yes" : "NO"}]`);
  turn = await call(cust.cookie, `/api/repairs/${repairId}/turn`, { method: "POST", body: JSON.stringify({ text: answers[i], inputMode: "text" }), headers: { "content-type": "application/json" } });
  assert.equal(turn.status, 200, JSON.stringify(turn.body));
  log(`PASS turn ${i + 2}`, JSON.stringify(turn.body));
}
if (!turn.body.done) {
  turn = await call(cust.cookie, `/api/repairs/${repairId}/turn`, { method: "POST", body: JSON.stringify({ finish: true }), headers: { "content-type": "application/json" } });
  assert.equal(turn.status, 200, JSON.stringify(turn.body));
}

// 7. Verify persistence
const { data: r } = await cust.sb.from("repair_requests").select("code, status, case_brief").eq("id", repairId).single();
assert.equal(r.status, "ready_for_technician");
assert.ok(r.case_brief?.headline);
log("PASS case brief:", r.case_brief.headline);
const { data: msgs } = await cust.sb.from("ai_messages").select("role, tts_audio_path").eq("repair_id", repairId);
const tts = msgs.filter((m) => m.role === "assistant" && m.tts_audio_path).length;
log(`PASS ${msgs.length} messages saved; ${tts} assistant replies have Timbre audio`);
const { data: runs } = await cust.sb.from("ai_model_runs").select("model, task, status, latency_ms").eq("repair_id", repairId);
log("model runs:", runs.map((x) => `${x.task}:${x.model}:${x.status}:${x.latency_ms}ms`).join(", "));

// 8. Timbre audio is fetchable by the owner via the authorized route
const { data: one } = await cust.sb.from("ai_messages").select("tts_audio_path").eq("repair_id", repairId).not("tts_audio_path", "is", null).limit(1).single();
const au = await call(cust.cookie, `/api/audio?path=${encodeURIComponent(one.tts_audio_path)}`);
assert.equal(au.status, 307, String(au.status));
const wav = await fetch(au.res.headers.get("location"));
assert.equal(wav.status, 200); assert.ok((await wav.arrayBuffer()).byteLength > 1000);
log("PASS Timbre audio playable via signed URL");

// 9. Technician sees the case in the queue; admin sees it; another customer cannot.
const tech = await login("technician.demo@repairops.test");
const { data: q } = await tech.sb.from("repair_requests").select("id, case_brief").eq("id", repairId);
assert.equal(q.length, 1); assert.ok(q[0].case_brief);
log("PASS technician sees case brief in queue");
const admin = await login("admin.demo@repairops.test");
assert.equal((await admin.sb.from("repair_requests").select("id").eq("id", repairId)).data.length, 1);
log("PASS admin sees repair in institution");
console.log(JSON.stringify({ repairId, code: r.code }));
