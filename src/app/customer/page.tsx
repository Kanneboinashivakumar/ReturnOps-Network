import Link from "next/link";
import Image from "next/image";
import { Plus, Wrench, CheckCircle2, CalendarDays, Bookmark, ArrowRight, ChevronRight, LayoutGrid, FileText, Inbox } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { StatCard, StatusPill, ApplianceIcon, applianceType, EmptyState, fmtDate, ACTIVE_STATUSES } from "@/components/ui";
import { ActivityFeed, JourneySteps } from "@/components/activity";
import { RealtimeRefresh } from "@/components/realtime";

// Customer Dashboard (REF-016). All values come from the customer's own records (RLS).
export default async function CustomerDashboard() {
  const { sb, profile } = await requireRole("customer");
  const [{ data: repairs }, { data: appliances }, { data: events }, { count: voiceCount }] = await Promise.all([
    sb.from("repair_requests").select("id, code, title, status, created_at, scheduled_at, case_brief, appliance:appliances(category, brand, nickname)").order("created_at", { ascending: false }),
    sb.from("appliances").select("id, category, brand, model, nickname").order("created_at", { ascending: false }),
    sb.from("passport_events").select("id, summary, provenance, created_at, repair_id").order("created_at", { ascending: false }).limit(7),
    sb.from("ai_messages").select("id", { count: "exact", head: true }).eq("role", "customer").eq("input_mode", "voice"),
  ]);
  const all = repairs ?? [];
  const active = all.filter((r) => ACTIVE_STATUSES.includes(r.status));
  const completed = all.filter((r) => r.status === "completed_verified" || r.status === "closed_unverified").length;
  const scheduled = active.filter((r) => r.scheduled_at && new Date(r.scheduled_at) > new Date()).length;
  const hour = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const apps = appliances ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <RealtimeRefresh table="repair_requests" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="border-l-2 border-plum-600 pl-4">
          <p className="text-muted">{greeting},</p>
          <h1 className="text-3xl font-bold">{profile.full_name}</h1>
          <p className="mt-1 max-w-xl text-muted">Manage your home repairs, track progress and keep a complete service history in one place.</p>
        </div>
        <Link href="/customer/report" className="btn-primary px-6 py-3 text-base"><Plus className="h-5 w-5" /> Report a Repair</Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wrench} value={active.length} label="Active Repairs" href="/customer/repairs?filter=active" />
        <StatCard icon={CheckCircle2} value={completed} label="Completed Repairs" tone="green" href="/customer/repairs?filter=completed" />
        <StatCard icon={CalendarDays} value={scheduled} label="Scheduled Visits" tone="amber" href="/customer/repairs?filter=active" />
        <StatCard icon={Bookmark} value={apps.length} label="Saved Appliances" tone="blue" href="/customer/appliances" />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1.25fr_1fr]">
        <div className="space-y-6">
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Ongoing Repairs</h2>
            <Link href="/customer/repairs" className="flex items-center gap-1 text-sm font-semibold text-plum-600">View All Repairs <ArrowRight className="h-4 w-4" /></Link>
          </div>
          {active.length === 0 ? (
            <EmptyState icon={Inbox} title="No active repairs" text="When something stops working, report it by voice or text and we'll prepare your technician." action={<Link href="/customer/report" className="btn-primary">Report a Repair</Link>} />
          ) : (
            <ul className="divide-y divide-lilac-200">
              {active.slice(0, 4).map((r) => {
                const a = r.appliance as unknown as { category: string; brand: string; nickname: string | null } | null;
                return (
                  <li key={r.id}>
                    <Link href={`/customer/repairs/${r.id}`} className="flex items-center gap-4 py-3 hover:bg-lilac-50">
                      <ApplianceIcon category={a?.category ?? "other"} />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold">{a?.nickname || applianceType(a?.category ?? "other").label}</div>
                        <div className="truncate text-sm text-muted">{r.title}</div>
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-muted"><CalendarDays className="h-3.5 w-3.5" /> {r.scheduled_at ? `Visit ${fmtDate(r.scheduled_at, true)}` : `Reported ${fmtDate(r.created_at, true)}`} · {r.code}</div>
                      </div>
                      <StatusPill status={r.status} />
                      <ChevronRight className="h-5 w-5 text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <JourneySteps hasAppliance={apps.length > 0} hasRepair={all.length > 0} hasVoice={(voiceCount ?? 0) > 0} hasBrief={all.some((r) => r.case_brief)}
          hasVisit={all.some((r) => r.scheduled_at)} hasVerified={completed > 0} firstRepairId={active[0]?.id ?? all[0]?.id} />
        </div>

        <div className="space-y-6">
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-plum-900 via-plum-700 to-plum-600 p-6 text-white">
            <Image src="/images/appliances-card.webp" alt="" width={372} height={268} className="absolute right-0 bottom-0 hidden h-auto max-h-full w-[40%] [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_30%),linear-gradient(to_bottom,transparent,black_20%)] sm:block" />
            <div className="relative max-w-[58%]">
              <h2 className="text-2xl leading-tight font-bold">A Smarter Way to Keep Your Appliances Running Longer</h2>
              <p className="mt-2 text-sm text-white/80">Report, repair, track and maintain everything in one place.</p>
              <Link href="/customer/passport" className="mt-4 inline-flex items-center gap-1 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-plum-800">Explore Repair Passport <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-bold">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { href: "/customer/report", label: "Report a Repair", icon: Wrench },
                { href: active[0] ? `/customer/repairs/${active[0].id}/schedule` : "/customer/repairs", label: "Schedule a Visit", icon: CalendarDays },
                { href: "/customer/passport", label: "View Passport", icon: FileText },
                { href: "/customer/appliances", label: "Manage Appliances", icon: LayoutGrid },
              ].map((q) => (
                <Link key={q.label} href={q.href} className="flex flex-col items-center gap-2 rounded-xl bg-lilac-50 px-2 py-4 text-center text-sm font-medium hover:bg-lilac-100">
                  <q.icon className="h-7 w-7 text-plum-600" strokeWidth={1.5} /> {q.label}
                </Link>
              ))}
            </div>
          </section>
        <ActivityFeed items={events ?? []} empty="Your appliance and repair events will appear here as they happen." linkFor={(id) => `/customer/repairs/${id}`} />
        </div>
      </div>

      <section className="card flex flex-wrap items-center gap-4 p-5">
        <div className="mr-4">
          <h2 className="text-lg font-bold">Your Appliances</h2>
          <p className="text-sm text-muted">Appliances you&apos;ve added for faster repairs.</p>
        </div>
        {apps.slice(0, 4).map((a) => (
          <Link key={a.id} href={`/customer/passport/${a.id}`} className="flex items-center gap-3 rounded-xl border border-lilac-200 px-4 py-2.5 hover:border-lilac-300">
            <ApplianceIcon category={a.category} size="sm" />
            <span className="text-sm font-medium">{a.nickname || `${a.brand} ${applianceType(a.category).label}`}</span>
          </Link>
        ))}
        <Link href="/customer/appliances/new" className="flex items-center gap-2 rounded-xl border border-dashed border-plum-500 px-5 py-3 text-sm font-semibold text-plum-600 hover:bg-lilac-100"><Plus className="h-4 w-4" /> Add Appliance</Link>
      </section>
    </div>
  );
}
