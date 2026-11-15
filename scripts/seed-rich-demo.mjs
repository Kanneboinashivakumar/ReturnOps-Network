// Realistic DEMO dataset (synthetic identities, *.demo@repairops.test). AI content is produced by the REAL
// pipeline (Gemini reasoning + Timbre speech) through the running app — nothing AI-related is hardcoded.
// Usage: npm run dev (running), then: node --env-file=.env.local scripts/seed-rich-demo.mjs [baseUrl]
import { createClient } from "@supabase/supabase-js";

const BASE = process.argv[2] || "http://localhost:3000";
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ref = new URL(URL_).hostname.split(".")[0];
const PW = process.env.DEMO_PASSWORD || "RepairOps#Demo2026";
const db = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const log = (...a) => console.log("•", ...a);
const daysAgo = (d, h = 10) => { const t = new Date(Date.now() - d * 864e5); t.setHours(h, 15, 0, 0); return t.toISOString(); };

async function login(email) {
  const sb = createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.signInWithPassword({ email, password: PW });
  if (error) throw error;
  return { sb, id: data.user.id, cookie: `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(data.session)).toString("base64url")}` };
}
async function post(cookie, path, body) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(BASE + path, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return j;
    if (!j?.error?.retryable) throw new Error(`${path}: ${JSON.stringify(j)}`);
    log("retrying", path, j.error.code); await new Promise((s) => setTimeout(s, 4000));
    body = body.text ? { ...body, text: undefined } : body; // retry reasoning on the saved message
  }
  throw new Error(`${path} failed after retries`);
}

// ---- users (synthetic) ----
const { data: inst } = await db.from("institutions").select("id").eq("is_default", true).single();
const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
async function ensureUser(email, meta) {
  let u = list.users.find((x) => x.email === email);
  if (!u) u = (await db.auth.admin.createUser({ email, password: PW, email_confirm: true, user_metadata: meta })).data.user;
  await db.from("profiles").update({ full_name: meta.full_name, phone: meta.phone, city: "Hyderabad", address: meta.address ?? null, preferred_language: meta.preferred_language ?? "en-IN" }).eq("id", u.id);
  return u.id;
}
const custId = await ensureUser("customer.demo@repairops.test", { full_name: "Ananya Reddy", role: "customer", phone: "+91 90000 00001", address: "Flat 402, Lakeview Residency, Madhapur (demo)", preferred_language: "te-IN" });
const techId = await ensureUser("technician.demo@repairops.test", { full_name: "Ravi Kumar", role: "technician", phone: "+91 90000 00002" });
const tech2Id = await ensureUser("technician2.demo@repairops.test", { full_name: "Arjun Rao", role: "technician", phone: "+91 90000 00003" });
const adminId = await ensureUser("admin.demo@repairops.test", { full_name: "Meera Iyer", role: "admin", phone: "+91 90000 00004", institution_name: "RepairOps Demo Service Centre" });
await db.from("profiles").update({ institution_id: inst.id }).in("id", [techId, tech2Id, adminId]);
await db.from("institutions").update({ name: "RepairOps Hyderabad Service Centre (demo)" }).eq("id", inst.id);
log("users ready");

