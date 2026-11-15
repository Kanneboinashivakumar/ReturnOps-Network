import { Mic, Sparkles, AudioLines, BarChart3 } from "lucide-react";

type AI = { calls: number; success: number | null; medianMs: number | null };

/** Weekly requests (bars) vs resolved (line), from stored repairs. */
export function TrendChart({ trend, title = "Service Trends" }: { trend: { label: string; requests: number; resolved: number }[]; title?: string }) {
  const max = Math.max(1, ...trend.map((t) => Math.max(t.requests, t.resolved)));
  const W = 100 / trend.length;
  const pts = trend.map((t, i) => `${i * W + W / 2},${100 - (t.resolved / max) * 85}`).join(" ");
  return (
    <section className="card p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold"><BarChart3 className="h-5 w-5 text-plum-600" /> {title}</h2>
        <div className="flex gap-4 text-xs"><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-violet-500" />Requests</span><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Resolved</span></div>
      </div>
      <div className="relative h-52">
        <div className="absolute inset-0 flex items-end">
          {trend.map((t) => (
            <div key={t.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1 px-2">
              <span className="text-xs font-semibold">{t.requests || ""}</span>
              <div className="w-full max-w-14 rounded-t-lg bg-gradient-to-t from-violet-600 to-violet-300" style={{ height: `${(t.requests / max) * 85}%`, minHeight: t.requests ? 4 : 0 }} />
            </div>
          ))}
        </div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <polyline points={pts} fill="none" stroke="#10b981" strokeWidth="2" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2.5 }} />
        </svg>
      </div>
      <div className="mt-2 flex">{trend.map((t) => <span key={t.label} className="flex-1 text-center text-xs text-muted">wk {t.label}</span>)}</div>
    </section>
  );
}

/** AI pipeline usage measured from ai_model_runs (no invented accuracy numbers). */
export function AIPipelineCard({ stt, reasoning, tts, title = "AI Pipeline Insights" }: { stt: AI; reasoning: AI; tts: AI; title?: string }) {
  const cols: [typeof Mic, string, string, AI, string][] = [[Mic, "Prisma", "Speech-to-Text", stt, "Transcriptions"], [Sparkles, "Gemini", "Reasoning", reasoning, "Case analyses"], [AudioLines, "Timbre", "Text-to-Speech", tts, "Spoken replies"]];
  return (
    <section className="card p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Sparkles className="h-5 w-5 text-plum-600" /> {title}</h2>
      <p className="text-xs text-muted">Live usage from logged model calls for your institution&apos;s repairs.</p>
      <div className="mt-4 grid grid-cols-3 divide-x divide-lilac-200 text-center">
        {cols.map(([I, n, d, v, l]) => (
          <div key={n} className="px-2">
            <I className="mx-auto h-7 w-7 text-plum-600" />
            <div className="mt-1 font-bold">{n}</div><div className="text-[11px] text-muted">{d}</div>
            <div className="mt-2 text-2xl font-extrabold">{v.calls}</div><div className="text-xs text-muted">{l}</div>
            <div className="mt-2 flex flex-wrap justify-center gap-1">
              <span className="pill bg-emerald-100 text-emerald-700">{v.success !== null ? `${v.success}% ok` : "—"}</span>
              <span className="pill bg-lilac-100 text-plum-700">{v.medianMs !== null ? `${(v.medianMs / 1000).toFixed(1)} s` : "—"}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
