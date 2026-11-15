// Deletes all data owned by the DEMO accounts (repairs, appliances, notifications, tickets, audio) so a demo
// video can start from a clean state. Only touches *.demo@repairops.test users.
// Usage: node --env-file=.env.local scripts/reset-demo.mjs
import { createClient } from "@supabase/supabase-js";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data: users } = await db.from("profiles").select("id, email").like("email", "%.demo@repairops.test");
const ids = users.map((u) => u.id);
const { data: reps } = await db.from("repair_requests").select("id").in("customer_id", ids);
const rids = reps.map((r) => r.id);
if (rids.length) {
  await db.from("passport_events").delete().in("repair_id", rids);
  await db.from("ai_model_runs").delete().in("repair_id", rids);
  await db.from("repair_requests").delete().in("id", rids); // cascades to AI/conversation/work log/checks/reviews
}
await db.from("passport_events").delete().in("actor_id", ids);
await db.from("appliances").delete().in("owner_id", ids);
await db.from("notifications").delete().in("user_id", ids);
await db.from("support_tickets").delete().in("user_id", ids);
for (const bucket of ["audio", "documents"]) {
  for (const id of ids) {
    const { data: dirs } = await db.storage.from(bucket).list(id);
    for (const d of dirs ?? []) {
      const { data: files } = await db.storage.from(bucket).list(`${id}/${d.name}`);
      if (files?.length) await db.storage.from(bucket).remove(files.map((f) => `${id}/${d.name}/${f.name}`));
    }
  }
}
console.log(`Reset ${rids.length} repairs for ${users.map((u) => u.email).join(", ")}`);
