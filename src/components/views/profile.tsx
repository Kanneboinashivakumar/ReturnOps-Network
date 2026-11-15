import { Mail, Phone, CheckCircle2, User, ShieldCheck, Bell, Globe, ChevronRight, Pencil } from "lucide-react";
import { PageHeader, initials, fmtDate } from "@/components/ui";
import { ProfileForm, PasswordForm } from "./profile-forms";
import type { Profile } from "@/lib/supabase/server";
import type { User as AuthUser } from "@supabase/supabase-js";

// Shared Profile & Settings page (REF-031 / REF-008 / REF-037).
export function ProfileView({ profile, user, home, workspace, roleLabel, stats, extra }: {
  profile: Profile; user: AuthUser; home: string; workspace: string; roleLabel: string; stats: [string, number | string][]; extra?: string | null;
}) {
  const verified = !!user.email_confirmed_at;
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader crumbs={[{ label: workspace, href: home }, { label: "My Profile & Settings" }]} title="My Profile & Settings" subtitle="Manage your personal information, account security, preferences and more." />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="card h-fit overflow-hidden lg:sticky lg:top-24">
          <div className="relative h-24 bg-gradient-to-r from-lilac-200 via-lilac-100 to-fuchsia-100">
            <svg className="absolute inset-0 h-full w-full opacity-50" viewBox="0 0 300 96" preserveAspectRatio="none" aria-hidden><path d="M0 70 C80 20 160 110 300 30" stroke="#c084fc" strokeWidth="18" fill="none" opacity=".35" /></svg>
          </div>
          <div className="-mt-12 px-5 pb-5 text-center">
            <div className="relative mx-auto grid h-24 w-24 place-items-center rounded-full border-4 border-white bg-lilac-200 text-3xl font-bold text-plum-700 shadow">
              {initials(profile.full_name)}
              <a href="#profile" className="absolute -right-1 bottom-1 grid h-8 w-8 place-items-center rounded-full bg-white text-plum-700 shadow" aria-label="Edit profile"><Pencil className="h-4 w-4" /></a>
            </div>
            <h2 className="mt-3 text-xl font-bold">{profile.full_name}</h2>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-muted"><Mail className="h-4 w-4" />{profile.email}</p>
            {profile.phone && <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-muted"><Phone className="h-4 w-4" />{profile.phone}</p>}
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <span className="pill bg-lilac-100 text-plum-700">{roleLabel}</span>
              {verified ? <span className="pill bg-emerald-100 text-emerald-700"><CheckCircle2 className="h-3 w-3" /> Verified</span> : <span className="pill bg-amber-100 text-amber-800">Email unverified</span>}
            </div>
            {extra && <p className="mt-2 text-sm text-muted">{extra}</p>}
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              {stats.map(([k, v]) => <div key={k} className="rounded-xl bg-lilac-50 p-2"><dt className="text-xs text-muted">{k}</dt><dd className="text-lg font-bold">{v}</dd></div>)}
            </dl>
            <p className="mt-3 text-xs text-muted">Member since {fmtDate(profile.created_at)}</p>
          </div>
          <nav className="border-t border-lilac-200 p-2" aria-label="Profile sections">
            {[["#profile", "Profile Information", User], ["#security", "Account & Security", ShieldCheck], ["#notifications", "Notifications", Bell], ["#preferences", "Preferences", Globe]].map(([h, l, I], i) => {
              const Icon = I as typeof User;
              return <a key={h as string} href={h as string} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-lilac-100 ${i === 0 ? "bg-lilac-100 text-plum-700" : ""}`}><Icon className="h-4 w-4" /><span className="flex-1">{l as string}</span><ChevronRight className="h-4 w-4" /></a>;
            })}
          </nav>
        </aside>
        <div className="space-y-6">
          <ProfileForm profile={profile} emailVerified={verified} lastSignIn={user.last_sign_in_at ?? null} />
          <PasswordForm />
        </div>
      </div>
    </div>
  );
}
