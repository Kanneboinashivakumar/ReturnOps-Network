import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Sparkles, User, Wrench, FileText, CalendarDays, CircleDot, Download, Activity, CheckCircle2 } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, ApplianceIcon, applianceType, fmtDate, StatusPill } from "@/components/ui";
import { PrintButton } from "./print";

const PROV: Record<string, { label: string; cls: string; icon: typeof User }> = {
  customer_reported: { label: "Customer reported", cls: "bg-amber-100 text-amber-800", icon: User },
  customer_confirmed: { label: "Customer confirmed", cls: "bg-amber-100 text-amber-800", icon: User },
  technician_observed: { label: "Technician observed", cls: "bg-blue-100 text-blue-800", icon: Wrench },
  technician_confirmed: { label: "Technician verified", cls: "bg-emerald-100 text-emerald-800", icon: ShieldCheck },
  expert_advice: { label: "Expert advice", cls: "bg-indigo-100 text-indigo-800", icon: User },
  ai_generated: { label: "AI-generated", cls: "bg-lilac-100 text-plum-700", icon: Sparkles },
  source_document: { label: "Document", cls: "bg-gray-100 text-gray-700", icon: FileText },
  system_event: { label: "System", cls: "bg-gray-100 text-gray-700", icon: CircleDot },
};

// Estimated health from stored history only (no sensors): recent repairs, open issues, warranty and age.
function healthOf(a: { purchase_date: string | null; warranty_expiry: string | null }, reps: { status: string; created_at: string; completed_at: string | null }[]) {
  const yearAgo = Date.now() - 365 * 864e5;
  const open = reps.filter((r) => !["completed_verified", "closed_unverified", "cancelled"].includes(r.status)).length;
  const recent = reps.filter((r) => new Date(r.created_at).getTime() > yearAgo).length;
  const warrantyOk = !!a.warranty_expiry && new Date(a.warranty_expiry).getTime() > Date.now();
  const ageYears = a.purchase_date ? (Date.now() - new Date(a.purchase_date).getTime()) / (365 * 864e5) : null;
  const score = Math.max(20, Math.min(100, Math.round(100 - recent * 10 - open * 15 - (warrantyOk ? 0 : 8) - (ageYears && ageYears > 5 ? 10 : 0))));
  const lastVerified = reps.filter((r) => r.completed_at && r.status === "completed_verified").map((r) => r.completed_at!).sort().pop() ?? null;
  return { score, open, recent, warrantyOk, ageYears, lastVerified };
}

// Safe, general owner guidance per appliance type (no internal procedures).
const CARE: Record<string, string[]> = {
  washing_machine: ["Clean the detergent drawer and door gasket monthly", "Leave the door ajar after washes to prevent odour", "Don't overload the drum beyond the rated capacity", "Check inlet/drain hoses for kinks or visible leaks"],
  refrigerator: ["Keep fridge at 3–5 °C and freezer at −18 °C", "Leave a gap behind the unit for airflow", "Wipe door seals so they close tightly", "Avoid blocking internal air vents with food"],
  air_conditioner: ["Clean or wash the indoor air filters every 2–4 weeks", "Keep the outdoor unit free of leaves and debris", "Use 24–26 °C for efficient cooling", "Book a professional service before summer"],
  television: ["Use a surge protector, especially during storms", "Keep vents clear for ventilation", "Clean the screen with a dry microfibre cloth", "Keep firmware updated from the settings menu"],
  microwave: ["Use only microwave-safe containers — no metal", "Wipe the interior after spills", "Never run it empty", "Stop using it if you see sparks or smell burning"],
  water_purifier: ["Replace filters on the manufacturer's schedule", "Sanitise the storage tank as advised by the maker", "Watch for slower flow or a change in taste", "Book a service if it leaks"],
  default: ["Keep the appliance clean and well ventilated", "Use a stable, properly earthed power socket", "Follow the manufacturer's usage limits", "Book a technician at the first sign of unusual noise or smell"],
};

