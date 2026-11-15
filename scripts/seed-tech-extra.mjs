// Extra DEMO data: technician profiles (photo/specialty/experience), more jobs for Ravi Kumar
// (AI intake through the real pipeline), completed history with reviews, and customer evidence photos.
// Usage (dev server running): node --env-file=.env.local scripts/seed-tech-extra.mjs
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const BASE = process.argv[2] || "http://localhost:3000";
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ref = new URL(URL_).hostname.split(".")[0];
const PW = "RepairOps#Demo2026";
const db = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const log = (...a) => console.log("•", ...a);
const daysAgo = (d, h = 11) => { const t = new Date(Date.now() - d * 864e5); t.setHours(h, 20, 0, 0); return t.toISOString(); };
const { data: inst } = await db.from("institutions").select("id").eq("is_default", true).single();
const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });

async function ensure(email, meta, extra) {
  let u = list.users.find((x) => x.email === email);
  if (!u) u = (await db.auth.admin.createUser({ email, password: PW, email_confirm: true, user_metadata: meta })).data.user;
  await db.from("profiles").update({ full_name: meta.full_name, ...extra }).eq("id", u.id);
  return u.id;
}
const T = {};
T.ravi = await ensure("technician.demo@repairops.test", { full_name: "Ravi Kumar", role: "technician" }, { institution_id: inst.id, avatar_url: "/people/tech-ravi.png", specialty: "Washing machines & refrigeration", years_experience: 7, service_area: "Madhapur · Gachibowli · Kondapur", phone: "+91 90000 00002" });
T.arjun = await ensure("technician2.demo@repairops.test", { full_name: "Arjun Rao", role: "technician" }, { institution_id: inst.id, avatar_url: "/people/tech-sandeep.png", specialty: "Air conditioners & cooling", years_experience: 4, service_area: "Hitech City · Kukatpally", phone: "+91 90000 00003" });
T.ramesh = await ensure("technician3.demo@repairops.test", { full_name: "Ramesh K.", role: "technician" }, { institution_id: inst.id, avatar_url: "/people/tech-ramesh.png", specialty: "Appliance specialist — all major brands", years_experience: 5, service_area: "Banjara Hills · Jubilee Hills", phone: "+91 90000 00005" });
T.vikram = await ensure("technician4.demo@repairops.test", { full_name: "Vikram P.", role: "technician" }, { institution_id: inst.id, avatar_url: "/people/tech-vikram.png", specialty: "Kitchen appliances & water purifiers", years_experience: 6, service_area: "Ameerpet · Begumpet", phone: "+91 90000 00006" });
await db.from("profiles").update({ role: "technician", institution_id: inst.id }).in("id", Object.values(T));
log("technician profiles ready");

const custId = (await db.from("profiles").select("id").eq("email", "customer.demo@repairops.test").single()).data.id;
const c2 = await ensure("customer2.demo@repairops.test", { full_name: "Kiran Sharma", role: "customer" }, { phone: "+91 90000 00007", city: "Hyderabad", address: "Villa 12, Green Meadows, Kondapur (demo)" });

