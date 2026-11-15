import Link from "next/link";
import { Sparkles } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, StatusPill, EmptyState, fmtDate } from "@/components/ui";

// AI Case Briefs (REF-054): every case brief visible to this technician (queue + assigned).
export default async function BriefsPage() {
  const { sb } = await requireRole("technician");
  const { data } = await sb.from("repair_requests").select("id, code, title, status, case_brief, created_at").not("case_brief", "is", null).order("created_at", { ascending: false });
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader crumbs={[{ label: "Technician Workspace" }, { label: "AI Case Briefs" }]} title="AI Case Briefs" subtitle="Structured briefs built by Gemini from Prisma-transcribed customer intake. Suggestions only — you confirm the diagnosis." />
      {!data?.length ? <div className="card"><EmptyState icon={Sparkles} title="No briefs yet" text="Briefs appear when a customer completes the AI investigation." /></div> : (
        <div className="grid gap-4 md:grid-cols-2">{data.map((r) => {
          const b = r.case_brief as { headline: string; summary: string; possible_causes: { cause: string; likelihood: string }[]; urgency: string };
          return (
            <Link key={r.id} href={`/technician/jobs/${r.id}`} className="card p-5 hover:border-lilac-300">
              <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted">{r.code} · {fmtDate(r.created_at)}</span><StatusPill status={r.status} /></div>
              <h2 className="mt-2 font-bold">{b.headline}</h2>
              <p className="mt-1 line-clamp-3 text-sm text-muted">{b.summary}</p>
              <div className="mt-3 flex flex-wrap gap-1">{b.possible_causes.slice(0, 3).map((c) => <span key={c.cause} className="pill bg-lilac-100 text-plum-700">{c.cause}</span>)}</div>
            </Link>
          );
        })}</div>
      )}
    </div>
  );
}
