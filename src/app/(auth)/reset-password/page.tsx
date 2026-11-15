"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, Mic, Zap, Clock } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { PasswordInput } from "@/components/password-input";
import { supabaseBrowser } from "@/lib/supabase/client";

// Landing page of the emailed reset link. Supabase puts a recovery session in the URL; we then set a new password.
export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const sb = supabaseBrowser();
    const code = new URL(window.location.href).searchParams.get("code");
    (code ? sb.auth.exchangeCodeForSession(code) : sb.auth.getSession()).then(({ data, error }) => {
      if (error || !data.session) setError("This reset link is invalid or has expired. Request a new one.");
      else setReady(true);
    });
  }, []);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("confirm")) return setError("Passwords do not match.");
    setBusy(true);
    const sb = supabaseBrowser();
    const { error } = await sb.auth.updateUser({ password: String(f.get("password")) });
    if (error) { setBusy(false); return setError(error.message); }
    await sb.auth.signOut();
    router.push("/login?reset=1");
  }
  return (
    <AuthShell title="Choose a new" highlight="Password" subtitle="Use at least 8 characters."
      features={[[Mic, "Voice or Text", "Reporting"], [Zap, "AI Diagnosis", "& Guidance"], [Clock, "Repair History", "& Service Tracking"]]}>
      <h2 className="text-4xl font-extrabold">Set New Password</h2>
      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div><label className="label text-base font-semibold" htmlFor="password">New Password</label><PasswordInput id="password" name="password" required minLength={8} autoComplete="new-password" placeholder="Create a password" disabled={!ready} /></div>
        <div><label className="label text-base font-semibold" htmlFor="confirm">Confirm Password</label><PasswordInput id="confirm" name="confirm" required minLength={8} autoComplete="new-password" placeholder="Re-enter your password" disabled={!ready} /></div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button className="btn w-full rounded-xl bg-violet-brand py-4 text-base text-white hover:bg-plum-600" disabled={busy || !ready}>{busy && <Loader2 className="h-5 w-5 animate-spin" />} Update Password</button>
      </form>
    </AuthShell>
  );
}
