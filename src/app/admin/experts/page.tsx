import Link from "next/link";
import { Users, MessageSquare, CheckCircle2, Clock, Star, Mic, Sparkles, AudioLines } from "lucide-react";
import { requireRole, supabaseAdmin } from "@/lib/supabase/server";
import { PageHeader, StatCard, EmptyState, fmtDate, initials } from "@/components/ui";

// Expert Network Management (REF-021): experts and their consultations on this institution's repairs.
export default async function AdminExperts(props: PageProps<"/admin/experts">) {
  const { sel: selId } = (await props.searchParams) as { sel?: string };
  const { sb, profile } = await requireRole("admin");
  const { data: experts } = await sb.from("profiles").select("id, full_name, avatar_url, specialty, years_experience, phone, email").eq("role", "expert");
  const { data: reps } = await sb.from("repair_requests").select("id, code").eq("institution_id", profile.institution_id!);
  const repIds = (reps ?? []).map((r) => r.id);
  const codeOf = new Map((reps ?? []).map((r) => [r.id, r.code]));
  // Consultations on this institution's repairs (repair ids come from the admin's RLS-scoped read above).
  const { data: cons } = repIds.length ? await supabaseAdmin().from("expert_consultations").select("id, repair_id, expert_id, question, status, created_at, technician:profiles!expert_consultations_technician_id_fkey(full_name)").in("repair_id", repIds).order("created_at", { ascending: false }) : { data: [] };
  const { data: msgs } = cons?.length ? await supabaseAdmin().from("expert_messages").select("consultation_id, author_id, created_at").in("consultation_id", cons.map((c) => c.id)) : { data: [] };
  const list = experts ?? [];
  const sel = list.find((e) => e.id === selId) ?? list[0];
  const mineC = (cons ?? []).filter((c) => c.expert_id === sel?.id);
  // first-response time = first expert message after consultation creation
  const resp = (cons ?? []).map((c) => { const first = (msgs ?? []).filter((m) => m.consultation_id === c.id && m.author_id === c.expert_id).map((m) => m.created_at).sort()[0]; return first ? (new Date(first).getTime() - new Date(c.created_at).getTime()) / 60000 : null; }).filter((v): v is number => v !== null && v >= 0);
  const answered = (cons ?? []).filter((c) => c.status !== "open").length;
  return (
    <div className="mx-auto max-w-[1500px]">
      <PageHeader crumbs={[{ label: "Institution Workspace" }, { label: "Expert Network" }]} title="Expert Network Management" subtitle="Domain experts who advise your technicians on difficult repairs. Advice is stored as attributed guidance on each job." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} value={list.length} label="Experts" />
        <StatCard icon={MessageSquare} value={cons?.length ?? 0} label="Consultations" tone="blue" />
        <StatCard icon={CheckCircle2} value={answered} label="Answered" tone="green" />
        <StatCard icon={Clock} value={resp.length ? `${Math.round(resp.reduce((a, b) => a + b, 0) / resp.length)} min` : "—"} label="Avg first response" tone="amber" />
      </div>
      {!list.length ? <div className="card"><EmptyState icon={Users} title="No experts yet" text="Expert accounts are invited by the platform team." /></div> : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <section className="card min-w-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-lilac-100 text-left text-xs text-plum-800"><tr><th className="p-3">Expert</th><th className="p-3">Specialization</th><th className="p-3">Consultations</th><th className="p-3">Status</th></tr></thead>
              <tbody className="divide-y divide-lilac-200">{list.map((e) => {
                const n = (cons ?? []).filter((c) => c.expert_id === e.id);
                return (
                  <tr key={e.id} className={sel?.id === e.id ? "bg-lilac-50" : "hover:bg-lilac-50"}>
                    <td className="p-3"><Link href={`?sel=${e.id}`} scroll={false} className="flex items-center gap-3">{e.avatar_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={e.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-full bg-lilac-200 text-xs font-bold">{initials(e.full_name)}</span>}<span className="font-semibold text-plum-800">{e.full_name}</span></Link></td>
                    <td className="max-w-52 p-3 text-xs text-muted">{e.specialty ?? "—"}</td>
                    <td className="p-3">{n.length}</td>
                    <td className="p-3">{n.some((c) => c.status === "open") ? <span className="pill bg-blue-100 text-blue-800">On consultation</span> : <span className="pill bg-emerald-100 text-emerald-700">Available</span>}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </section>
          {sel && (
            <section className="card space-y-4 p-5">
              <div className="flex items-center gap-4">
                {sel.avatar_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={sel.avatar_url} alt="" className="h-20 w-20 rounded-2xl object-cover" /> : <span className="grid h-20 w-20 place-items-center rounded-2xl bg-lilac-200 text-2xl font-bold">{initials(sel.full_name)}</span>}
                <div><h2 className="text-xl font-bold">{sel.full_name}</h2><p className="text-sm text-muted">{sel.specialty}</p><p className="mt-1 flex items-center gap-3 text-xs text-muted">{sel.years_experience && <span className="flex items-center gap-1"><Star className="h-3 w-3 text-amber-500" />{sel.years_experience}+ yrs</span>}{sel.email && <span>{sel.email}</span>}</p></div>
              </div>
              <div className="rounded-xl bg-lilac-50 p-4 text-sm">
                <div className="mb-2 font-bold">How experts work with the AI pipeline</div>
                <div className="grid grid-cols-3 gap-3 text-center text-xs">
                  {[[Mic, "Prisma", "Technician dictates findings"], [Sparkles, "Gemini", "Case brief & likely causes shared with the expert"], [AudioLines, "Timbre", "Briefs can be read aloud"]].map(([I, t, d]) => { const Icon = I as typeof Star; return <div key={t as string}><Icon className="mx-auto h-5 w-5 text-plum-600" /><div className="font-semibold">{t as string}</div><div className="text-muted">{d as string}</div></div>; })}
                </div>
              </div>
              <div>
                <h3 className="mb-2 font-bold">Recent consultations</h3>
                {!mineC.length ? <p className="text-sm text-muted">No consultations yet.</p> : (
                  <ul className="space-y-2 text-sm">{mineC.slice(0, 6).map((c) => (
                    <li key={c.id} className="rounded-xl border border-lilac-200 p-3"><div className="flex items-center justify-between gap-2"><Link href={`/admin/requests/${c.repair_id}`} className="font-semibold text-plum-700 hover:underline">{codeOf.get(c.repair_id)}</Link><span className={`pill capitalize ${c.status === "open" ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-700"}`}>{c.status}</span></div>
                      <p className="mt-1 line-clamp-2 text-muted">{c.question}</p><p className="mt-1 text-xs text-muted">From {(c.technician as unknown as { full_name: string } | null)?.full_name} · {fmtDate(c.created_at, true)}</p></li>
                  ))}</ul>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
