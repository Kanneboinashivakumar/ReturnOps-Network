// Idempotent DEMO seed: expert account, service-centre inventory, one expert consultation on the AC repair.
// Usage: node --env-file=.env.local scripts/seed-parts-experts.mjs   (requires migration 20261115000003)
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const PW = process.env.DEMO_PASSWORD || "RepairOps#Demo2026";
const { data: inst } = await db.from("institutions").select("id").eq("is_default", true).single();

// ---- expert (signup trigger only creates customer/technician/admin, so the role is set here) ----
const email = "expert.demo@repairops.test";
const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
let ex = list.users.find((u) => u.email === email);
if (!ex) ex = (await db.auth.admin.createUser({ email, password: PW, email_confirm: true, user_metadata: { full_name: "Dr. S. Reddy", role: "customer" } })).data.user;
await db.from("profiles").update({ role: "expert", full_name: "Dr. S. Reddy", institution_id: inst.id, specialty: "Senior Service Expert — washing machines & refrigeration", years_experience: 14, avatar_url: "/people/expert-reddy.png", phone: "+91 90000 00009" }).eq("id", ex.id);
console.log("expert ready");

// ---- inventory ----
const P = [
  ["WM-DP-001", "Drain pump motor", "washing_machine", "LG FHM/FHV series, Samsung WW70/80", 1850, 6, 2, "Main store"],
  ["WM-DG-002", "Door gasket (front load)", "washing_machine", "LG FHM1207, FHM1408", 1450, 2, 2, "Main store"],
  ["WM-BLT-003", "Drive belt 1270 J5", "washing_machine", "Samsung WW80T, Bosch WAJ24", 650, 9, 3, "Van stock"],
  ["WM-IV-004", "Water inlet valve (dual)", "washing_machine", "Universal 180° dual valve", 780, 0, 2, "Main store"],
  ["RF-DH-010", "Defrost heater assembly", "refrigerator", "Samsung RS76/RT34 series", 1250, 3, 2, "Main store"],
  ["RF-TH-011", "Thermostat (bimetal)", "refrigerator", "Samsung, LG frost-free", 420, 7, 3, "Van stock"],
  ["RF-SR-012", "Compressor start relay + OLP", "refrigerator", "LG, Whirlpool reciprocating", 560, 1, 2, "Main store"],
  ["AC-CAP-020", "Run capacitor 35+5 µF", "air_conditioner", "Daikin FTKF, Voltas 1.5T", 690, 8, 3, "Van stock"],
  ["AC-PCB-021", "Indoor unit PCB", "air_conditioner", "Daikin FTKF50UV16", 6200, 1, 1, "Main store"],
  ["AC-DRN-022", "Drain hose & tray kit", "air_conditioner", "Split AC universal", 350, 12, 4, "Van stock"],
  ["MW-MAG-030", "Magnetron 2M286", "microwave", "Samsung, LG 20–28 L solo/convection", 2400, 0, 1, "Main store"],
  ["MW-FUS-031", "HV fuse & diode set", "microwave", "Universal", 240, 10, 3, "Van stock"],
  ["RO-MEM-040", "RO membrane 80 GPD", "water_purifier", "Kent Grand, Aquaguard", 1650, 4, 2, "Main store"],
  ["RO-SED-041", "Sediment filter 10\"", "water_purifier", "Universal 10-inch", 180, 25, 6, "Van stock"],
  ["TV-HDMI-050", "HDMI/mainboard (55\")", "television", "Sony KD-55X75L", 7800, 1, 1, "Main store"],
  ["TV-REM-051", "Smart remote (voice)", "television", "Sony Bravia 2022–24", 1290, 5, 2, "Main store"],
];
const rows = P.map(([sku, name, category, compatible_models, unit_price, stock_qty, reorder_level, location]) => ({ institution_id: inst.id, sku, name, category, compatible_models, unit_price, stock_qty, reorder_level, location, photo: category }));
const { error: invErr } = await db.from("inventory_items").upsert(rows, { onConflict: "institution_id,sku", ignoreDuplicates: true });
if (invErr) throw invErr;
console.log(`inventory ready (${rows.length} SKUs)`);

// ---- consultation on the AC repair (RP with Daikin AC assigned to technician.demo) ----
const { data: tech } = await db.from("profiles").select("id").eq("email", "technician.demo@repairops.test").single();
const { data: ac } = await db.from("repair_requests").select("id, code, appliance:appliances!inner(category)").eq("assigned_technician_id", tech.id).eq("appliance.category", "air_conditioner").order("created_at", { ascending: false }).limit(1).maybeSingle();
if (!ac) { console.log("no AC repair found for technician.demo — run seed-rich-demo first; skipping consultation"); process.exit(0); }
const { data: existing } = await db.from("expert_consultations").select("id").eq("repair_id", ac.id).limit(1);
if (!existing?.length) {
  const q = "Daikin 1.5T split, low cooling and water dripping from the indoor unit. Customer set 18 °C. Before the visit: should I carry a capacitor or focus on drain/coil cleaning first?";
  const a = "Water dripping plus low cooling usually points to a choked drain line or a dirty/iced evaporator, not the capacitor. Check the filter and coil first, flush the drain tray, then measure the suction pressure. Carry a 35+5 µF capacitor only as a backup if the outdoor fan is sluggish.";
  const { data: c } = await db.from("expert_consultations").insert({ repair_id: ac.id, technician_id: tech.id, expert_id: ex.id, question: q, status: "answered" }).select("id").single();
  await db.from("expert_messages").insert([{ consultation_id: c.id, author_id: tech.id, text: q }, { consultation_id: c.id, author_id: ex.id, text: a }]);
  await db.from("repair_work_log").insert({ repair_id: ac.id, author_id: ex.id, kind: "expert_advice", text: a, provenance: "expert_advice" });
  console.log("consultation seeded on", ac.code);
} else console.log("consultation exists on", ac.code);
