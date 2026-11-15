"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Camera, Keyboard, Mic, Loader2, Plus, Check, AudioLines, Sparkles, ShieldAlert, ArrowRight, RotateCcw } from "lucide-react";
import { ApplianceIcon, applianceType } from "@/components/ui";
import { VoiceRecorder, type Transcription } from "@/components/voice";
import { LANGUAGES } from "@/lib/languages";

type App = { id: string; category: string; brand: string; model: string | null; nickname: string | null };

export function ReportForm({ appliances, defaultAppliance, defaultLanguage }: { appliances: App[]; defaultAppliance?: string; defaultLanguage: string }) {
  const router = useRouter();
  const [applianceId, setApplianceId] = useState(appliances.find((a) => a.id === defaultAppliance)?.id ?? appliances[0].id);
  const [mode, setMode] = useState<"voice" | "text">("voice");
  const [language, setLanguage] = useState(defaultLanguage);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [voice, setVoice] = useState<Transcription | null>(null);
  const [urgency, setUrgency] = useState<"low" | "normal" | "high">("normal");
  const [photos, setPhotos] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const idem = useMemo(() => crypto.randomUUID(), []); // one key per form instance -> no duplicate repairs on double submit

  async function submit() {
    setError(null);
    if (text.trim().length < 3) return setError(mode === "voice" ? "Record your complaint first, or switch to typing." : "Please describe the problem.");
    setBusy(true);
    const res = await fetch("/api/repairs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applianceId, language, urgency, idempotencyKey: idem,
        title: title.trim() || text.trim().slice(0, 80),
        description: text.trim(),
        originalTranscript: voice?.transcript ?? null,
        audioPath: voice?.audioPath ?? null,
        inputMode: voice ? "voice" : "text",
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setBusy(false); return setError(json?.error?.message ?? "Could not create the repair. Please retry."); }
    // Photos are optional evidence; a failed upload never blocks the repair (it is already saved).
    for (const p of photos) {
      const fd = new FormData();
      fd.append("photo", p);
      fd.append("description", `Customer photo: ${title.trim() || text.trim().slice(0, 60)}`);
      await fetch(`/api/repairs/${json.id}/evidence`, { method: "POST", body: fd }).catch(() => {});
    }
    router.push(`/customer/repairs/${json.id}/investigate`);
  }

  const selected = appliances.find((a) => a.id === applianceId)!;

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <section className="card p-5">
          <h2 className="mb-3 font-bold">1. Select appliance</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {appliances.map((a) => (
              <button key={a.id} type="button" onClick={() => setApplianceId(a.id)} aria-pressed={a.id === applianceId}
                className={`relative flex flex-col items-center gap-2 rounded-xl border p-3 text-center text-sm ${a.id === applianceId ? "border-plum-600 bg-lilac-100" : "border-lilac-200 hover:border-lilac-300"}`}>
                {a.id === applianceId && <Check className="absolute top-2 right-2 h-4 w-4 text-plum-600" />}
                <ApplianceIcon category={a.category} size="sm" />
                <span className="font-medium">{a.nickname || applianceType(a.category).label}</span>
                <span className="text-xs text-muted">{a.brand} {a.model ?? ""}</span>
              </button>
            ))}
            <Link href="/customer/appliances/new" className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-plum-500 p-3 text-sm font-semibold text-plum-600 hover:bg-lilac-100"><Plus className="h-5 w-5" /> Add new</Link>
          </div>
        </section>

        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold">2. Describe the problem</h2>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted">Language</span>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="input w-auto py-1.5" disabled={!!voice}>
                {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}{l.status === "experimental" ? " (experimental)" : ""}</option>)}
              </select>
            </label>
          </div>
          <div className="mb-4 inline-flex rounded-xl bg-lilac-100 p-1" role="tablist">
            {([["voice", "Voice Note", Mic], ["text", "Write", Keyboard]] as const).map(([m, l, I]) => (
              <button key={m} role="tab" aria-selected={mode === m} type="button" onClick={() => setMode(m)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${mode === m ? "bg-white text-plum-700 shadow-sm" : "text-muted"}`}><I className="h-4 w-4" /> {l}</button>
            ))}
          </div>

          {mode === "voice" && !voice && (
            <VoiceRecorder language={language} onError={setError} onTranscribed={(t) => { setVoice(t); setText(t.transcript); setError(null); }} />
          )}
          {(mode === "text" || voice) && (
            <div className="space-y-3">
              {voice && (
                <div className="flex items-start gap-2 rounded-xl bg-lilac-50 p-3 text-sm">
                  <AudioLines className="mt-0.5 h-4 w-4 shrink-0 text-plum-600" />
                  <div className="flex-1"><span className="font-semibold">Transcribed by Gnani Prisma.</span> Please check it and correct anything that was misheard — the original is kept too.</div>
                  <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => { setVoice(null); setText(""); }}><RotateCcw className="h-3.5 w-3.5" /> Re-record</button>
                </div>
              )}
              <label className="label" htmlFor="desc">{voice ? "Review transcript" : "What's the problem?"}</label>
              <textarea id="desc" value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={2000} className="input"
                placeholder="e.g. My washing machine is not draining water after the wash cycle." />
              <div>
                <label className="label" htmlFor="title">Short title (optional)</label>
                <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="input" placeholder="e.g. Water not draining" />
              </div>
            </div>
          )}
          <div className="mt-4">
            <span className="label">Photos of the problem (optional · JPG/PNG/WEBP · max 5 MB each)</span>
            <div className="flex flex-wrap items-center gap-3">
              {photos.map((p, i) => (
                <span key={i} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={URL.createObjectURL(p)} alt={p.name} className="h-20 w-20 rounded-xl border border-lilac-200 object-cover" />
                  <button type="button" onClick={() => setPhotos((ps) => ps.filter((_, j) => j !== i))} className="absolute -top-2 -right-2 grid h-6 w-6 place-items-center rounded-full bg-white text-xs shadow" aria-label="Remove photo">✕</button>
                </span>
              ))}
              {photos.length < 3 && (
                <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-lilac-300 text-xs text-plum-700 hover:border-plum-500">
                  <Camera className="h-5 w-5" /> Add photo
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => {
                    const f = e.target.files?.[0]; e.target.value = "";
                    if (!f) return;
                    if (f.size > 5 * 1024 * 1024) return setError("Photos must be under 5 MB.");
                    setPhotos((ps) => [...ps, f]);
                  }} />
                </label>
              )}
            </div>
          </div>
          <div className="mt-4">
            <span className="label">How urgent is it?</span>
            <div className="flex gap-2">
              {(["low", "normal", "high"] as const).map((u) => (
                <button key={u} type="button" onClick={() => setUrgency(u)} aria-pressed={urgency === u}
                  className={`rounded-xl border px-4 py-2 text-sm capitalize ${urgency === u ? "border-plum-600 bg-lilac-100 font-semibold text-plum-700" : "border-lilac-200"}`}>{u}</button>
              ))}
            </div>
          </div>
        </section>

        {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end">
          <button onClick={submit} disabled={busy || text.trim().length < 3} className="btn-primary px-6 py-3">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Start AI Investigation <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="card p-5">
          <h3 className="font-bold">What happens next</h3>
          <ol className="mt-3 space-y-3 text-sm">
            {[
              ["Prisma (Gnani STT)", "turns your voice into text you can correct"],
              ["Gemini (reasoning)", "asks up to 5 focused questions and lists possible causes"],
              ["Timbre (Gnani TTS)", "speaks each question back to you"],
              ["Technician", "receives a case brief and confirms the real diagnosis"],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lilac-100 text-xs font-bold text-plum-700">{i + 1}</span><span><b>{t}</b> {d}</span></li>
            ))}
          </ol>
        </div>
        <div className="card p-5">
          <div className="text-sm text-muted">Selected</div>
          <div className="mt-2 flex items-center gap-3"><ApplianceIcon category={selected.category} size="sm" /><div><div className="font-semibold">{selected.nickname || applianceType(selected.category).label}</div><div className="text-xs text-muted">{selected.brand} {selected.model}</div></div></div>
        </div>
        <div className="card flex gap-3 p-5 text-sm">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
          <p className="text-muted">For your safety, don&apos;t open the appliance or touch wiring. If you smell burning or see sparks, switch off at the wall only if it is safe to do so.</p>
        </div>
      </aside>
    </div>
  );
}
