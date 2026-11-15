"use client";
import { useActionState, useState } from "react";
import { Loader2, KeyRound, User, Mail, Phone, MapPin, Bell, Wrench, AudioLines, Globe, CheckCircle2, ShieldCheck, ChevronDown, Monitor } from "lucide-react";
import { updateProfile, changePassword, type ActionState } from "@/app/shared-actions";
import { LANGUAGES } from "@/lib/languages";
import type { Profile } from "@/lib/supabase/server";

function Msg({ s }: { s: ActionState }) {
  if (!s) return null;
  return s.error ? <p role="alert" className="text-sm text-red-600">{s.error}</p> : <p role="status" className="flex items-center gap-1 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" />{s.ok}</p>;
}

function Toggle({ name, defaultChecked, icon: Icon, title, text }: { name: string; defaultChecked: boolean; icon: typeof Bell; title: string; text: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-2.5">
      <Icon className="h-5 w-5 shrink-0 text-plum-600" />
      <span className="flex-1"><span className="block text-sm font-semibold">{title}</span><span className="text-xs text-muted">{text}</span></span>
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-lilac-300 transition peer-checked:bg-plum-600 peer-focus-visible:ring-2 peer-focus-visible:ring-plum-500 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}

const Card = ({ id, icon: Icon, title, text, action, children }: { id: string; icon: typeof Bell; title: string; text: string; action?: React.ReactNode; children: React.ReactNode }) => (
  <section id={id} className="card scroll-mt-24 p-5">
    <div className="mb-4 flex flex-wrap items-start gap-3">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-lilac-100"><Icon className="h-5 w-5 text-plum-600" /></span>
      <div className="flex-1"><h3 className="text-lg font-bold">{title}</h3><p className="text-sm text-muted">{text}</p></div>
      {action}
    </div>
    {children}
  </section>
);

/** Profile & Settings (REF-031 style): every field maps to a real profile column. */
export function ProfileForm({ profile, emailVerified, lastSignIn }: { profile: Profile; emailVerified: boolean; lastSignIn: string | null }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateProfile, null);
  const field = (id: string, label: string, Icon: typeof User, props: React.InputHTMLAttributes<HTMLInputElement>, badge?: React.ReactNode) => (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative"><Icon className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" /><input id={id} {...props} className={`input pl-10 ${badge ? "pr-28" : ""} ${props.disabled ? "bg-lilac-50" : ""}`} />
        {badge && <span className="absolute top-1/2 right-2 -translate-y-1/2">{badge}</span>}</div>
    </div>
  );
  const verified = <span className="pill bg-emerald-100 text-emerald-700"><CheckCircle2 className="h-3 w-3" /> Verified</span>;
  return (
    <form action={action} className="space-y-6">
      <Card id="profile" icon={User} title="Profile Information" text="Update your personal details and contact information."
        action={<div className="flex items-center gap-2"><button type="reset" className="btn-secondary">Cancel</button><button className="btn-primary" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Save Changes</button></div>}>
        <div className="grid gap-4 md:grid-cols-2">
          {field("full_name", "Full Name *", User, { name: "full_name", required: true, minLength: 2, defaultValue: profile.full_name })}
          {field("email", "Email Address", Mail, { value: profile.email ?? "", disabled: true, readOnly: true }, emailVerified ? verified : <span className="pill bg-amber-100 text-amber-800">Unverified</span>)}
          {field("phone", "Phone Number", Phone, { name: "phone", type: "tel", defaultValue: profile.phone ?? "", pattern: "[0-9+\\- ]{7,15}", placeholder: "+91 98765 43210" })}
          {field("city", "City", MapPin, { name: "city", defaultValue: profile.city ?? "", maxLength: 60 })}
          <div className="md:col-span-2">{field("address", "Service Address", MapPin, { name: "address", defaultValue: profile.address ?? "", maxLength: 200, placeholder: "House, street, area — used for technician visits" })}</div>
        </div>
        <div className="mt-3"><Msg s={state} /></div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card id="notifications" icon={Bell} title="Notification Preferences" text="Choose what updates you want to receive.">
          <div className="divide-y divide-lilac-200">
            <Toggle name="notify_push" defaultChecked={profile.notify_push} icon={Wrench} title="Repair Updates" text="Status changes, technician assignment, completion" />
            <Toggle name="notify_email" defaultChecked={profile.notify_email} icon={Mail} title="Email Updates" text="A copy of important repair updates by email" />
            <Toggle name="voice_replies" defaultChecked={profile.voice_replies} icon={AudioLines} title="Spoken AI Questions" text="Timbre reads each AI question aloud" />
          </div>
        </Card>
        <Card id="preferences" icon={Globe} title="Preferences" text="Customize your app experience.">
          <label className="label" htmlFor="preferred_language">Voice & reply language</label>
          <div className="relative"><Globe className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <select id="preferred_language" name="preferred_language" defaultValue={profile.preferred_language} className="input appearance-none pl-10">
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label} ({l.native}){l.status === "experimental" ? " — experimental" : ""}</option>)}
            </select><ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted" /></div>
          <p className="mt-2 text-xs text-muted">Used by Gnani Prisma (speech-to-text) and Timbre (voice replies). Changes apply to new repair reports.</p>
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-lilac-50 p-3 text-sm"><Monitor className="h-5 w-5 text-plum-600" /><span className="flex-1">Last sign-in</span><span className="font-medium">{lastSignIn ? new Date(lastSignIn).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—"}</span></div>
          <p className="mt-3 text-xs text-muted">Notification and language changes are saved with “Save Changes”.</p>
        </Card>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(changePassword, null);
  const [open, setOpen] = useState(false);
  return (
    <section id="security" className="card scroll-mt-24 p-5">
      <div className="mb-2 flex items-start gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-lilac-100"><ShieldCheck className="h-5 w-5 text-plum-600" /></span>
        <div className="flex-1"><h3 className="text-lg font-bold">Account & Security</h3><p className="text-sm text-muted">Keep your account secure.</p></div>
      </div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-lilac-50">
        <KeyRound className="h-5 w-5 text-plum-600" /><span className="flex-1 font-medium">Change Password</span><ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <form action={action} className="grid gap-3 px-2 pb-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div><label className="label" htmlFor="password">New password</label><input id="password" name="password" type="password" minLength={8} required className="input" autoComplete="new-password" /></div>
          <div><label className="label" htmlFor="confirm">Confirm password</label><input id="confirm" name="confirm" type="password" minLength={8} required className="input" autoComplete="new-password" /></div>
          <button className="btn-primary" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Update</button>
          <div className="sm:col-span-3"><Msg s={state} /></div>
        </form>
      )}
    </section>
  );
}
