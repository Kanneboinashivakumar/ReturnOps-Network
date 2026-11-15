// Creates clearly-labelled DEMO accounts (synthetic identities). Idempotent.
// Usage: node --env-file=.env.local scripts/seed-demo.mjs
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const PASSWORD = process.env.DEMO_PASSWORD || "RepairOps#Demo2026";
const USERS = [
  { email: "customer.demo@repairops.test", full_name: "Demo Customer", role: "customer", preferred_language: "en-IN" },
  { email: "technician.demo@repairops.test", full_name: "Demo Technician", role: "technician", preferred_language: "en-IN" },
  { email: "admin.demo@repairops.test", full_name: "Demo Admin", role: "admin", institution_name: "RepairOps Demo Service Centre" },
];

const { data: inst } = await db.from("institutions").select("id").eq("is_default", true).single();
const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });

for (const u of USERS) {
  let user = list.users.find((x) => x.email === u.email);
  if (!user) {
    const { data, error } = await db.auth.admin.createUser({ email: u.email, password: PASSWORD, email_confirm: true, user_metadata: u });
    if (error) throw error;
    user = data.user;
    console.log("created", u.email);
  } else console.log("exists ", u.email);
  if (u.role === "admin") {
    // Demo admin manages the default institution (drop the auto-created one if empty).
    const { data: p } = await db.from("profiles").select("institution_id").eq("id", user.id).single();
    if (p.institution_id !== inst.id) {
      await db.from("profiles").update({ institution_id: inst.id }).eq("id", user.id);
      await db.from("institutions").delete().eq("id", p.institution_id);
    }
  }
}
console.log("Demo password:", PASSWORD);
