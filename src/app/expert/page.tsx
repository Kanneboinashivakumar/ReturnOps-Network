import Link from "next/link";
import { Inbox, Wrench } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, EmptyState, fmtDate, ApplianceIcon, StatusPill } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";
import { Thread, BriefCauses, type Person } from "../technician/experts/thread";

// Expert consultation inbox (restricted 4th role): only consultations assigned to me.
export default async function ExpertInbox(props: PageProps<"/expert">) {
  const { c } = (await props.searchParams) as { c?: string };
  const { sb, user, profile } = await requireRole("expert");
  const { data: consults } = await sb.from("expert_consultations")
    .select("id, repair_id, technician_id, question, status, created_at, repair:repair_requests(code, title, status, case_brief, appliance:appliances(category, brand, model))")
    .eq("expert_id", user.id).order("created_at", { ascending: false });
  const list = consults ?? [];
  const sel = list.find((x) => x.id === c) ?? list[0];
  const [{ data: msgs }, { data: techs }, { data: log }] = sel
    ? await Promise.all([
        sb.from("expert_messages").select("id, author_id, text, created_at").eq("consultation_id", sel.id).order("created_at"),
        sb.from("profiles").select("id, full_name, avatar_url, specialty, years_experience, role").in("id", [sel.technician_id]),
        sb.from("repair_work_log").select("kind, text, created_at").eq("repair_id", sel.repair_id).order("created_at"),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const people = new Map<string, Person>([...(techs ?? []).map((t) => [t.id, t as Person] as const), [user.id, { id: user.id, full_name: profile.full_name, avatar_url: null, specialty: null, years_experience: null, role: "expert" }]]);
  const r = sel?.repair as unknown as { code: string; title: string; status: string; case_brief: null | { headline?: string; possible_causes?: { cause: string; likelihood: string }[] }; appliance: { category: string; brand: string; model: string | null } } | undefined;

  return (
    <div className="mx-auto max-w-7xl">
      <RealtimeRefresh table="expert_messages" />
      <PageHeader crumbs={[{ label: "Expert Consultations" }, { label: "Inbox" }]} title="Consultation Inbox" subtitle="Technicians ask for your guidance here. You only see cases you are consulted on." />
      {!list.length ? <div className="card"><EmptyState icon={Inbox} title="No consultations" text="Requests from technicians will appear here in real time." /></div> : (
        <div className="grid gap-6 xl:grid-cols-[300px_1fr_320px]">
          <ul className="card h-fit divide-y divide-lilac-200">{list.map((x) => {
            const xr = x.repair as unknown as { code: string; title: string };
            return <li key={x.id}><Link href={`?c=${x.id}`} className={`block p-4 text-sm hover:bg-lilac-50 ${x.id === sel?.id ? "bg-lilac-50" : ""}`}><div className="flex items-center justify-between"><span className="font-semibold">{xr.code}</span><span className={`pill ${x.status === "open" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{x.status}</span></div><div className="truncate text-muted">{x.question}</div><div className="text-xs text-muted">{fmtDate(x.created_at, true)}</div></Link></li>;
          })}</ul>
          <section className="card p-5">{sel && <Thread consultationId={sel.id} messages={msgs ?? []} people={people} me={user.id} closed={sel.status === "closed"} />}</section>
          {r && (
            <aside className="space-y-6">
              <section className="card p-5">
                <div className="mb-3 flex items-center gap-3"><ApplianceIcon category={r.appliance.category} size="sm" /><div className="flex-1"><div className="font-bold">{r.code}</div><div className="text-sm text-muted">{r.appliance.brand} {r.appliance.model ?? ""}</div></div><StatusPill status={r.status} /></div>
                <BriefCauses brief={r.case_brief} />
              </section>
              <section className="card p-5">
                <h2 className="mb-2 flex items-center gap-2 font-bold"><Wrench className="h-4 w-4 text-plum-600" /> Technician work log</h2>
                {!log?.length ? <p className="text-sm text-muted">No entries yet.</p> : <ul className="space-y-2 text-sm">{log.map((l, i) => <li key={i}><span className="text-xs font-semibold text-plum-700">{l.kind.replace("_", " ")}</span><p>{l.text}</p></li>)}</ul>}
              </section>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
