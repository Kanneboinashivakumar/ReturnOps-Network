import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/** User-scoped client: every query runs under the signed-in user's RLS policies. */
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(URL, ANON, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // called from a Server Component; proxy.ts refreshes the session instead
        }
      },
    },
  });
}

/** Service-role client. Server-only; use ONLY after an explicit authorization check. */
export function supabaseAdmin() {
  return createAdmin(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type Profile = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: "customer" | "technician" | "expert" | "admin";
  institution_id: string | null;
  preferred_language: string;
  address: string | null;
  city: string | null;
  notify_email: boolean;
  notify_push: boolean;
  voice_replies: boolean;
  avatar_url: string | null;
  specialty: string | null;
  years_experience: number | null;
  service_area: string | null;
  created_at: string;
};

/** Returns session user + profile, or null. */
// cache(): layout + page + helpers share one auth lookup per request instead of repeating it.
export const getSession = cache(async function getSession() {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await sb.from("profiles").select("*").eq("id", data.user.id).single<Profile>();
  if (!profile) return null;
  return { sb, user: data.user, profile };
});

/** For pages: require a role or redirect. */
export async function requireRole(role: Profile["role"]) {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.profile.role !== role) redirect(homeFor(s.profile.role));
  return s;
}

export function homeFor(role: Profile["role"]) {
  return role === "customer" ? "/customer" : role === "technician" ? "/technician" : role === "admin" ? "/admin" : "/expert";
}
