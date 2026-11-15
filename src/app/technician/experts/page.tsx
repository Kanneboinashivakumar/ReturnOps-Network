import Link from "next/link";
import { Users, Target, History, Star } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatusPill, EmptyState, fmtDate, ApplianceIcon } from "@/components/ui";
import { AskExpertForm, CloseButton } from "./client";
import { Thread, Avatar, BriefCauses, type Person } from "./thread";

const OPEN = ["assigned", "under_investigation", "awaiting_expert", "awaiting_parts", "repair_in_progress", "awaiting_quality_check"];

// Expert Assistance (REF-028, without the simulated video call): ask an expert, chat, record attributed advice.
export default async function ExpertsPage(props: PageProps<"/technician/experts">) {
  const { c } = (await props.searchParams) as { c?: string };
  const { sb, user, profile } = await requireRole("technician");
  const [{ data: jobs }, { data: experts }, { data: consults }] = await Promise.all([
    sb.from("repair_requests").select("id, code, title, status, case_brief, appliance:appliances(category)").eq("assigned_technician_id", user.id).in("status", OPEN).order("created_at", { ascending: false }),
    sb.from("profiles").select("id, full_name, avatar_url, specialty, years_experience, role").eq("role", "expert"),
    sb.from("expert_consultations").select("id, repair_id, expert_id, question, status, created_at, repair:repair_requests(code, title, case_brief, status, appliance:appliances(category))").eq("technician_id", user.id).order("created_at", { ascending: false }),
  ]);
  const list = consults ?? [];
  const sel = list.find((x) => x.id === c) ?? list[0];
  const { data: msgs } = sel ? await sb.from("expert_messages").select("id, author_id, text, created_at").eq("consultation_id", sel.id).order("created_at") : { data: [] };
  const people = new Map<string, Person>([...(experts ?? []).map((e) => [e.id, e as Person] as const), [user.id, { id: user.id, full_name: profile.full_name, avatar_url: null, specialty: null, years_experience: null, role: "technician" }]]);
  const expert = sel?.expert_id ? people.get(sel.expert_id) : (experts ?? [])[0];
  const selRepair = sel?.repair as unknown as { code: string; title: string; case_brief: null | { headline?: string; possible_causes?: { cause: string; likelihood: string }[] }; status: string; appliance: { category: string } } | undefined;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader crumbs={[{ label: "Technician Workspace" }, { label: "Expert Assistance" }, ...(selRepair ? [{ label: selRepair.code }] : [])]} title="Expert Assistance" subtitle="Collaborate with senior experts on difficult repairs. Their guidance is saved as attributed expert advice on the job." />
      <div className="grid gap-6 xl:grid-cols-[300px_1fr_300px]">
        <div className="space-y-6">
          {selRepair && (
            <section className="card p-5">
              <div className="mb-3 flex items-center gap-3"><ApplianceIcon category={selRepair.appliance.category} size="sm" /><div className="min-w-0 flex-1"><div className="font-bold">{selRepair.code}</div><div className="truncate text-sm text-muted">{selRepair.title}</div></div><StatusPill status={selRepair.status} /></div>
              <BriefCauses brief={selRepair.case_brief} />
            </section>
          )}
          <section className="card p-5">
            <h2 className="mb-3 font-bold">Ask an Expert</h2>
            <AskExpertForm jobs={(jobs ?? []).map((j) => ({ id: j.id, label: `${j.code} — ${j.title}` }))} experts={(experts ?? []).map((e) => ({ id: e.id, name: `${e.full_name}${e.specialty ? ` · ${e.specialty.split("—")[0].trim()}` : ""}` }))} defaultJob={sel?.repair_id} />
          </section>
        </div>

        <section className="card p-5">
          {!sel ? <EmptyState icon={Users} title="No consultations yet" text="Ask an expert about one of your open jobs to start a conversation." /> : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3 border-b border-lilac-200 pb-3">
                <h2 className="flex-1 font-bold">Consultation · {selRepair?.code}</h2>
                <span className={`pill ${sel.status === "answered" ? "bg-emerald-100 text-emerald-800" : sel.status === "closed" ? "bg-gray-100 text-gray-600" : "bg-amber-100 text-amber-800"}`}>{sel.status}</span>
                {sel.status !== "closed" && <CloseButton id={sel.id} />}
              </div>
              <Thread consultationId={sel.id} messages={msgs ?? []} people={people} me={user.id} closed={sel.status === "closed"} />
            </>
          )}
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-bold">Expert Details</h2>
            {!expert ? <p className="text-sm text-muted">No expert assigned.</p> : (
              <div className="flex items-start gap-3">
                <Avatar p={expert} size={56} />
                <div><div className="font-bold">{expert.full_name}</div><div className="text-sm text-muted">{expert.specialty ?? "Repair expert"}</div>
                  {expert.years_experience && <div className="mt-1 flex items-center gap-1 text-xs text-muted"><Star className="h-3.5 w-3.5 text-amber-500" /> {expert.years_experience}+ yrs experience</div>}</div>
              </div>
            )}
          </section>
          <section className="card bg-lilac-50 p-5">
            <h2 className="mb-3 flex items-center gap-2 font-bold"><Target className="h-5 w-5 text-plum-600" /> Expected Outcome</h2>
            <ul className="space-y-2 text-sm">{["Confirm root cause", "Finalize repair steps", "List required parts (if any)", "Close expert session with notes"].map((t) => <li key={t} className="flex items-center gap-2"><span className="h-4 w-4 rounded border border-lilac-300 bg-white" />{t}</li>)}</ul>
            <p className="mt-3 text-xs text-muted">Record the confirmed root cause in the job&apos;s work log — expert advice is guidance, not a verified repair.</p>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-bold"><History className="h-5 w-5 text-plum-600" /> Previous Consultations</h2>
            {!list.length ? <p className="text-sm text-muted">None yet.</p> : (
              <ul className="space-y-2">{list.map((x) => {
                const r = x.repair as unknown as { code: string };
                return <li key={x.id}><Link href={`?c=${x.id}`} className={`block rounded-xl border p-3 text-sm hover:border-lilac-300 ${x.id === sel?.id ? "border-plum-500 bg-lilac-50" : "border-lilac-200"}`}><span className="font-semibold">{r.code}</span> <span className="text-xs text-muted">· {x.status} · {fmtDate(x.created_at)}</span><span className="mt-0.5 block truncate text-muted">{x.question}</span></Link></li>;
              })}</ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
