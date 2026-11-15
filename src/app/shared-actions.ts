"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { LANGUAGE_CODES } from "@/lib/languages";

// Actions shared by every workspace (profile, password, notifications). RLS limits rows to the caller.
export type ActionState = { error?: string; ok?: string } | null;
const opt = (s: z.ZodType<string>) => s.optional().transform((v) => (v && v.trim() ? v.trim() : null));
async function requireAny() { const s = await getSession(); if (!s) redirect("/login"); return s; }

export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const { sb, user } = await requireAny();
  const P = z.object({
    full_name: z.string().trim().min(2).max(80),
    phone: opt(z.string().regex(/^[0-9+\- ]{7,15}$/, "Invalid phone").or(z.literal(""))),
    address: opt(z.string().max(200)),
    city: opt(z.string().max(60)),
    preferred_language: z.enum(LANGUAGE_CODES),
  });
  const r = P.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues.map((i) => i.message).join("; ") };
  const { error } = await sb.from("profiles").update({
    ...r.data,
    notify_email: form.get("notify_email") === "on",
    notify_push: form.get("notify_push") === "on",
    voice_replies: form.get("voice_replies") === "on",
  }).eq("id", user.id);
  if (error) return { error: "Could not save your profile." };
  revalidatePath("/", "layout");
  return { ok: "Profile saved" };
}

export async function changePassword(_: ActionState, form: FormData): Promise<ActionState> {
  const { sb } = await requireAny();
  const pw = String(form.get("password") ?? "");
  if (pw.length < 8) return { error: "Password must be at least 8 characters." };
  if (pw !== form.get("confirm")) return { error: "Passwords do not match." };
  const { error } = await sb.auth.updateUser({ password: pw });
  return error ? { error: error.message } : { ok: "Password updated" };
}

export async function markAllRead() {
  const { sb, user } = await requireAny();
  await sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  revalidatePath("/", "layout");
}

export async function markRead(id: string) {
  const { sb } = await requireAny();
  await sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/", "layout");
}
