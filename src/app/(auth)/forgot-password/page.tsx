"use client";
import Link from "next/link";
import { useState } from "react";
import { Loader2, Mail, Mic, Zap, Clock } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const email = String(new FormData(e.currentTarget).get("email"));
    const { error } = await supabaseBrowser().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    // Same message whether or not the account exists (no account enumeration).
    setMsg(error && !/rate/i.test(error.message) ? { error: error.message } : error ? { error: "Too many requests. Please wait a minute and try again." } : { ok: "If an account exists for this email, a reset link has been sent." });
  }
  return (
    <AuthShell title="Reset your" highlight="Password" subtitle="We'll email you a secure link to choose a new password."
      features={[[Mic, "Voice or Text", "Reporting"], [Zap, "AI Diagnosis", "& Guidance"], [Clock, "Repair History", "& Service Tracking"]]}>
      <h2 className="text-4xl font-extrabold">Forgot Password?</h2>
      <p className="mt-2 text-lg text-muted">Enter the email you signed up with.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div>
          <label className="label text-base font-semibold" htmlFor="email">Email Address</label>
          <div className="relative"><Mail className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted" />
            <input id="email" name="email" type="email" required autoComplete="email" className="input py-3.5 pl-12" placeholder="Enter your email" /></div>
        </div>
        {msg?.error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{msg.error}</p>}
        {msg?.ok && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg.ok}</p>}
        <button className="btn w-full rounded-xl bg-violet-brand py-4 text-base text-white hover:bg-plum-600" disabled={busy}>{busy && <Loader2 className="h-5 w-5 animate-spin" />} Send Reset Link</button>
      </form>
      <p className="mt-8 text-center text-muted">Remembered it? <Link href="/login" className="font-bold text-violet-brand hover:underline">Sign In</Link></p>
    </AuthShell>
  );
}
