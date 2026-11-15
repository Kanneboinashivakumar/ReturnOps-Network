import Link from "next/link";
import { ShieldCheck, Timer, AlertTriangle, Star, Cpu } from "lucide-react";
import { institutionData, hoursSince, SLA_HOURS } from "@/lib/admin-data";
import { PageHeader, StatCard, StatusPill, ACTIVE_STATUSES } from "@/components/ui";

// Quality & Operations Monitoring (REF-049): SLA risk, verification, ratings and AI pipeline health — all from stored records.
export default async function QualityPage() {
  const { sb, repairs } = await institutionData();
  const ids = repairs.map((r) => r.id);
  const [{ data: reviews }, { data: runs }] = await Promise.all([
    ids.length ? sb.from("repair_reviews").select("rating").in("repair_id", ids) : Promise.resolve({ data: [] as { rating: number }[] }),
    ids.length ? sb.from("ai_model_runs").select("task, model, status, latency_ms").in("repair_id", ids) : Promise.resolve({ data: [] as { task: string; model: string; status: string; latency_ms: number | null }[] }),
  ]);
  const done = repairs.filter((r) => r.status === "completed_verified");
  const unassignedLate = repairs.filter((r) => r.status === "ready_for_technician" && !r.assigned_technician_id && hoursSince(r.updated_at) > SLA_HOURS.assign);
  const openLate = repairs.filter((r) => ACTIVE_STATUSES.includes(r.status) && hoursSince(r.created_at) > SLA_HOURS.complete);
  const ratings = (reviews ?? []).map((r) => r.rating);
  const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : "—";
  const groups = new Map<string, { n: number; ok: number; ms: number[] }>();
  for (const r of runs ?? []) {
    const k = `${r.task.toUpperCase()} · ${r.model}`;
    const g = groups.get(k) ?? { n: 0, ok: 0, ms: [] };
    g.n++; if (r.status === "success") { g.ok++; if (r.latency_ms) g.ms.push(r.latency_ms); }
    groups.set(k, g);
  }
  const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : null);
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader crumbs={[{ label: "Institution Workspace" }, { label: "Quality & Operations" }]} title="Quality & Operations Monitoring"
        subtitle={`SLA targets: assign within ${SLA_HOURS.assign} h of case brief, complete within ${SLA_HOURS.complete} h of report.`} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ShieldCheck} value={done.length} label="Verified completions (all checks passed)" tone="green" />
        <StatCard icon={AlertTriangle} value={unassignedLate.length} label="Assignment SLA breached" tone="amber" />
        <StatCard icon={Timer} value={openLate.length} label="Completion SLA breached" tone="amber" />
        <StatCard icon={Star} value={avg} label={`Avg customer rating (${ratings.length})`} tone="blue" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">SLA alerts</h2>
          {![...unassignedLate, ...openLate].length ? <p className="text-sm text-muted">No SLA breaches.</p> : (
            <ul className="space-y-2 text-sm">{[...unassignedLate, ...openLate].map((r) => (
              <li key={r.id}><Link href={`/admin/requests/${r.id}`} className="flex items-center justify-between rounded-lg bg-amber-50 p-3"><span>{r.code} · {r.title}</span><StatusPill status={r.status} /></Link></li>
            ))}</ul>
          )}
        </section>
        <section className="card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Cpu className="h-5 w-5 text-plum-600" /> AI pipeline health</h2>
          {!groups.size ? <p className="text-sm text-muted">No AI calls recorded yet.</p> : (
            <table className="w-full text-sm"><thead className="text-left text-muted"><tr><th className="py-1">Model</th><th>Calls</th><th>Success</th><th className="text-right">Median latency</th></tr></thead>
              <tbody>{[...groups.entries()].map(([k, g]) => { const m = median(g.ms); return <tr key={k} className="border-t border-lilac-200"><td className="py-2">{k}</td><td>{g.n}</td><td>{Math.round((g.ok / g.n) * 100)}%</td><td className="text-right">{m ? `${(m / 1000).toFixed(1)} s` : "—"}</td></tr>; })}</tbody></table>
          )}
          <p className="mt-3 text-xs text-muted">Measured from logged provider calls (Gnani Prisma STT, Gnani Timbre TTS, Google Gemini reasoning).</p>
        </section>
      </div>
    </div>
  );
}
