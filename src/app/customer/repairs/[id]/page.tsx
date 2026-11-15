import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, CalendarDays, Sparkles, User, MapPin, Wrench, FileText, MessageSquare, ShieldCheck, Clock } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatusPill, ApplianceIcon, applianceType, fmtDate, STATUS } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";
import { SpeakButton } from "@/components/voice";
import { ReviewForm, CancelButton } from "./client-bits";
import { RouteMap } from "@/components/route-map";
import { Phone, MessageCircle } from "lucide-react";

const STEPS = [
  { step: 1, label: "Reported & AI investigation" },
  { step: 2, label: "Case brief ready" },
  { step: 3, label: "Technician assigned" },
  { step: 4, label: "Diagnosis & repair" },
  { step: 5, label: "Quality check" },
  { step: 6, label: "Completed" },
];

// Repair Tracking (REF-017). Live via Supabase Realtime on this repair row and its status history.
export default async function RepairTracking(props: PageProps<"/customer/repairs/[id]">) {
  const { id } = await props.params;
  const { scheduled } = (await props.searchParams) as { scheduled?: string };
  const { sb } = await requireRole("customer");
  const { data: r } = await sb.from("repair_requests")
    .select("*, appliance:appliances(id, category, brand, model, nickname, capacity), technician:profiles!repair_requests_assigned_technician_id_fkey(full_name, phone, avatar_url, specialty, years_experience)")
    .eq("id", id).maybeSingle();
  if (!r) notFound();
  const [{ data: history }, { data: review }, { data: conv }] = await Promise.all([
    sb.from("repair_status_history").select("to_status, note, created_at").eq("repair_id", id).order("created_at"),
    sb.from("repair_reviews").select("rating, comment").eq("repair_id", id).maybeSingle(),
    sb.from("ai_conversations").select("state, turn_count").eq("repair_id", id).maybeSingle(),
  ]);
  const a = r.appliance as { id: string; category: string; brand: string; model: string | null; nickname: string | null; capacity: string | null };
  const tech = r.technician as { full_name: string; phone: string | null; avatar_url: string | null; specialty: string | null; years_experience: number | null } | null;
  const { data: evidence } = await sb.from("repair_evidence").select("id, storage_path, description").eq("repair_id", id);
  const photos = await Promise.all((evidence ?? []).map(async (e) => ({ ...e, url: (await sb.storage.from("evidence").createSignedUrl(e.storage_path, 600)).data?.signedUrl })));
  const current = STATUS[r.status]?.step ?? 0;
  const brief = r.case_brief as null | { headline: string; summary: string; possible_causes: { cause: string; likelihood: string }[]; recommended_checks: string[] };
  const reachedAt = (step: number) => history?.find((h) => (STATUS[h.to_status]?.step ?? 0) >= step)?.created_at;

  return (
    <div className="mx-auto max-w-7xl">
      <RealtimeRefresh table="repair_requests" filter={`id=eq.${id}`} />
      <RealtimeRefresh table="repair_status_history" filter={`repair_id=eq.${id}`} />
      <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: "My Repairs", href: "/customer/repairs" }, { label: r.code }]} title="Repair Tracking"
        subtitle="Follow every step of your repair. This page updates live." />
      {scheduled && <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><Check className="mr-1 inline h-4 w-4" /> Visit request saved. The service centre will confirm your technician.</p>}

      <div className="card mb-6 grid items-center gap-5 p-5 lg:grid-cols-[1.3fr_auto_1fr_auto_1.2fr]">
        <div className="flex items-center gap-4">
          <ApplianceIcon category={a.category} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-bold">{a.nickname || applianceType(a.category).label}</h2><StatusPill status={r.status} /></div>
            <p className="text-sm text-muted">{[a.brand, a.model, a.capacity].filter(Boolean).join(" · ")}</p>
            <p className="text-sm">Repair ID <b>{r.code}</b> · {r.title}</p>
          </div>
        </div>
        <span className="hidden h-14 border-l border-lilac-200 lg:block" />
        <div className="text-sm"><div className="flex items-center gap-1.5 font-semibold"><CalendarDays className="h-4 w-4 text-plum-600" /> Scheduled visit</div>
          <div className="mt-1">{r.scheduled_at ? fmtDate(r.scheduled_at, true) : "Not scheduled yet"}</div><div className="text-xs text-muted">Reported {fmtDate(r.created_at, true)}</div></div>
        <span className="hidden h-14 border-l border-lilac-200 lg:block" />
        <div className="flex items-center gap-3">
          {tech?.avatar_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={tech.avatar_url} alt="" className="h-14 w-14 rounded-full object-cover" />
            : <span className="grid h-14 w-14 place-items-center rounded-full bg-lilac-200"><User className="h-6 w-6 text-plum-700" /></span>}
          <div className="min-w-0 flex-1"><div className="text-xs text-muted">Assigned technician</div><div className="font-bold">{tech?.full_name ?? "Being assigned"}</div><div className="truncate text-xs text-muted">{tech?.specialty ?? "Service centre will confirm"}{tech?.years_experience ? ` · ${tech.years_experience} yrs` : ""}</div></div>
          {tech?.phone && <>
            <a href={`tel:${tech.phone.replace(/\s/g, "")}`} className="grid h-10 w-10 place-items-center rounded-xl border border-lilac-300 text-plum-700 hover:bg-lilac-100" aria-label={`Call ${tech.full_name}`}><Phone className="h-4 w-4" /></a>
            <a href={`sms:${tech.phone.replace(/\s/g, "")}?body=${encodeURIComponent(`Hi, regarding repair ${r.code}`)}`} className="grid h-10 w-10 place-items-center rounded-xl border border-lilac-300 text-plum-700 hover:bg-lilac-100" aria-label={`Message ${tech.full_name}`}><MessageCircle className="h-4 w-4" /></a>
          </>}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <section className="card p-5">
          <h3 className="mb-4 text-lg font-bold">Repair Progress</h3>
          {r.status === "cancelled" ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">This repair was cancelled.</p> : (
            <ol className="relative space-y-6 border-l-2 border-lilac-200 pl-6">
              {STEPS.map((s) => {
                const doneStep = current > s.step || (current === s.step && s.step === 6);
                const now = current === s.step && s.step !== 6;
                const at = reachedAt(s.step);
                return (
                  <li key={s.step} className="relative">
                    <span className={`absolute top-0 -left-[35px] grid h-6 w-6 place-items-center rounded-full ${doneStep ? "bg-emerald-500 text-white" : now ? "bg-plum-600 text-white ring-4 ring-lilac-200" : "border-2 border-lilac-300 bg-white"}`}>
                      {doneStep ? <Check className="h-3.5 w-3.5" /> : now ? <Clock className="h-3.5 w-3.5" /> : null}
                    </span>
                    <div className={`font-semibold ${!doneStep && !now ? "text-muted" : ""}`}>{s.label}</div>
                    <div className="text-xs text-muted">{now ? `Current · ${STATUS[r.status]?.label}` : at && (doneStep || now) ? fmtDate(at, true) : "Pending"}</div>
                  </li>
                );
              })}
            </ol>
          )}
          <h4 className="mt-6 mb-2 text-sm font-semibold">Activity log</h4>
          <ul className="space-y-1.5 text-sm">
            {(history ?? []).slice().reverse().map((h, i) => (
              <li key={i} className="flex justify-between gap-3"><span>{STATUS[h.to_status]?.label ?? h.to_status}{h.note ? ` — ${h.note}` : ""}</span><span className="shrink-0 text-xs text-muted">{fmtDate(h.created_at, true)}</span></li>
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <RouteMap address={r.visit_address} technician={tech?.full_name ?? null} scheduledAt={r.scheduled_at} status={r.status} />
          {photos.length > 0 && (
            <section className="card p-5">
              <h3 className="mb-3 text-lg font-bold">Your photos</h3>
              <div className="flex flex-wrap gap-3">{photos.map((ph) => ph.url && (
                <a key={ph.id} href={ph.url} target="_blank" rel="noreferrer" className="w-32">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.url} alt={ph.description ?? "Evidence"} className="h-24 w-32 rounded-xl border border-lilac-200 object-cover" />
                  <span className="mt-1 block truncate text-xs text-muted">{ph.description}</span>
                </a>))}</div>
            </section>
          )}
          <section className="card p-5">
            <div className="mb-3 flex items-center gap-2"><Sparkles className="h-5 w-5 text-plum-600" /><h3 className="text-lg font-bold">Investigation Summary</h3>
              <span className="ml-auto pill bg-lilac-100 text-plum-700">AI-generated · not a diagnosis</span></div>
            {brief ? (
              <div className="space-y-3 text-sm">
                <p className="font-semibold">{brief.headline}</p>
                <p className="text-muted">{brief.summary}</p>
                <div><h4 className="font-semibold">Possible causes for the technician to check</h4>
                  <ul className="mt-1 space-y-1">{brief.possible_causes.map((c) => <li key={c.cause}>• {c.cause} <span className="text-xs text-muted">({c.likelihood})</span></li>)}</ul></div>
                <SpeakButton text={`${brief.headline}. ${brief.summary}`} language="en-IN" repairId={r.id} label="Listen" />
              </div>
            ) : (
              <div className="text-sm text-muted">
                {conv?.state === "ready_for_technician" ? "Preparing the case brief…" : `The AI investigation is in progress (${conv?.turn_count ?? 0} turns so far).`}
                <div className="mt-3"><Link href={`/customer/repairs/${r.id}/investigate`} className="btn-primary"><MessageSquare className="h-4 w-4" /> Continue AI Investigation</Link></div>
              </div>
            )}
            {brief && <Link href={`/customer/repairs/${r.id}/investigate`} className="mt-4 inline-flex text-sm font-semibold text-plum-600 hover:underline">View full AI conversation →</Link>}
          </section>

          <section className="card p-5">
            <h3 className="mb-3 text-lg font-bold">Technician & Visit</h3>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="flex gap-3 rounded-xl bg-lilac-50 p-3"><User className="h-5 w-5 text-plum-600" /><div><div className="text-muted">Technician</div><div className="font-semibold">{tech?.full_name ?? "Not yet assigned"}</div></div></div>
              <div className="flex gap-3 rounded-xl bg-lilac-50 p-3"><CalendarDays className="h-5 w-5 text-plum-600" /><div><div className="text-muted">Visit</div><div className="font-semibold">{r.scheduled_at ? fmtDate(r.scheduled_at, true) : "Not scheduled"}</div></div></div>
              <div className="flex gap-3 rounded-xl bg-lilac-50 p-3 sm:col-span-2"><MapPin className="h-5 w-5 text-plum-600" /><div><div className="text-muted">Address</div><div className="font-semibold">{r.visit_address ?? "—"}</div></div></div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {!["completed_verified", "closed_unverified", "cancelled"].includes(r.status) && (
                <Link href={`/customer/repairs/${r.id}/schedule`} className="btn-primary"><CalendarDays className="h-4 w-4" /> {r.scheduled_at ? "Reschedule Visit" : "Schedule a Visit"}</Link>
              )}
              <Link href={`/customer/passport/${a.id}`} className="btn-secondary"><FileText className="h-4 w-4" /> Repair Passport</Link>
              <Link href={`/customer/help?repair=${r.id}`} className="btn-secondary"><Wrench className="h-4 w-4" /> Get Help</Link>
              <CancelButton id={r.id} status={r.status} />
            </div>
          </section>

          {r.status === "completed_verified" && (
            <section className="card p-5">
              <h3 className="mb-2 flex items-center gap-2 text-lg font-bold"><ShieldCheck className="h-5 w-5 text-emerald-600" /> Rate this repair</h3>
              {review ? <p className="text-sm">You rated this repair {review.rating}/5{review.comment ? ` — “${review.comment}”` : ""}.</p> : <ReviewForm repairId={r.id} />}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
