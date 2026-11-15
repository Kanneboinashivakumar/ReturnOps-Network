import { notFound } from "next/navigation";
import { MessageSquare, Sparkles, Wrench, CheckCircle2, Check } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, ApplianceIcon, applianceType } from "@/components/ui";
import { technicianDirectory } from "@/lib/technicians";
import { ScheduleForm } from "./form";

// Schedule a Visit (REF-042): choose a technician (real profiles + ratings), date/slot and address.
export default async function SchedulePage(props: PageProps<"/customer/repairs/[id]/schedule">) {
  const { id } = await props.params;
  const { sb, profile } = await requireRole("customer");
  const { data: r } = await sb.from("repair_requests").select("id, code, title, description, status, scheduled_at, visit_address, institution_id, assigned_technician_id, case_brief, appliance:appliances(category, brand, model, capacity, nickname)").eq("id", id).maybeSingle();
  if (!r) notFound();
  const techs = r.institution_id ? await technicianDirectory(r.institution_id) : [];
  const address = r.visit_address ?? [profile.address, profile.city].filter(Boolean).join(", ");
  const a = r.appliance as unknown as { category: string; brand: string; model: string | null; capacity: string | null; nickname: string | null };
  const brief = r.case_brief as null | { headline: string; possible_causes: { cause: string; likelihood: string }[]; recommended_checks: string[] };
  const canChoose = ["ready_for_technician", "assigned"].includes(r.status);
  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: r.code, href: `/customer/repairs/${id}` }, { label: "Schedule a Visit" }]}
          title="Schedule a Visit" subtitle="Book a verified technician based on your AI investigation." />
        <ol className="flex items-center gap-3 text-xs">
          {["Details", "Investigation", "Schedule"].map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className={`grid h-9 w-9 place-items-center rounded-full font-bold ${i < 2 ? "bg-plum-500 text-white" : "bg-plum-800 text-white"}`}>{i < 2 ? <Check className="h-4 w-4" /> : 3}</span>
              <span className={i === 2 ? "font-semibold" : "text-muted"}>{s}</span>{i < 2 && <span className="h-px w-8 bg-plum-300" />}
            </li>
          ))}
        </ol>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <ScheduleForm repairId={r.id} defaultAddress={address} current={r.scheduled_at} canChoose={canChoose} currentTech={r.assigned_technician_id}
          techs={techs.map((t) => ({ id: t.id, name: t.full_name, avatar: t.avatar_url, specialty: t.specialty, years: t.years_experience, rating: t.rating, reviews: t.reviews, completed: t.completed, open: t.open, area: t.service_area }))} />
        <aside className="card h-fit p-5">
          <div className="flex items-center gap-3">
            <ApplianceIcon category={a.category} size="lg" />
            <div className="flex-1"><div className="font-bold">{a.nickname || applianceType(a.category).label}</div><div className="text-sm text-muted">{[a.brand, a.model, a.capacity].filter(Boolean).join(" · ")}</div></div>
            {brief && <span className="pill bg-emerald-100 text-emerald-700"><CheckCircle2 className="h-3 w-3" /> Investigated</span>}
          </div>
          <h3 className="mt-5 flex items-center gap-2 font-bold"><Sparkles className="h-4 w-4 text-plum-600" /> Investigation Summary</h3>
          <div className="mt-3 space-y-3 text-sm">
            <div><div className="flex items-center gap-1.5 font-semibold"><MessageSquare className="h-4 w-4 text-plum-600" /> Reported issue</div><p className="mt-1 rounded-lg bg-lilac-50 p-2 text-muted">{r.description}</p></div>
            {brief && <div><div className="font-semibold">Likely causes <span className="text-xs font-normal text-muted">(Gemini · suggestion)</span></div>
              <ul className="mt-1 rounded-lg bg-lilac-50 p-2">{brief.possible_causes.slice(0, 3).map((c) => <li key={c.cause}>• {c.cause} <span className="text-xs text-muted">({c.likelihood})</span></li>)}</ul></div>}
            {brief?.recommended_checks?.[0] && <div className="flex gap-2 rounded-xl bg-lilac-100 p-3"><Wrench className="h-4 w-4 shrink-0 text-plum-600" /><div><div className="font-semibold">Next step</div><p className="text-muted">A technician will {brief.recommended_checks[0].charAt(0).toLowerCase() + brief.recommended_checks[0].slice(1)}</p></div></div>}
          </div>
        </aside>
      </div>
    </div>
  );
}
