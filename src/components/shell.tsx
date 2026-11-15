"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Home, Plus, List, IdCard, Bookmark, Bell, HelpCircle, Search, ChevronDown, LogOut, User, Menu, X, AudioLines,
  Briefcase, Sparkles, Users, Package, History, BarChart3, Settings, ClipboardList, Wrench, Building2, ShieldCheck, type LucideIcon,
} from "lucide-react";
import { Logo, initials } from "./ui";
import { supabaseBrowser } from "@/lib/supabase/client";

type Item = { href: string; label: string; icon: LucideIcon; badge?: boolean } | "divider";

const NAV: Record<string, { label: string; items: Item[] }> = {
  customer: {
    label: "Customer Workspace",
    items: [
      { href: "/customer", label: "Dashboard", icon: Home },
      { href: "/customer/report", label: "Report a Repair", icon: Plus },
      { href: "/customer/repairs", label: "My Repairs", icon: List },
      { href: "/customer/passport", label: "Repair Passport", icon: IdCard },
      { href: "/customer/appliances", label: "Saved Appliances", icon: Bookmark },
      "divider",
      { href: "/customer/notifications", label: "Notifications", icon: Bell, badge: true },
      { href: "/customer/help", label: "Help & Support", icon: HelpCircle },
    ],
  },
  technician: {
    label: "Technician Workspace",
    items: [
      { href: "/technician", label: "Dashboard", icon: Home },
      { href: "/technician/jobs", label: "My Jobs", icon: Briefcase },
      { href: "/technician/briefs", label: "AI Case Briefs", icon: Sparkles },
      { href: "/technician/experts", label: "Expert Assistance", icon: Users },
      { href: "/technician/parts", label: "Parts & Inventory", icon: Package },
      { href: "/technician/history", label: "Service History", icon: History },
      { href: "/technician/performance", label: "Performance", icon: BarChart3 },
      "divider",
      { href: "/technician/notifications", label: "Notifications", icon: Bell, badge: true },
      { href: "/technician/profile", label: "Profile & Settings", icon: Settings },
    ],
  },
  admin: {
    label: "Institution / Admin Workspace",
    items: [
      { href: "/admin", label: "Dashboard", icon: Home },
      { href: "/admin/requests", label: "Service Requests", icon: ClipboardList },
      { href: "/admin/technicians", label: "Technician Management", icon: Wrench },
      { href: "/admin/assets", label: "Appliance & Asset Mgmt", icon: Building2 },
      { href: "/admin/experts", label: "Expert Network", icon: Users },
      { href: "/admin/inventory", label: "Parts & Inventory", icon: Package },
      { href: "/admin/analytics", label: "Analytics & Reports", icon: BarChart3 },
      { href: "/admin/quality", label: "Quality & Operations", icon: ShieldCheck },
      { href: "/admin/notifications", label: "Notifications", icon: Bell, badge: true },
      { href: "/admin/profile", label: "Profile & Settings", icon: Settings },
    ],
  },
  expert: { label: "Expert Consultations", items: [{ href: "/expert", label: "Consultation Inbox", icon: Users }] },
};

export function Shell({ role, name, email, unread, userId, children }: { role: string; name: string; email: string; unread: number; userId: string; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const nav = NAV[role] ?? NAV.customer;
  const base = `/${role}`;

  // Realtime: a new notification re-renders server data (badge count, lists) across the workspace.
  useEffect(() => {
    const sb = supabaseBrowser();
    const ch = sb
      .channel(`notif-${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => {
        router.refresh();
      })
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [userId, router]);

  async function signOut() {
    await supabaseBrowser().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const isActive = (href: string) => (href === base ? path === base : path === href || path.startsWith(href + "/"));

  const sidebar = (
    <aside className="relative flex h-full w-64 flex-col overflow-hidden bg-gradient-to-b from-plum-800 to-plum-950 px-4 py-6 text-white">
      <div className="px-2"><Logo light /></div>
      <div className="mt-8 px-3 text-xs font-semibold tracking-wider text-white/60 uppercase">{nav.label}</div>
      <nav className="mt-3 flex flex-1 flex-col gap-1" aria-label="Workspace">
        {nav.items.map((it, i) =>
          it === "divider" ? <hr key={i} className="my-3 border-white/15" /> : (
            <Link key={it.href} href={it.href} onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition ${isActive(it.href) ? "bg-white/15 font-semibold" : "text-white/85 hover:bg-white/10"}`}>
              <it.icon className="h-5 w-5" strokeWidth={1.7} />
              <span className="flex-1">{it.label}</span>
              {it.badge && unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-fuchsia-500 px-1.5 text-xs font-bold">{unread}</span>}
            </Link>
          ),
        )}
      </nav>
      <div className="relative z-10 mt-4 rounded-2xl border border-white/15 bg-white/5 p-4 text-center">
        <div className="flex items-center justify-center gap-2 text-sm text-white/70"><AudioLines className="h-5 w-5" /> Powered by</div>
        <div className="text-lg font-bold">Gnani AI</div>
        <div className="text-xs text-white/70">Prisma STT · Timbre TTS</div>
        <div className="mt-1 text-[11px] text-white/50">Reasoning: Google Gemini</div>
      </div>
      <svg className="pointer-events-none absolute -bottom-6 left-0 w-full opacity-40" viewBox="0 0 260 120" aria-hidden>
        {[0, 8, 16, 24, 32].map((o) => (
          <path key={o} d={`M0 ${70 + o} C 60 ${30 + o}, 120 ${110 + o}, 260 ${50 + o}`} stroke="#e879f9" strokeOpacity={0.35} fill="none" />
        ))}
      </svg>
    </aside>
  );

  return (
    <div className="flex min-h-screen">
      <div className="sticky top-0 hidden h-screen lg:block">{sidebar}</div>
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="h-full">{sidebar}</div>
          <button aria-label="Close menu" className="flex-1 bg-black/40" onClick={() => setOpen(false)}><X className="m-4 h-6 w-6 text-white" /></button>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-lilac-200 bg-lilac-50/90 px-4 py-3 backdrop-blur md:px-8">
          <button className="btn-ghost p-2 lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></button>
          {role === "customer" ? <form action={`${base}/search`} className="relative hidden max-w-xl flex-1 md:block" role="search">
            <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input name="q" className="input pl-10" placeholder="Search your repairs, appliances or help..." aria-label="Search" />
          </form> : <div className="hidden flex-1 md:block" />}
          <div className="flex-1 md:hidden" />
          <Link href={`${base}/notifications`} className="relative ml-auto rounded-xl p-2 hover:bg-lilac-100" aria-label={`Notifications (${unread} unread)`}>
            <Bell className="h-5 w-5 text-ink" />
            {unread > 0 && <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-fuchsia-500" />}
          </Link>
          <div className="relative">
            <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-xl px-2 py-1 hover:bg-lilac-100" aria-expanded={menu} aria-haspopup="menu">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-lilac-200 text-sm font-bold text-plum-700">{initials(name)}</span>
              <span className="hidden text-sm font-semibold sm:block">{name}</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            {menu && (
              <div role="menu" className="card absolute right-0 mt-2 w-56 p-2">
                <div className="truncate px-3 py-2 text-xs text-muted">{email}</div>
                <Link role="menuitem" href={`${base}/profile`} onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-lilac-100"><User className="h-4 w-4" /> Profile & Settings</Link>
                <button role="menuitem" onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" /> Sign out</button>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}
