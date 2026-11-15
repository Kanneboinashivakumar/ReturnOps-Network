"use server";
import { revalidatePath } from "next/cache";
import { requireRole, supabaseAdmin } from "@/lib/supabase/server";
import { notify } from "@/lib/ai/investigation";

type Result = { error?: string; ok?: string };
const OPEN = ["assigned", "under_investigation", "awaiting_expert", "awaiting_parts", "repair_in_progress", "awaiting_quality_check"];

/** Reserve stock for one of my open jobs. Optimistic concurrency on reserved_qty prevents over-reservation. */
export async function reservePart(itemId: string, repairId: string, qty: number): Promise<Result> {
  const s = await requireRole("technician");
  if (!Number.isInteger(qty) || qty < 1 || qty > 20) return { error: "Choose a quantity between 1 and 20." };
  const { data: r } = await s.sb.from("repair_requests").select("id, code, status, assigned_technician_id, institution_id").eq("id", repairId).maybeSingle();
  if (!r || r.assigned_technician_id !== s.user.id || !OPEN.includes(r.status)) return { error: "Pick one of your open jobs." };
  const { data: item } = await s.sb.from("inventory_items").select("id, sku, name, stock_qty, reserved_qty, institution_id").eq("id", itemId).maybeSingle();
  if (!item || item.institution_id !== s.profile.institution_id) return { error: "Part not found." };
  const db = supabaseAdmin();
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: cur } = await db.from("inventory_items").select("stock_qty, reserved_qty").eq("id", itemId).single();
    if (!cur || cur.stock_qty - cur.reserved_qty < qty) return { error: `Only ${Math.max(0, (cur?.stock_qty ?? 0) - (cur?.reserved_qty ?? 0))} available.` };
    const { data: ok } = await db.from("inventory_items").update({ reserved_qty: cur.reserved_qty + qty }).eq("id", itemId).eq("reserved_qty", cur.reserved_qty).select("id").maybeSingle();
    if (!ok) continue; // someone else reserved in between; re-read
    await db.from("repair_parts").insert({ repair_id: repairId, item_id: itemId, qty, technician_id: s.user.id });
    await db.from("repair_work_log").insert({ repair_id: repairId, author_id: s.user.id, kind: "part", text: `Reserved: ${item.name} x${qty} (${item.sku})`, provenance: "technician_observed" });
    const { data: admins } = await db.from("profiles").select("id").eq("institution_id", r.institution_id).eq("role", "admin");
    for (const a of admins ?? []) await notify(a.id, "system", `Part reserved for ${r.code}`, `${s.profile.full_name}: ${item.name} x${qty}`, `/admin/requests/${repairId}`);
    revalidatePath("/technician/parts");
    return { ok: `Reserved ${item.name} x${qty} for ${r.code}` };
  }
  return { error: "Stock changed while reserving. Please try again." };
}

/** used: consume stock; released: return reservation. */
export async function settleReservation(reservationId: string, to: "used" | "released"): Promise<Result> {
  const s = await requireRole("technician");
  const db = supabaseAdmin();
  const { data: rp } = await db.from("repair_parts").select("id, qty, status, item_id, technician_id, repair_id").eq("id", reservationId).maybeSingle();
  if (!rp || rp.technician_id !== s.user.id) return { error: "Reservation not found." };
  const { data: moved } = await db.from("repair_parts").update({ status: to }).eq("id", rp.id).eq("status", "reserved").select("id").maybeSingle();
  if (!moved) return { error: "This reservation was already settled." };
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: cur } = await db.from("inventory_items").select("stock_qty, reserved_qty, name").eq("id", rp.item_id).single();
    const next = { reserved_qty: Math.max(0, cur!.reserved_qty - rp.qty), ...(to === "used" ? { stock_qty: Math.max(0, cur!.stock_qty - rp.qty) } : {}) };
    const { data: ok } = await db.from("inventory_items").update(next).eq("id", rp.item_id).eq("reserved_qty", cur!.reserved_qty).select("id").maybeSingle();
    if (!ok) continue;
    await db.from("repair_work_log").insert({ repair_id: rp.repair_id, author_id: s.user.id, kind: "part", text: `${to === "used" ? "Used" : "Released"}: ${cur!.name} x${rp.qty}`, provenance: to === "used" ? "technician_confirmed" : "technician_observed" });
    revalidatePath("/technician/parts");
    return { ok: to === "used" ? "Marked as used" : "Reservation released" };
  }
  return { error: "Stock changed meanwhile. Please try again." };
}