async function login(email) {
  const sb = createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data } = await sb.auth.signInWithPassword({ email, password: PW });
  return `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(data.session)).toString("base64url")}`;
}
async function post(cookie, path, body) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(BASE + path, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return j;
    if (!j?.error?.retryable && j?.error?.code !== "INVALID_STATE_TRANSITION") throw new Error(`${path}: ${JSON.stringify(j)}`);
    await new Promise((s) => setTimeout(s, 5000));
    body = body.finish ? body : {};
  }
  throw new Error(path);
}
async function appliance(owner, category, brand, model, nickname, yr, wy) {
  const { data } = await db.from("appliances").insert({ owner_id: owner, category, brand, model, nickname, purchase_date: `${yr}-06-10`, warranty_expiry: `${wy}-06-10`, warranty_provider: `${brand} India`, retailer: "Demo Electronics", created_at: daysAgo(60) }).select("id").single();
  await db.from("passport_events").insert({ appliance_id: data.id, event_type: "registered", summary: `Appliance registered: ${brand} ${model}`, provenance: "customer_reported", actor_id: owner, created_at: daysAgo(60) });
  return data.id;
}
async function aiRepair(cookie, applianceId, title, description, answers) {
  const r = await post(cookie, "/api/repairs", { applianceId, title, description, inputMode: "text", language: "en-IN", urgency: "normal", idempotencyKey: crypto.randomUUID() });
  let t = await post(cookie, `/api/repairs/${r.id}/turn`, {});
  for (const a of answers) { if (t.done) break; t = await post(cookie, `/api/repairs/${r.id}/turn`, { text: a, inputMode: "text" }); }
  if (!t.done) await post(cookie, `/api/repairs/${r.id}/turn`, { finish: true });
  log("AI intake", r.code, title);
  return r;
}
async function evidence(repairId, owner, photo, description) {
  const buf = readFileSync(`public/appliances/${photo}.webp`);
  const path = `${owner}/${repairId}/photo-${crypto.randomUUID()}.webp`;
  await db.storage.from("evidence").upload(path, buf, { contentType: "image/webp" });
  await db.from("repair_evidence").insert({ repair_id: repairId, uploaded_by: owner, storage_path: path, media_type: "image/webp", size_bytes: buf.length, description, provenance: "customer_reported" });
}
const QC = ["Appliance powers on and runs a full test cycle", "Reported symptom no longer occurs", "No leaks, unusual noise or burning smell", "Electrical connections and earthing checked", "Work area cleaned and customer briefed"];
async function complete(r, applianceId, tech, techName, days, log_, rating, comment) {
  await db.from("repair_requests").update({ assigned_technician_id: tech, scheduled_at: daysAgo(days + 0.2, 10) }).eq("id", r.id);
  for (const s of ["assigned", "under_investigation", "repair_in_progress", "awaiting_quality_check"]) await db.from("repair_requests").update({ status: s, updated_by: tech }).eq("id", r.id);
  await db.from("repair_requests").update({ status: "completed_verified", completed_at: daysAgo(days, 15), updated_by: tech }).eq("id", r.id);
  for (const [kind, text] of log_) await db.from("repair_work_log").insert({ repair_id: r.id, author_id: tech, kind, text, provenance: ["root_cause", "action", "part"].includes(kind) ? "technician_confirmed" : "technician_observed", created_at: daysAgo(days, 13) });
  await db.from("quality_checks").insert(QC.map((c) => ({ repair_id: r.id, check_name: c, passed: true, confirmed_by: tech, confirmed_at: daysAgo(days, 15) })));
  const root = log_.find((l) => l[0] === "root_cause")[1], act = log_.filter((l) => l[0] === "action").map((l) => l[1]).join("; ");
  await db.from("passport_events").insert([
    { appliance_id: applianceId, repair_id: r.id, event_type: "repaired", summary: `Verified repair ${r.code} by ${techName}. Root cause: ${root}. Work: ${act}`, provenance: "technician_confirmed", actor_id: tech, created_at: daysAgo(days, 15) },
    { appliance_id: applianceId, repair_id: r.id, event_type: "verified", summary: "5/5 quality checks passed", provenance: "technician_confirmed", actor_id: tech, created_at: daysAgo(days, 15) },
  ]);
  if (rating) await db.from("repair_reviews").insert({ repair_id: r.id, customer_id: (await db.from("repair_requests").select("customer_id").eq("id", r.id).single()).data.customer_id, rating, comment, created_at: daysAgo(days - 0.3) });
  for (const t of ["repair_status_history", "ai_messages", "ai_investigations", "ai_model_runs", "ai_conversations"]) await db.from(t).update({ created_at: daysAgo(days + 0.5, 9) }).eq("repair_id", r.id);
  await db.from("repair_requests").update({ created_at: daysAgo(days + 0.5, 9) }).eq("id", r.id);
  await db.from("passport_events").update({ created_at: daysAgo(days + 0.5, 9) }).eq("repair_id", r.id).in("event_type", ["repair_reported", "ai_investigation", "case_brief"]);
}