// Repair Passport (REF-043). Timeline is built only from stored events, each labelled with its provenance.
export default async function PassportPage(props: PageProps<"/customer/passport/[id]">) {
  const { id } = await props.params;
  const { sb } = await requireRole("customer");
  const { data: a } = await sb.from("appliances").select("*").eq("id", id).maybeSingle();
  if (!a) notFound();
  const [{ data: events }, { data: repairs }, { data: docs }, { data: all }] = await Promise.all([
    sb.from("passport_events").select("id, event_type, summary, provenance, created_at, repair_id").eq("appliance_id", id).order("created_at", { ascending: false }),
    sb.from("repair_requests").select("id, code, title, status, created_at, completed_at").eq("appliance_id", id).order("created_at", { ascending: false }),
    sb.from("appliance_documents").select("id, file_name, kind, created_at, storage_path").eq("appliance_id", id),
    sb.from("appliances").select("id, category, brand, nickname").order("created_at", { ascending: false }),
  ]);
  const signed = await Promise.all((docs ?? []).map(async (d) => ({ ...d, url: (await sb.storage.from("documents").createSignedUrl(d.storage_path, 600)).data?.signedUrl })));
  const today = new Date().toISOString().slice(0, 10);
  const verified = (events ?? []).filter((e) => e.provenance === "technician_confirmed").length;
  const completed = (repairs ?? []).filter((r) => r.status === "completed_verified").length;
  const health = healthOf(a, repairs ?? []);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: "Repair Passport" }]} title="Repair Passport"
        subtitle="A lifelong, provenance-labelled service history for your appliance."
        action={<div className="flex gap-2 print:hidden"><PrintButton /><Link href={`/customer/report?appliance=${a.id}`} className="btn-primary"><Wrench className="h-4 w-4" /> Report Issue</Link></div>} />

      {(all?.length ?? 0) > 1 && (
        <div className="mb-4 flex flex-wrap gap-2 print:hidden">
          {all!.map((x) => <Link key={x.id} href={`/customer/passport/${x.id}`} className={`pill px-3 py-1.5 ${x.id === id ? "bg-plum-600 text-white" : "border border-lilac-200 bg-white"}`}>{x.nickname || `${x.brand} ${applianceType(x.category).label}`}</Link>)}
        </div>
      )}

      <div className="card mb-6 grid gap-6 p-6 md:grid-cols-[auto_1fr_auto]">
        <ApplianceIcon category={a.category} size="lg" />
        <div>
          <h2 className="text-2xl font-bold">{a.nickname || `${a.brand} ${applianceType(a.category).label}`}</h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-4">
            {[["Brand", a.brand], ["Model", a.model], ["Serial", a.serial_number], ["Capacity", a.capacity], ["Purchased", fmtDate(a.purchase_date)], ["Retailer", a.retailer], ["Warranty", a.warranty_expiry ? `${a.warranty_expiry >= today ? "Until" : "Expired"} ${fmtDate(a.warranty_expiry)}` : "Not provided"], ["Location", a.location]].map(([k, v]) => (
              <div key={k}><dt className="text-muted">{k}</dt><dd className="font-medium">{v || "—"}</dd></div>
            ))}
          </dl>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center md:grid-cols-1">
          <div className="rounded-xl bg-lilac-50 px-4 py-2"><div className="text-2xl font-bold">{repairs?.length ?? 0}</div><div className="text-xs text-muted">Repairs</div></div>
          <div className="rounded-xl bg-emerald-50 px-4 py-2"><div className="text-2xl font-bold text-emerald-700">{completed}</div><div className="text-xs text-muted">Verified complete</div></div>
          <div className="rounded-xl bg-lilac-50 px-4 py-2"><div className="text-2xl font-bold">{verified}</div><div className="text-xs text-muted">Technician-verified entries</div></div>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
        <section className="card p-5">
          <h3 className="mb-4 text-lg font-bold">Service History</h3>
          {!events?.length ? <p className="text-sm text-muted">No events yet.</p> : (
            <ol className="relative space-y-5 border-l-2 border-lilac-200 pl-6">
              {events.map((e) => {
                const p = PROV[e.provenance] ?? PROV.system_event;
                return (
                  <li key={e.id} className="relative">
                    <span className="absolute top-0.5 -left-[33px] grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-plum-600"><p.icon className="h-2.5 w-2.5 text-white" /></span>
                    <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{e.summary}</span><span className={`pill ${p.cls}`}>{p.label}</span></div>
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-muted"><CalendarDays className="h-3 w-3" /> {fmtDate(e.created_at, true)}
                      {e.repair_id && <> · <Link className="text-plum-600 hover:underline" href={`/customer/repairs/${e.repair_id}`}>view repair</Link></>}</div>
                  </li>
                );
              })}
            </ol>
          )}
          <p className="mt-6 rounded-xl bg-lilac-50 p-3 text-xs text-muted">Only entries labelled <b>Technician verified</b> represent confirmed repair work. AI-generated entries are investigation suggestions.</p>
        </section>
        <section className="card p-5">
          <h3 className="mb-4 text-lg font-bold">Ownership at a glance</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Age", a.purchase_date ? `${Math.max(0, Math.floor((new Date().getTime() - new Date(a.purchase_date).getTime()) / (365.25 * 864e5) * 10) / 10)} yrs` : "—"],
              ["Warranty left", a.warranty_expiry ? (new Date(a.warranty_expiry) > new Date() ? `${Math.ceil((new Date(a.warranty_expiry).getTime() - new Date().getTime()) / 864e5)} days` : "Expired") : "Unknown"],
              ["Documents", String(signed.length)],
              ["Repairs logged", String(repairs?.length ?? 0)],
            ].map(([k, v]) => <div key={k} className="rounded-xl bg-lilac-50 p-3"><div className="text-xs text-muted">{k}</div><div className="mt-1 text-lg font-bold">{v}</div></div>)}
          </div>
        </section>
        <section className="card p-5">
          <h3 className="mb-1 text-lg font-bold">Care tips for your {applianceType(a.category).label.toLowerCase()}</h3>
          <p className="mb-3 text-xs text-muted">General, safe owner checks — never open the appliance or touch wiring; book a technician for anything inside.</p>
          <ul className="grid gap-2 sm:grid-cols-2">{(CARE[a.category] ?? CARE.default).map((t) => (
            <li key={t} className="flex gap-2 rounded-xl border border-lilac-200 p-3 text-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-plum-600" />{t}</li>
          ))}</ul>
          <Link href={`/customer/report?appliance=${a.id}`} className="btn-secondary mt-4"><Wrench className="h-4 w-4" /> Something not right? Report it</Link>
        </section>
        </div>
        <div className="space-y-6">
          <section className="card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-lg font-bold"><Activity className="h-5 w-5 text-plum-600" /> Appliance Health</h3>
            <div className="grid items-center gap-4 sm:grid-cols-[150px_1fr]">
              <div className="relative mx-auto h-[86px] w-[150px]">
                <svg viewBox="0 0 150 86" className="h-full w-full" aria-hidden><path d="M12 80 A63 63 0 0 1 138 80" fill="none" stroke="#eee6f3" strokeWidth="14" strokeLinecap="round" />
                  <path d="M12 80 A63 63 0 0 1 138 80" fill="none" stroke={health.score >= 70 ? "#7c3aed" : health.score >= 45 ? "#f59e0b" : "#ef4444"} strokeWidth="14" strokeLinecap="round" pathLength={100} strokeDasharray={`${health.score} 100`} /></svg>
                <div className="absolute inset-x-0 bottom-0 text-center"><div className="text-3xl font-extrabold">{health.score}%</div><div className="text-xs text-muted">Health score</div></div>
              </div>
              <ul className="space-y-1.5 text-sm">
                {[[health.open === 0, "Open issues", health.open === 0 ? "None" : `${health.open} open`], [health.warrantyOk, "Warranty", health.warrantyOk ? "Active" : a.warranty_expiry ? "Expired" : "Unknown"], [health.recent < 2, "Repairs (12 months)", String(health.recent)], [!!health.lastVerified, "Last verified service", health.lastVerified ? fmtDate(health.lastVerified) : "—"]].map(([ok, k, v]) => (
                  <li key={k as string} className="flex items-center gap-2"><CheckCircle2 className={`h-4 w-4 ${ok ? "text-emerald-500" : "text-amber-500"}`} /><span className="flex-1">{k as string}</span><span className={`pill ${ok ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>{v as string}</span></li>
                ))}
              </ul>
            </div>
            <p className="mt-3 text-xs text-muted">Estimated from this passport&apos;s records (repairs, open issues, warranty, age) — not a sensor reading.</p>
          </section>
          <section className="card p-5">
            <h3 className="mb-3 text-lg font-bold">Repairs</h3>
            {!repairs?.length ? <p className="text-sm text-muted">No repairs reported for this appliance.</p> : (
              <ul className="space-y-2">{repairs.map((r) => (
                <li key={r.id}><Link href={`/customer/repairs/${r.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-lilac-200 p-3 hover:border-lilac-300">
                  <span><span className="block text-sm font-semibold">{r.title}</span><span className="text-xs text-muted">{r.code} · {fmtDate(r.created_at)}</span></span><StatusPill status={r.status} /></Link></li>
              ))}</ul>
            )}
          </section>
          <section className="card p-5">
            <h3 className="mb-3 text-lg font-bold">Documents</h3>
            {!signed.length ? <p className="text-sm text-muted">No documents uploaded.</p> : (
              <ul className="space-y-2">{signed.map((d) => (
                <li key={d.id} className="flex items-center gap-3 rounded-xl border border-lilac-200 p-3 text-sm">
                  <FileText className="h-5 w-5 text-plum-600" /><span className="flex-1 truncate">{d.file_name}<span className="block text-xs text-muted capitalize">{d.kind} · {fmtDate(d.created_at)}</span></span>
                  {d.url && <a href={d.url} target="_blank" rel="noreferrer" className="btn-ghost px-2 py-1"><Download className="h-4 w-4" /></a>}
                </li>
              ))}</ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