// ---- appliances ----
const A = [
  ["washing_machine", "LG", "FHM1207SDW", "Home Washer", "Utility area", "7 kg", 2023, 32990, "Croma, Madhapur", 2027],
  ["refrigerator", "Samsung", "RS76CG8003S9", "Kitchen Fridge", "Kitchen", "653 L", 2022, 89990, "Reliance Digital", 2025],
  ["air_conditioner", "Daikin", "FTKF50UV16", "Bedroom AC", "Master bedroom", "1.5 ton", 2024, 46490, "Vijay Sales", 2029],
  ["water_purifier", "Kent", "Grand Plus", "Kitchen RO", "Kitchen", "8 L", 2023, 17500, "Amazon", 2025],
  ["television", "Sony", "KD-55X75L", "Living Room TV", "Living room", "55 inch", 2024, 64990, "Sony Center", 2026],
];
const apps = {};
for (const [category, brand, model, nickname, location, capacity, yr, price, retailer, wy] of A) {
  const { data } = await db.from("appliances").insert({ owner_id: custId, category, brand, model, nickname, location, capacity, purchase_date: `${yr}-03-14`, purchase_price: price, retailer, warranty_provider: `${brand} India`, warranty_type: wy > 2026 ? "Extended" : "Standard", warranty_expiry: `${wy}-03-14`, serial_number: `DEMO-${brand.toUpperCase()}-${yr}`, created_at: daysAgo(40) }).select("id").single();
  apps[category] = data.id;
  await db.from("passport_events").insert({ appliance_id: data.id, event_type: "registered", summary: `Appliance registered: ${brand} ${model}`, provenance: "customer_reported", actor_id: custId, created_at: daysAgo(40) });
}
log("appliances ready");

// ---- repairs through the real AI pipeline ----
const cust = await login("customer.demo@repairops.test");
async function aiRepair(applianceId, title, description, language, answers) {
  const r = await post(cust.cookie, "/api/repairs", { applianceId, title, description, inputMode: "text", language, urgency: "normal", idempotencyKey: crypto.randomUUID() });
  let t = await post(cust.cookie, `/api/repairs/${r.id}/turn`, {});
  for (const a of answers) { if (t.done) break; t = await post(cust.cookie, `/api/repairs/${r.id}/turn`, { text: a, inputMode: "text" }); }
  if (!t.done) await post(cust.cookie, `/api/repairs/${r.id}/turn`, { finish: true });
  log("AI intake done", r.code, title);
  return r;
}

// A) Refrigerator — completed & verified 8 days ago
const fridge = await aiRepair(apps.refrigerator, "Not cooling properly", "My Samsung fridge is not cooling properly. The freezer is fine but the fridge section is warm and there is ice on the back wall.", "en-IN",
  ["It started about four days ago. The fridge fan sound is very low.", "No error code on the display. Food is spoiling in the bottom shelf."]);
