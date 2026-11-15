import Link from "next/link";
import { Wrench, Phone, Mail, MapPin, Star, Timer, CheckCircle2, Briefcase, Mic, Sparkles, AudioLines } from "lucide-react";
import { institutionData, institutionMetrics } from "@/lib/admin-data";
import { PageHeader, EmptyState, fmtDate, initials, applianceType, StatusPill, ACTIVE_STATUSES } from "@/components/ui";
import { technicianDirectory } from "@/lib/technicians";

// Technician Management (REF-036): roster with derived status + detail panel for the selected technician.
export default async function TechniciansPage(props: PageProps<"/admin/technicians">) {
  const { sel: selId } = (await props.searchParams) as { sel?: string };
  const { sb, profile, repairs, institution } = await institutionData();
  const dir = await technicianDirectory(profile.institution_id!);
  const sel = dir.find((t) => t.id === selId) ?? dir[0];
  const mine = sel ? repairs.filter((r) => r.assigned_technician_id === sel.id) : [];
  const m = sel ? await institutionMetrics(sb, mine) : null;
  const current = mine.find((r) => ACTIVE_STATUSES.includes(r.status) && r.status !== "assigned") ?? mine.find((r) => ACTIVE_STATUSES.includes(r.status));
  const done = mine.filter((r) => r.status === "completed_verified");
  const { data: email } = sel ? await sb.from("profiles").select("email").eq("id", sel.id).maybeSingle() : { data: null };

  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader crumbs={[{ label: "Institution Workspace" }, { label: "Technician Management" }]} title="Technician Management"
        subtitle={`Monitor technicians of ${institution}. New technicians join by signing up with the Technician role.`} />
      {!dir.length ? <div className="card"><EmptyState icon={Wrench} title="No technicians yet" text="Technicians who sign up appear here." /></div> : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <section className="card min-w-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-lilac-100 text-left text-xs text-plum-800"><tr><th className="p-3">Technician</th><th className="p-3">Specialization</th><th className="p-3">Status · Rating</th></tr></thead>
              <tbody className="divide-y divide-lilac-200">{dir.map((t) => (
                <tr key={t.id} className={sel?.id === t.id ? "bg-lilac-50" : "hover:bg-lilac-50"}>
                  <td className="p-3"><Link href={`?sel=${t.id}`} scroll={false} className="flex items-center gap-3">
                    {t.avatar_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={t.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-full bg-lilac-200 text-xs font-bold text-plum-700">{initials(t.full_name)}</span>}
                    <span className="font-semibold text-plum-800 hover:underline">{t.full_name}</span></Link></td>
                  <td className="max-w-48 p-3 text-xs text-muted">{t.specialty ?? "—"}</td>
                  <td className="p-3">{t.open > 0 ? <span className="pill bg-blue-100 text-blue-800">On job ({t.open})</span> : <span className="pill bg-emerald-100 text-emerald-700">Available</span>}
                  <div className="mt-1">{t.rating ? <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{t.rating}</span> : <span className="text-xs text-muted">New</span>}</div></td>
                </tr>
              ))}</tbody>
            </table>
          </section>
          {sel && m && (
            <section className="card space-y-4 p-5">
              <div className="flex items-center gap-4">
                {sel.avatar_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={sel.avatar_url} alt="" className="h-20 w-20 rounded-2xl object-cover" /> : <span className="grid h-20 w-20 place-items-center rounded-2xl bg-lilac-200 text-2xl font-bold text-plum-700">{initials(sel.full_name)}</span>}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-bold">{sel.full_name}</h2>{sel.open > 0 ? <span className="pill bg-blue-100 text-blue-800">On job</span> : <span className="pill bg-emerald-100 text-emerald-700">Available</span>}</div>
                  <p className="text-sm text-muted">{sel.specialty ?? "Technician"}{sel.years_experience ? ` · ${sel.years_experience} yrs experience` : ""}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted">{sel.phone && <a href={`tel:${sel.phone.replace(/\s/g, "")}`} className="flex items-center gap-1 hover:text-plum-700"><Phone className="h-3 w-3" />{sel.phone}</a>}{email?.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{email.email}</span>}{sel.service_area && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{sel.service_area}</span>}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[[CheckCircle2, done.length, "Jobs completed"], [Timer, m.avgResolutionH !== null ? `${m.avgResolutionH.toFixed(1)} h` : "—", "Avg resolution"], [Star, sel.rating ? `${sel.rating} / 5` : "—", `Rating (${sel.reviews})`], [Briefcase, sel.open, "Open jobs"]].map(([I, v, l]) => {
                  const Icon = I as typeof Star;
                  return <div key={l as string} className="rounded-xl bg-lilac-50 p-3 text-center"><Icon className="mx-auto h-5 w-5 text-plum-600" /><div className="mt-1 text-lg font-bold">{v as string}</div><div className="text-xs text-muted">{l as string}</div></div>;
                })}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-lilac-200 p-4 text-sm">
                  <h3 className="mb-2 font-bold">Availability</h3>
                  <dl className="space-y-1.5">
                    <div className="flex justify-between gap-2"><dt className="text-muted">Current job</dt><dd className="text-right">{current ? <Link href={`/admin/requests/${current.id}`} className="text-plum-700 hover:underline">{current.code}</Link> : "—"}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted">Next visit</dt><dd className="text-right">{(() => { const n = mine.filter((r) => r.scheduled_at && ACTIVE_STATUSES.includes(r.status)).sort((a, b) => a.scheduled_at!.localeCompare(b.scheduled_at!))[0]; return n ? fmtDate(n.scheduled_at, true) : "—"; })()}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted">Service area</dt><dd className="text-right">{sel.service_area ?? "—"}</dd></div>
                  </dl>
                </div>
                <div className="rounded-xl border border-lilac-200 p-4 text-sm">
                  <h3 className="mb-2 font-bold">AI support on their jobs</h3>
                  <div className="grid grid-cols-3 text-center">
                    {[[Mic, m.stt.calls, "Prisma"], [Sparkles, m.reasoning.calls, "Gemini"], [AudioLines, m.tts.calls, "Timbre"]].map(([I, v, l]) => { const Icon = I as typeof Star; return <div key={l as string}><Icon className="mx-auto h-5 w-5 text-plum-600" /><div className="text-lg font-bold">{v as number}</div><div className="text-xs text-muted">{l as string}</div></div>; })}
                  </div>
                </div>
              </div>
              <div>
                <h3 className="mb-2 font-bold">Recent jobs</h3>
                {!mine.length ? <p className="text-sm text-muted">No jobs yet.</p> : (
                  <table className="w-full text-sm"><tbody className="divide-y divide-lilac-200">{mine.slice(0, 5).map((r) => (
                    <tr key={r.id}><td className="py-2"><Link href={`/admin/requests/${r.id}`} className="font-semibold text-plum-700 hover:underline">{r.code}</Link></td><td>{r.appliance ? applianceType(r.appliance.category).label : ""}</td><td className="max-w-40 truncate">{r.title}</td><td><StatusPill status={r.status} /></td><td className="text-right text-xs text-muted">{fmtDate(r.completed_at ?? r.created_at)}</td></tr>
                  ))}</tbody></table>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
