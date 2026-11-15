"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, User, Mail, Phone, Wrench, Building2, Languages } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { LANGUAGES } from "@/lib/languages";
import { PasswordInput } from "@/components/password-input";

const ROLES = [
  { value: "customer", label: "Customer", icon: User },
  { value: "technician", label: "Technician", icon: Wrench },
  { value: "admin", label: "Institution", icon: Building2 },
] as const;

// Create account (REF-012) + workspace selection (REF-014 condensed into a segmented control).
export function SignupForm() {
  const router = useRouter();
  const [role, setRole] = useState<(typeof ROLES)[number]["value"]>("customer");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null); setInfo(null);
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("confirm")) return setError("Passwords do not match.");
    setBusy(true);
    const { data, error } = await supabaseBrowser().auth.signUp({
      email: String(f.get("email")),
      password: String(f.get("password")),
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: String(f.get("name")).trim(),
          phone: String(f.get("phone") ?? "").trim() || null,
          role,
          preferred_language: String(f.get("language")),
          institution_name: String(f.get("institution") ?? "").trim() || null,
        },
      },
    });
    setBusy(false);
    if (error) return setError(error.message);
    if (!data.session) return setInfo("Account created! Check your email to confirm it, then sign in.");
    router.push(role === "customer" ? "/customer" : role === "technician" ? "/technician" : "/admin");
    router.refresh();
  }

  const iconInput = (Icon: typeof User, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="relative"><Icon className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted" /><input {...props} className="input py-3 pl-12" /></div>
  );

  return (
    <>
      <h2 className="text-4xl font-extrabold">Create an Account</h2>
      <p className="mt-2 text-lg text-muted">Get started with RepairOps Network in just a few steps.</p>
      <div role="radiogroup" aria-label="I am a" className="mt-6 grid grid-cols-3 gap-1 rounded-xl border border-lilac-200 bg-lilac-50 p-1">
        {ROLES.map((r) => (
          <button key={r.value} type="button" role="radio" aria-checked={role === r.value} onClick={() => setRole(r.value)}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${role === r.value ? "border border-violet-brand bg-lilac-100 text-violet-brand" : "text-muted hover:text-ink"}`}>
            <r.icon className="h-4 w-4" /> {r.label}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="mt-5 space-y-4">
        <div><label className="label font-semibold" htmlFor="name">Full Name</label>{iconInput(User, { id: "name", name: "name", required: true, minLength: 2, autoComplete: "name", placeholder: "Enter your full name" })}</div>
        {role === "admin" && <div><label className="label font-semibold" htmlFor="institution">Institution / Service Centre</label>{iconInput(Building2, { id: "institution", name: "institution", required: true, placeholder: "Enter institution name" })}</div>}
        <div><label className="label font-semibold" htmlFor="email">Email Address</label>{iconInput(Mail, { id: "email", name: "email", type: "email", required: true, autoComplete: "email", placeholder: "Enter your email" })}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label font-semibold" htmlFor="phone">Mobile Number</label>{iconInput(Phone, { id: "phone", name: "phone", type: "tel", pattern: "[0-9+\\- ]{7,15}", autoComplete: "tel", placeholder: "Enter your mobile number" })}</div>
          <div><label className="label font-semibold" htmlFor="language">Preferred Language</label>
            <div className="relative"><Languages className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted" />
              <select id="language" name="language" defaultValue="en-IN" className="input py-3 pl-12">
                {LANGUAGES.filter((l) => l.status === "verified").map((l) => <option key={l.code} value={l.code}>{l.label} ({l.native})</option>)}
              </select></div></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label font-semibold" htmlFor="password">Password</label><PasswordInput id="password" name="password" required minLength={8} autoComplete="new-password" placeholder="Create a password" /></div>
          <div><label className="label font-semibold" htmlFor="confirm">Confirm Password</label><PasswordInput id="confirm" name="confirm" required minLength={8} autoComplete="new-password" placeholder="Re-enter your password" /></div>
        </div>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" required className="h-5 w-5 rounded accent-violet-brand" />
          <span>I agree to the <Link href="/terms" target="_blank" className="font-semibold text-violet-brand hover:underline">Terms of Service</Link> and <Link href="/terms#privacy" target="_blank" className="font-semibold text-violet-brand hover:underline">Privacy Policy</Link>.</span>
        </label>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {info && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{info}</p>}
        <button className="btn w-full rounded-xl bg-violet-brand py-4 text-base text-white hover:bg-plum-600" disabled={busy}>{busy && <Loader2 className="h-5 w-5 animate-spin" />} Create Account</button>
      </form>
      <p className="mt-6 text-center text-muted">Already have an account? <Link href="/login" className="font-bold text-violet-brand hover:underline">Sign In</Link></p>
    </>
  );
}
