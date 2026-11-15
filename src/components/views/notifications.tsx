import Link from "next/link";
import { Bell, Wrench, Sparkles, Info, CalendarDays } from "lucide-react";
import { getSession } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { PageHeader, EmptyState, fmtDate } from "@/components/ui";
import { MarkAll, MarkOne } from "./notif-client";

const ICON = { repair_update: Wrench, ai: Sparkles, assignment: CalendarDays, system: Info } as Record<string, typeof Bell>;

// Notifications (REF-007) — real events written by the application.
export async function NotificationsView({ searchParams, home }: { searchParams: Promise<Record<string, string | string[] | undefined>>; home: string }) {
  const { filter = "all" } = (await searchParams) as { filter?: string };
  const s = await getSession();
  if (!s) redirect("/login");
  const { sb } = s;
  let q = sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(100);
  if (filter === "unread") q = q.is("read_at", null);
  if (filter === "repairs") q = q.eq("type", "repair_update");
  const { data } = await q;
  const list = data ?? [];
  const groups = new Map<string, typeof list>();
  for (const n of list) {
    const d = new Date(n.created_at); const today = new Date(); const y = new Date(); y.setDate(y.getDate() - 1);
    const k = d.toDateString() === today.toDateString() ? "Today" : d.toDateString() === y.toDateString() ? "Yesterday" : "Earlier";
    groups.set(k, [...(groups.get(k) ?? []), n]);
  }
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader crumbs={[{ label: "Dashboard", href: home }, { label: "Notifications" }]} title="Notifications" subtitle="Updates about your repairs, appliances and account." action={<MarkAll />} />
      <div className="mb-4 flex gap-2">
        {[["all", "All"], ["unread", "Unread"], ["repairs", "Repair updates"]].map(([k, l]) => (
          <Link key={k} href={`?filter=${k}`} className={`pill px-3 py-1.5 ${filter === k ? "bg-plum-600 text-white" : "border border-lilac-200 bg-white"}`}>{l}</Link>
        ))}
      </div>
      {list.length === 0 ? <div className="card"><EmptyState icon={Bell} title="You're all caught up" text="New updates about your repairs will appear here instantly." /></div> : (
        [...groups.entries()].map(([g, items]) => (
          <section key={g} className="mb-6">
            <h2 className="mb-2 text-sm font-semibold text-muted">{g}</h2>
            <ul className="card divide-y divide-lilac-200">
              {items.map((n) => {
                const I = ICON[n.type] ?? Info;
                return (
                  <li key={n.id} className={`flex items-start gap-4 p-4 ${n.read_at ? "" : "bg-lilac-50/60"}`}>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lilac-100"><I className="h-5 w-5 text-plum-600" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 font-semibold">{n.title}{!n.read_at && <span className="h-2 w-2 rounded-full bg-fuchsia-500" aria-label="unread" />}</div>
                      <p className="text-sm text-muted">{n.body}</p>
                      <div className="mt-1 text-xs text-muted">{fmtDate(n.created_at, true)}</div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {n.link && <Link href={n.link} className="text-sm font-semibold text-plum-600 hover:underline">View</Link>}
                      {!n.read_at && <MarkOne id={n.id} />}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