const cookie1 = await login("customer.demo@repairops.test");
const cookie2 = await login("customer2.demo@repairops.test");
const mw = await appliance(custId, "microwave", "Samsung", "MC28A5013AK", "Kitchen Microwave", 2023, 2025);
const tv2 = await appliance(c2, "television", "LG", "43UR7550PSC", "Bedroom TV", 2023, 2025);
const ro2 = await appliance(c2, "water_purifier", "Aquaguard", "Aura RO+UV", "Kitchen RO", 2022, 2024);
const wm2 = await appliance(c2, "washing_machine", "Bosch", "WAJ2416WIN", "Bosch Washer", 2021, 2024);

// Today's assigned job (Ananya's microwave)
const mwR = await aiRepair(cookie1, mw, "Microwave not heating", "My Samsung microwave turns on, the plate rotates and the light is on, but the food does not get hot at all.", ["It started yesterday. There was a buzzing sound before it stopped heating.", "No burning smell. I have not opened it."]);
await evidence(mwR.id, custId, "microwave", "Customer photo: microwave runs but does not heat");
const today = new Date(); today.setHours(16, 30, 0, 0);
await db.from("repair_requests").update({ assigned_technician_id: T.ravi, status: "assigned", updated_by: T.ravi, scheduled_at: today.toISOString(), visit_address: "Flat 402, Lakeview Residency, Madhapur (demo)" }).eq("id", mwR.id);
await db.from("notifications").insert({ user_id: T.ravi, type: "assignment", title: `New job ${mwR.code}`, body: "Microwave not heating — today 4:30 PM, Madhapur.", link: `/technician/jobs/${mwR.id}` });

// Kiran's washer — open in the queue (ready for technician) with evidence
const wmR = await aiRepair(cookie2, wm2, "Washing machine leaking water", "Water is leaking from the bottom front of my Bosch washing machine during the wash cycle.", ["It leaks only when the drum is filling and washing.", "The floor gets wet within ten minutes. No error code."]);
await evidence(wmR.id, c2, "washing_machine", "Customer photo: water pooling at the front of the machine");

// Completed history for Ravi
const roR = await aiRepair(cookie2, ro2, "RO purifier leaking", "My Aquaguard RO purifier is leaking water from the bottom and the output flow is very slow.", ["It has been three days. The tank fills very slowly.", "The filter was last changed more than a year ago."]);
await complete(roR, ro2, T.ravi, "Ravi Kumar", 3, [["observation", "Sediment and carbon filters clogged; housing O-ring cracked."], ["root_cause", "Cracked filter housing O-ring and overdue filter replacement"], ["action", "Replaced O-ring, sediment and carbon filters; flushed membrane"], ["part", "Sediment + carbon filter kit; housing O-ring"], ["test", "No leak after 30 min; output flow restored to normal"]], 4, "Quick fix, leak is gone. Water tastes better too.");
const tvR = await aiRepair(cookie2, tv2, "TV no picture, sound works", "My LG TV has sound but the screen stays black. The standby light is on.", ["It happened suddenly after a power cut.", "I can hear channels changing but there is no picture."]);
await complete(tvR, tv2, T.ravi, "Ravi Kumar", 15, [["test", "Flashlight test shows faint image — backlight failure."], ["root_cause", "Two failed LED backlight strips after a power surge"], ["action", "Replaced LED backlight strip set and checked power board output"], ["part", "LED backlight strip set (LG 43-inch)"]], 5, "Very professional. TV works like new.");
log("extra jobs ready");
console.log("TECH EXTRA READY");
