// Negative authorization tests: an unrelated customer must not see or act on another customer's records.
// Usage: node --env-file=.env.local scripts/rls-test.mjs [baseUrl]
import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";

const BASE = process.argv[2] || "http://localhost:3000";
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL, ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const ref = new URL(URL_).hostname.split(".")[0];
const PW = "RepairOps#Intruder2026";
const admin = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

// Victim data (demo customer's latest repair)
const { data: victim } = await admin.from("profiles").select("id").eq("email", "customer.demo@repairops.test").single();
const { data: rep } = await admin.from("repair_requests").select("id, appliance_id").eq("customer_id", victim.id).order("created_at", { ascending: false }).limit(1).single();
const { data: tts } = await admin.from("ai_messages").select("tts_audio_path").eq("repair_id", rep.id).not("tts_audio_path", "is", null).limit(1).single();

// Intruder: a second (synthetic) customer
const email = "intruder.demo@repairops.test";
const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
if (!list.users.find((u) => u.email === email)) await admin.auth.admin.createUser({ email, password: PW, email_confirm: true, user_metadata: { full_name: "Intruder (test)", role: "customer" } });
const sb = createClient(URL_, ANON, { auth: { persistSession: false } });
const { data: s } = await sb.auth.signInWithPassword({ email, password: PW });
const cookie = `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(s.session)).toString("base64url")}`;

let pass = 0;
const ok = (m) => { pass++; console.log("PASS", m); };
for (const t of ["repair_requests", "ai_messages", "ai_investigations", "ai_conversations", "repair_status_history", "repair_work_log", "quality_checks"]) {
  const col = t === "repair_requests" ? "id" : "repair_id";
  const { data } = await sb.from(t).select("*").eq(col, rep.id);
  assert.equal(data.length, 0, `${t} leaked`); ok(`cannot read victim ${t}`);
}
assert.equal((await sb.from("appliances").select("*").eq("id", rep.appliance_id)).data.length, 0); ok("cannot read victim appliance");
assert.equal((await sb.from("passport_events").select("*").eq("appliance_id", rep.appliance_id)).data.length, 0); ok("cannot read victim passport");
assert.equal((await sb.from("profiles").select("*").eq("id", victim.id)).data.length, 0); ok("cannot read victim profile");
const upd = await sb.from("repair_requests").update({ status: "cancelled" }).eq("id", rep.id).select();
assert.equal(upd.data?.length ?? 0, 0); ok("cannot update victim repair directly");
const role = await sb.from("profiles").update({ role: "admin" }).eq("id", s.user.id).select();
assert.ok(role.error || role.data.length === 0); ok("cannot escalate own role to admin");
const fakeRepair = await sb.from("repair_requests").insert({ customer_id: s.user.id, appliance_id: rep.appliance_id, title: "x" }).select();
assert.ok(fakeRepair.error); ok("cannot create repair on someone else's appliance");
const turn = await fetch(`${BASE}/api/repairs/${rep.id}/turn`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ text: "hi" }) });
assert.equal(turn.status, 403); ok("API: cannot post a turn on victim repair (403)");
const audio = await fetch(`${BASE}/api/audio?path=${encodeURIComponent(tts.tts_audio_path)}`, { headers: { cookie }, redirect: "manual" });
assert.equal(audio.status, 403); ok("API: cannot fetch victim Timbre audio (403)");
const page = await fetch(`${BASE}/customer/repairs/${rep.id}`, { headers: { cookie } });
assert.ok(!(await page.text()).includes(rep.id.slice(0, 8) + "") || page.status === 404); ok("page: victim repair not rendered");
const tech = await fetch(`${BASE}/technician`, { headers: { cookie }, redirect: "manual" });
assert.ok([302, 303, 307, 308].includes(tech.status)); ok("customer redirected away from technician workspace");
const st = await sb.storage.from("audio").download(tts.tts_audio_path);
assert.ok(st.error); ok("storage: cannot download victim audio directly");
console.log(`RLS TESTS PASSED (${pass})`);
