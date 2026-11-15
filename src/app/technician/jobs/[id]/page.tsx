import { notFound } from "next/navigation";
import { Sparkles, User, Mic, ShieldAlert, MapPin, CalendarDays, Wrench } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatusPill, ApplianceIcon, applianceType, fmtDate } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";
import { SpeakButton } from "@/components/voice";
import { AcceptButton } from "../../client";
import { JobActions, WorkLogForm, Checklist } from "./client";

type Brief = { headline: string; summary: string; symptoms: string[]; customer_reported_facts: string[]; possible_causes: { cause: string; likelihood: string; evidence: string }[]; recommended_checks: string[]; parts_to_consider: string[]; safety_notes: string[]; open_questions: string[]; urgency: string };

const KIND: Record<string, string> = { observation: "Observation", root_cause: "Root cause (confirmed)", action: "Repair action", part: "Part used", test: "Test result", expert_advice: "Expert advice", note: "Note" };

// AI Case Brief + job workspace (REF-054 / REF-032 detail).
export default async function JobDetail(props: PageProps<"/technician/jobs/[id]">) {
  const { id } = await props.params;
  const { sb, user } = await requireRole("technician");
  const { data: r } = await sb.from("repair_requests")
    .select("*, appliance:appliances(category, brand, model, serial_number, capacity, purchase_date, warranty_expiry), customer:profiles!repair_requests_customer_id_fkey(full_name, phone, preferred_language)")
    .eq("id", id).maybeSingle();
  if (!r) notFound();
  const [{ data: msgs }, { data: log }, { data: checks }] = await Promise.all([
    sb.from("ai_messages").select("id, role, text, original_transcript, input_mode, created_at").eq("repair_id", id).order("created_at"),
    sb.from("repair_work_log").select("id, kind, text, provenance, created_at, author:profiles(full_name)").eq("repair_id", id).order("created_at"),
    sb.from("quality_checks").select("check_name, passed, confirmed_at").eq("repair_id", id).order("check_name"),
  ]);
  const a = r.appliance as { category: string; brand: string; model: string | null; serial_number: string | null; capacity: string | null; purchase_date: string | null; warranty_expiry: string | null };
  const c = r.customer as { full_name: string; phone: string | null; preferred_language: string } | null;
  const brief = r.case_brief as Brief | null;
  const mine = r.assigned_technician_id === user.id;
  const [{ data: ev }, { data: parts }] = await Promise.all([
    sb.from("repair_evidence").select("id, storage_path, description, created_at").eq("repair_id", id),
    sb.from("repair_parts").select("id, qty, status, item:inventory_items(name, sku, unit_price)").eq("repair_id", id),
  ]);
  const photos = await Promise.all((ev ?? []).map(async (e) => ({ ...e, url: (await sb.storage.from("evidence").createSignedUrl(e.storage_path, 600)).data?.signedUrl })));

  return (
    <div className="mx-auto max-w-7xl">
      <RealtimeRefresh table="repair_requests" filter={`id=eq.${id}`} />
      <PageHeader crumbs={[{ label: "Technician Workspace" }, { label: "My Jobs", href: "/technician/jobs" }, { label: r.code }]} title={r.title}
        action={<div className="flex items-center gap-2"><StatusPill status={r.status} />{!r.assigned_technician_id && r.status === "ready_for_technician" && <AcceptButton id={r.id} goTo />}</div>} />

      <div className="card mb-6 grid gap-4 p-5 md:grid-cols-[auto_1fr_1fr_1fr]">
        <ApplianceIcon category={a.category} size="lg" />
        <div><div className="text-sm text-muted">Appliance</div><div className="font-semibold">{a.brand} {applianceType(a.category).label}</div><div className="text-sm text-muted">{[a.model, a.capacity, a.serial_number && `S/N ${a.serial_number}`].filter(Boolean).join(" · ") || "Model not provided"}</div>
          <div className="text-xs text-muted">Warranty: {a.warranty_expiry ? fmtDate(a.warranty_expiry) : "unknown"} (customer-provided, unverified)</div></div>
        <div><div className="text-sm text-muted">Customer</div><div className="flex items-center gap-1 font-semibold"><User className="h-4 w-4" />{c?.full_name ?? "—"}</div><div className="text-sm text-muted">{mine ? c?.phone ?? "No phone" : "Contact shown after you accept"}</div></div>
        <div><div className="flex items-center gap-1 text-sm text-muted"><CalendarDays className="h-4 w-4" /> Visit</div><div className="font-semibold">{r.scheduled_at ? fmtDate(r.scheduled_at, true) : "Not scheduled"}</div>
          <div className="flex gap-1 text-sm text-muted"><MapPin className="h-4 w-4 shrink-0" />{mine ? r.visit_address ?? "—" : "Shown after accept"}</div></div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <section className="card p-5">
            <div className="mb-3 flex items-center gap-2"><Sparkles className="h-5 w-5 text-plum-600" /><h2 className="text-lg font-bold">AI Case Brief</h2><span className="ml-auto pill bg-lilac-100 text-plum-700">Gemini · suggestions only</span></div>
            {!brief ? <p className="text-sm text-muted">The customer&apos;s AI intake is still in progress.</p> : (
              <div className="space-y-4 text-sm">
                <div><p className="text-base font-semibold">{brief.headline}</p><p className="mt-1 text-muted">{brief.summary}</p></div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div><h3 className="font-semibold">Customer-reported facts</h3><ul className="mt-1 list-disc space-y-0.5 pl-5">{brief.customer_reported_facts.map((f) => <li key={f}>{f}</li>)}</ul></div>
                  <div><h3 className="font-semibold">Symptoms</h3><ul className="mt-1 list-disc space-y-0.5 pl-5">{brief.symptoms.map((f) => <li key={f}>{f}</li>)}</ul></div>
                </div>
                <div><h3 className="font-semibold">Possible causes (unconfirmed)</h3>
                  <ul className="mt-1 space-y-2">{brief.possible_causes.map((p) => <li key={p.cause} className="rounded-lg bg-lilac-50 p-2"><b>{p.cause}</b> <span className="pill bg-white text-plum-700">{p.likelihood}</span><div className="text-muted">{p.evidence}</div></li>)}</ul></div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div><h3 className="font-semibold">Recommended checks</h3><ol className="mt-1 list-decimal space-y-0.5 pl-5">{brief.recommended_checks.map((f) => <li key={f}>{f}</li>)}</ol></div>
                  <div><h3 className="font-semibold">Parts to consider</h3><ul className="mt-1 list-disc space-y-0.5 pl-5">{brief.parts_to_consider.length ? brief.parts_to_consider.map((f) => <li key={f}>{f}</li>) : <li>None suggested</li>}</ul></div>
                </div>
                {!!brief.safety_notes.length && <div className="flex gap-2 rounded-xl bg-amber-50 p-3 text-amber-800"><ShieldAlert className="h-4 w-4 shrink-0" /><span>{brief.safety_notes.join(" ")}</span></div>}
                {!!brief.open_questions.length && <div><h3 className="font-semibold">Open questions</h3><p className="text-muted">{brief.open_questions.join(" · ")}</p></div>}
                <SpeakButton text={`${brief.headline}. ${brief.summary}. Recommended checks: ${brief.recommended_checks.join(". ")}`} language="en-IN" repairId={r.id} label="Read brief aloud" />
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-3 text-lg font-bold">Customer Evidence</h2>
            {!photos.length ? <p className="text-sm text-muted">No photos were attached by the customer.</p> : (
              <div className="flex flex-wrap gap-3">{photos.map((p) => p.url && (
                <a key={p.id} href={p.url} target="_blank" rel="noreferrer" className="w-40">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.description ?? "Customer photo"} className="h-28 w-40 rounded-xl border border-lilac-200 bg-white object-contain" />
                  <span className="mt-1 block text-xs text-muted">{p.description}</span>
                </a>))}</div>
            )}
            {!!parts?.length && (<>
              <h3 className="mt-4 mb-2 font-semibold">Parts for this job</h3>
              <ul className="space-y-1 text-sm">{parts.map((p) => { const it = p.item as unknown as { name: string; sku: string; unit_price: number }; return <li key={p.id} className="flex justify-between rounded-lg bg-lilac-50 px-3 py-2"><span>{it.name} × {p.qty} <span className="text-xs text-muted">{it.sku}</span></span><span className="pill bg-white text-plum-700 capitalize">{p.status}</span></li>; })}</ul>
            </>)}
          </section>

          <section className="card p-5">
            <h2 className="mb-3 text-lg font-bold">Customer Intake Conversation</h2>
            <ul className="space-y-2 text-sm">{(msgs ?? []).map((m) => (
              <li key={m.id} className={`rounded-xl p-3 ${m.role === "customer" ? "bg-plum-600/5" : "bg-lilac-50"}`}>
                <div className="mb-0.5 flex items-center gap-1 text-xs font-semibold text-muted">{m.role === "customer" ? <>{m.input_mode === "voice" && <Mic className="h-3 w-3" />}Customer{m.input_mode === "voice" ? " (Prisma transcript)" : ""}</> : "AI assistant (Gemini)"} · {fmtDate(m.created_at, true)}</div>
                <p>{m.text}</p>
                {m.original_transcript && m.original_transcript !== m.text && <p className="mt-1 text-xs text-muted">Original transcript: “{m.original_transcript}”</p>}
              </li>
            ))}</ul>
          </section>
        </div>

        <div className="space-y-6">
          {mine && <JobActions id={r.id} status={r.status} />}
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Wrench className="h-5 w-5 text-plum-600" /> Work Log</h2>
            {!log?.length ? <p className="mb-3 text-sm text-muted">No entries yet.</p> : (
              <ul className="mb-4 space-y-2 text-sm">{log.map((l) => (
                <li key={l.id} className="rounded-xl border border-lilac-200 p-3"><div className="text-xs font-semibold text-plum-700">{KIND[l.kind]} · {(l.author as unknown as { full_name: string })?.full_name} · {fmtDate(l.created_at, true)}</div><p>{l.text}</p></li>
              ))}</ul>
            )}
            {mine && !["completed_verified", "cancelled"].includes(r.status) && <WorkLogForm id={r.id} />}
          </section>
          {mine && r.status === "awaiting_quality_check" && <Checklist id={r.id} checks={checks ?? []} />}
          {r.status === "completed_verified" && <section className="card bg-emerald-50 p-5 text-sm text-emerald-800">Completed and verified on {fmtDate(r.completed_at, true)}. The customer&apos;s Repair Passport has been updated.</section>}
        </div>
      </div>
    </div>
  );
}
