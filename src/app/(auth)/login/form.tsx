"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { PasswordInput } from "@/components/password-input";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const sb = supabaseBrowser();
    const { data, error } = await sb.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
    if (error || !data.user) {
      setBusy(false);
      return setError(error?.message === "Invalid login credentials" ? "Email or password is incorrect." : error?.message === "Email not confirmed" ? "Please confirm your email first — check your inbox." : error?.message ?? "Sign in failed.");
    }
    const { data: p } = await sb.from("profiles").select("role").eq("id", data.user.id).single();
    const home = p?.role === "technician" ? "/technician" : p?.role === "admin" ? "/admin" : p?.role === "expert" ? "/expert" : "/customer";
    router.push(next && next.startsWith(home) ? next : home);
    router.refresh();
  }

  return (
    <>
      <h2 className="text-4xl font-extrabold">Welcome Back</h2>
      <p className="mt-2 text-lg text-muted">Sign in to continue to RepairOps Network.</p>
      {params.get("reset") && <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Password updated. Please sign in.</p>}
      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div>
          <label className="label text-base font-semibold" htmlFor="email">Email Address</label>
          <div className="relative"><Mail className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted" />
            <input id="email" name="email" type="email" required autoComplete="email" className="input py-3.5 pl-12" placeholder="Enter your email" /></div>
        </div>
        <div>
          <label className="label text-base font-semibold" htmlFor="password">Password</label>
          <PasswordInput id="password" name="password" required minLength={6} autoComplete="current-password" placeholder="Enter your password" />
          <div className="mt-2 text-right"><Link href="/forgot-password" className="text-sm font-semibold text-violet-brand hover:underline">Forgot Password?</Link></div>
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button className="btn w-full rounded-xl bg-violet-brand py-4 text-base text-white hover:bg-plum-600" disabled={busy}>{busy && <Loader2 className="h-5 w-5 animate-spin" />} Sign In</button>
      </form>
      <p className="mt-8 text-center text-muted">Don&apos;t have an account? <Link href="/signup" className="font-bold text-violet-brand hover:underline">Sign Up</Link></p>
    </>
  );
}