const steps = [["assigned", 9.0], ["under_investigation", 8.9], ["repair_in_progress", 8.8], ["awaiting_quality_check", 8.75], ["completed_verified", 8.7]];
await db.from("repair_requests").update({ assigned_technician_id: techId, scheduled_at: daysAgo(9, 11), visit_address: "Flat 402, Lakeview Residency, Madhapur (demo)" }).eq("id", fridge.id);
for (const [s, d] of steps) await db.from("repair_requests").update({ status: s, updated_by: techId, ...(s === "completed_verified" ? { completed_at: daysAgo(d, 15) } : {}) }).eq("id", fridge.id);
const wl = [["observation", "Evaporator coil fully iced over; evaporator fan running at low speed."], ["test", "Defrost heater resistance: open circuit (expected ~30 Ω)."], ["root_cause", "Failed defrost heater causing evaporator ice build-up and blocked airflow to the fridge section"], ["action", "Replaced defrost heater, manually defrosted evaporator, cleaned drain line"], ["part", "Defrost heater assembly (Samsung OEM)"], ["test", "Fridge section reached 4 °C within 3 hours; airflow normal."]];
for (const [kind, text] of wl) await db.from("repair_work_log").insert({ repair_id: fridge.id, author_id: techId, kind, text, provenance: ["root_cause", "action", "part"].includes(kind) ? "technician_confirmed" : "technician_observed", created_at: daysAgo(8.8, 12) });
const QC = ["Appliance powers on and runs a full test cycle", "Reported symptom no longer occurs", "No leaks, unusual noise or burning smell", "Electrical connections and earthing checked", "Work area cleaned and customer briefed"];
await db.from("quality_checks").insert(QC.map((c) => ({ repair_id: fridge.id, check_name: c, passed: true, confirmed_by: techId, confirmed_at: daysAgo(8.7, 15) })));
await db.from("passport_events").insert([
  { appliance_id: apps.refrigerator, repair_id: fridge.id, event_type: "assigned", summary: `Technician Ravi Kumar assigned to ${fridge.code}`, provenance: "system_event", actor_id: adminId, created_at: daysAgo(9, 10) },
  { appliance_id: apps.refrigerator, repair_id: fridge.id, event_type: "repaired", summary: `Verified repair ${fridge.code} by Ravi Kumar. Root cause: failed defrost heater causing evaporator ice build-up. Work: replaced defrost heater, defrosted evaporator, cleaned drain line. Parts: defrost heater assembly (Samsung OEM)`, provenance: "technician_confirmed", actor_id: techId, created_at: daysAgo(8.7, 15) },
  { appliance_id: apps.refrigerator, repair_id: fridge.id, event_type: "verified", summary: "5/5 quality checks passed", provenance: "technician_confirmed", actor_id: techId, created_at: daysAgo(8.7, 15) },
]);
await db.from("repair_reviews").insert({ repair_id: fridge.id, customer_id: custId, rating: 5, comment: "Ravi explained the problem clearly and the fridge is cooling perfectly now.", created_at: daysAgo(8.5) });
// backdate everything for this repair
for (const t of ["repair_status_history", "ai_messages", "ai_investigations", "ai_model_runs", "ai_conversations"]) await db.from(t).update({ created_at: daysAgo(9.2, 9) }).eq("repair_id", fridge.id);
await db.from("repair_requests").update({ created_at: daysAgo(9.2, 9) }).eq("id", fridge.id);
const { data: hist } = await db.from("repair_status_history").select("id").eq("repair_id", fridge.id).order("id");
const times = [9.2, 9.15, 9.0, 8.9, 8.8, 8.75, 8.7];
for (let i = 0; i < hist.length; i++) await db.from("repair_status_history").update({ created_at: daysAgo(times[Math.min(i, times.length - 1)], 10 + i) }).eq("id", hist[i].id);
await db.from("passport_events").update({ created_at: daysAgo(9.2, 9) }).eq("repair_id", fridge.id).in("event_type", ["repair_reported", "ai_investigation", "case_brief"]);
log("fridge repair completed & verified");

// B) AC — reported in Telugu, assigned, visit tomorrow
const ac = await aiRepair(apps.air_conditioner, "AC low cooling, water dripping", "నా ఏసీ సరిగ్గా చల్లబడటం లేదు, ఇండోర్ యూనిట్ నుండి నీరు కారుతోంది.", "te-IN",
  ["రెండు రోజుల నుండి ఇలా ఉంది. రిమోట్‌లో 18 డిగ్రీలు పెట్టాను.", "ఎర్రర్ కోడ్ ఏమీ లేదు. బయటి యూనిట్ నడుస్తోంది."]);
const tomorrow = new Date(Date.now() + 864e5); tomorrow.setHours(10, 30, 0, 0);
await db.from("repair_requests").update({ assigned_technician_id: techId, status: "assigned", updated_by: adminId, scheduled_at: tomorrow.toISOString(), visit_address: "Flat 402, Lakeview Residency, Madhapur (demo)" }).eq("id", ac.id);
await db.from("passport_events").insert({ appliance_id: apps.air_conditioner, repair_id: ac.id, event_type: "assigned", summary: `Technician Ravi Kumar assigned to ${ac.code}`, provenance: "system_event", actor_id: adminId });
await db.from("notifications").insert([
  { user_id: custId, type: "assignment", title: `Technician assigned for ${ac.code}`, body: "Ravi Kumar will visit tomorrow at 10:30 AM.", link: `/customer/repairs/${ac.id}` },
  { user_id: techId, type: "assignment", title: `New job ${ac.code}`, body: "Assigned by Meera Iyer — visit tomorrow 10:30 AM.", link: `/technician/jobs/${ac.id}` },
]);
log("AC repair assigned");
console.log("RICH DEMO READY. Washing machine left untouched for the live voice demo.");
