"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AudioLines, Mic, Sparkles, Volume2, ArrowRight, Send, Loader2, User, Check, AlertTriangle, RotateCcw, CalendarDays, FileText, Info, ShieldAlert, Layers } from "lucide-react";
import { ApplianceIcon, applianceType } from "@/components/ui";
import { VoiceRecorder, AudioChip, SpeakButton, type Transcription } from "@/components/voice";

type Msg = { id: string; role: string; text: string; original_transcript: string | null; input_mode: string; tts_audio_path: string | null; quick_replies: string[] | null; created_at: string };
type Inv = {
  symptoms: string[]; missing_information: string[]; possible_causes: { cause: string; likelihood: string; why: string }[];
  confidence: number; uncertainty_note: string; safe_next_step: string; safety_flags: string[]; customer_summary: string;
};
type Repair = { id: string; code: string; title: string; status: string; language: string; case_brief: unknown; appliance: { category: string; brand: string; model: string | null; nickname: string | null; capacity: string | null } };

export function InvestigationRoom({ repair, conversation, messages, investigation, model }: {
  repair: Repair; conversation: { id: string; state: string; turn_count: number; max_turns: number; language: string } | null;
  messages: Msg[]; investigation: Inv | null; model: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ msg: string; retry: boolean } | null>(null);
  const [answer, setAnswer] = useState("");
  const [voice, setVoice] = useState<Transcription | null>(null);
  const [prevAssistantId, setPrevAssistantId] = useState<string | null | undefined>(undefined); // autoplay replies that arrive after a send
  const started = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);

  const lang = conversation?.language ?? repair.language;
  const done = conversation?.state === "ready_for_technician" || !!repair.case_brief;
  const last = messages[messages.length - 1];
  const awaitingAI = !done && last?.role === "customer";
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");

  async function turn(body: object) {
    setPrevAssistantId(lastAssistant?.id ?? null);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/repairs/${repair.id}/turn`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(json?.error?.message ?? "Something went wrong."), { retry: json?.error?.retryable ?? true });
      if (json.ttsError) setError({ msg: `${json.ttsError}`, retry: false });
      setAnswer(""); setVoice(null);
      // (autoplay handled by prevAssistantId)
      router.refresh();
    } catch (e) {
      setError({ msg: e instanceof Error ? e.message : "Something went wrong.", retry: (e as { retry?: boolean }).retry ?? true });
      router.refresh(); // show the saved customer message even if reasoning failed
    } finally {
      setBusy(false);
    }
  }

  // First turn (or resume after a failure): reason over the saved complaint.
  useEffect(() => {
    if (awaitingAI && !started.current && conversation?.state !== "provider_error") {
      started.current = true;
      turn({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages.length, busy]);

  const send = (text: string) => text.trim() && turn({ text: text.trim(), originalTranscript: voice?.transcript ?? null, audioPath: voice?.audioPath ?? null, inputMode: voice ? "voice" : "text" });
  const a = repair.appliance;
  const top = investigation?.possible_causes?.[0];
  const step = done ? 3 : 2;

  return (
    <div className="space-y-6">
      {/* Progress + model pipeline */}
      <div className="flex justify-end">
        <ol className="flex items-center gap-3 text-xs">
          {["Details", "Diagnosis", "Schedule"].map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${i + 1 < step ? "bg-plum-500 text-white" : i + 1 === step ? "bg-plum-700 text-white" : "border border-lilac-300 text-muted"}`}>{i + 1 < step ? <Check className="h-4 w-4" /> : i + 1}</span>
              <span className={i + 1 === step ? "font-semibold" : "text-muted"}>{s}</span>
              {i < 2 && <span className="h-px w-8 bg-lilac-300" />}
            </li>
          ))}
        </ol>
      </div>
      <div className="card grid gap-3 p-4 md:grid-cols-[auto_1fr_auto_1fr_auto_1fr] md:items-center">
        <div className="flex items-center gap-3 pr-4 md:border-r md:border-lilac-200"><Layers className="h-8 w-8 text-plum-600" /><div><div className="text-lg font-bold">Repair Intelligence</div><div className="text-xs text-muted">3-model pipeline</div></div></div>
        {[
          { icon: Mic, t: "Prisma (STT)", d: "Gnani · converts your speech to text", active: busy && !!voice },
          { icon: Sparkles, t: "Gemini (Reasoning)", d: "Google · asks the right questions & lists possible causes", active: busy },
          { icon: AudioLines, t: "Timbre (TTS)", d: "Gnani · speaks each question to you", active: false },
        ].map((x, i) => (
          <div key={x.t} className="contents">
            {i > 0 && <ArrowRight className="hidden h-5 w-5 text-plum-500 md:block" />}
            <div className={`flex items-center gap-3 rounded-xl p-3 ${x.active ? "bg-lilac-200" : "bg-lilac-50"}`}>
              <x.icon className="h-6 w-6 shrink-0 text-plum-600" /><div><div className="font-semibold">{x.t}</div><div className="text-xs text-muted">{x.d}</div></div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        {/* Conversation */}
        <section className="card flex min-h-[560px] flex-col p-5">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-plum-600 text-white"><AudioLines className="h-5 w-5" /></span>
            <h2 className="text-lg font-bold">Repair Assistant</h2>
            <span className="pill bg-lilac-100 text-plum-700">Turn {conversation?.turn_count ?? 0} / {conversation?.max_turns ?? 5}</span>
            <span className="ml-auto pill bg-lilac-100 text-plum-700"><Volume2 className="h-3 w-3" /> Voice replies on</span>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto pr-1" aria-live="polite">
            {messages.map((m) => m.role === "assistant" ? (
              <div key={m.id} className="flex gap-3">
                <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lilac-100"><AudioLines className="h-4 w-4 text-plum-600" /></span>
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-lilac-50 px-4 py-3">
                  <p>{m.text}</p>
                  {m.tts_audio_path ? <AudioChip path={m.tts_audio_path} text={m.text} language={lang} repairId={repair.id} autoPlay={prevAssistantId !== undefined && m.id === lastAssistant?.id && m.id !== prevAssistantId} /> : <div className="mt-1 text-xs text-muted">Voice unavailable for this reply — text shown.</div>}
                  <div className="mt-1 text-[11px] text-muted">AI-generated · {new Date(m.created_at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</div>
                </div>
              </div>
            ) : (
              <div key={m.id} className="flex justify-end gap-3">
                <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-plum-600 px-4 py-3 text-white">
                  <p>{m.text}</p>
                  {m.input_mode === "voice" && <div className="mt-1 flex items-center gap-1 text-[11px] text-white/70"><Mic className="h-3 w-3" /> Voice · Prisma{m.original_transcript && m.original_transcript !== m.text ? " · corrected by you" : ""}</div>}
                </div>
                <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lilac-200"><User className="h-4 w-4 text-plum-700" /></span>
              </div>
            ))}
            {(busy || awaitingAI) && !error && (
              <div className="flex items-center gap-2 text-sm text-muted"><Loader2 className="h-4 w-4 animate-spin" /> Gemini is analysing, then Timbre will speak the next question…</div>
            )}
            <div ref={endRef} />
          </div>

          {error && (
            <div role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0" /><span className="flex-1">{error.msg}</span>
              {error.retry && awaitingAI && <button onClick={() => turn({})} disabled={busy} className="btn-secondary px-3 py-1 text-xs"><RotateCcw className="h-3.5 w-3.5" /> Retry</button>}
            </div>
          )}
          {!error && conversation?.state === "provider_error" && awaitingAI && !busy && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800"><AlertTriangle className="h-4 w-4" /><span className="flex-1">The last AI step failed. Your answer is saved.</span><button onClick={() => turn({})} className="btn-secondary px-3 py-1 text-xs"><RotateCcw className="h-3.5 w-3.5" /> Retry</button></div>
          )}

          {done ? (
            <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"><Check className="mr-1 inline h-4 w-4" /> Investigation complete. A technician case brief has been prepared and sent to the service centre.</div>
          ) : !awaitingAI && lastAssistant && (
            <div className="mt-4 space-y-3 border-t border-lilac-200 pt-4">
              {!!lastAssistant.quick_replies?.length && !voice && (
                <div className="flex flex-wrap gap-2">
                  {lastAssistant.quick_replies.map((q) => (
                    <button key={q} onClick={() => send(q)} disabled={busy} className="rounded-full border border-lilac-300 px-4 py-2 text-sm hover:border-plum-600 hover:bg-lilac-100 disabled:opacity-50">{q}</button>
                  ))}
                </div>
              )}
              {voice && <div className="text-xs text-muted"><AudioLines className="mr-1 inline h-3.5 w-3.5" />Transcribed by Prisma — edit if needed, then send.</div>}
              <form onSubmit={(e) => { e.preventDefault(); send(answer); }} className="flex items-center gap-2 rounded-2xl border border-lilac-300 p-1.5 pl-2">
                <VoiceRecorder compact language={lang} repairId={repair.id} disabled={busy} onError={(m) => setError({ msg: m, retry: false })} onTranscribed={(t) => { setVoice(t); setAnswer(t.transcript); setError(null); }} />
                <input value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={2000} disabled={busy} className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm outline-none" placeholder="Speak or type your answer…" aria-label="Your answer" />
                <button disabled={busy || !answer.trim()} className="grid h-11 w-11 place-items-center rounded-full bg-plum-600 text-white disabled:opacity-40" aria-label="Send answer">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</button>
              </form>
              <button onClick={() => turn({ finish: true })} disabled={busy} className="text-xs font-semibold text-plum-600 hover:underline">I&apos;ve shared enough — send to technician now</button>
            </div>
          )}
        </section>

        {/* Investigation result */}
        <section className="card flex flex-col p-5">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-plum-600" /><h2 className="text-lg font-bold">Investigation Result</h2>
            <span className="ml-auto pill bg-lilac-100 text-plum-700" title="Suggestions only. A technician confirms the actual diagnosis."><Info className="h-3 w-3" /> AI suggestion (not final)</span>
          </div>
          <div className="flex items-center gap-4 rounded-xl border border-lilac-200 p-3">
            <ApplianceIcon category={a.category} />
            <div className="flex-1"><div className="font-semibold">{a.nickname || applianceType(a.category).label}</div><div className="text-sm text-muted">{[a.brand, a.model, a.capacity].filter(Boolean).join(" · ")}</div></div>
            {investigation && <div className="rounded-xl bg-emerald-50 px-3 py-2 text-center"><div className="text-xl font-bold text-emerald-700">≈ {Math.round(investigation.confidence * 100)}%</div><div className="text-[11px] text-emerald-700">AI confidence</div></div>}
          </div>
          {!investigation ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center text-sm text-muted">
              {busy || awaitingAI ? <><Loader2 className="h-6 w-6 animate-spin text-plum-600" /> Analysing your complaint…</> : "The investigation result will appear after the first AI turn."}
            </div>
          ) : (
            <div className="mt-4 space-y-4 text-sm">
              {top && (<div><span className="pill bg-lilac-100 text-plum-700">Likely issue · {top.likelihood}</span><h3 className="mt-2 text-lg font-bold">{top.cause}</h3><p className="mt-1 text-muted">{top.why}</p></div>)}
              {!!investigation.symptoms.length && (<div><h4 className="font-semibold">Why we think this</h4>
                <ul className="mt-1 space-y-1">{investigation.symptoms.map((s) => <li key={s} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-plum-600" />{s}</li>)}</ul></div>)}
              {investigation.possible_causes.length > 1 && (<div><h4 className="font-semibold">Other possibilities</h4>
                <ul className="mt-1 space-y-1 text-muted">{investigation.possible_causes.slice(1).map((c) => <li key={c.cause}>• {c.cause} <span className="text-xs">({c.likelihood})</span></li>)}</ul></div>)}
              {!!investigation.missing_information.length && !done && (<div><h4 className="font-semibold">Still unknown</h4><p className="text-muted">{investigation.missing_information.join(" · ")}</p></div>)}
              {!!investigation.safety_flags.length && (<div className="flex gap-2 rounded-xl bg-amber-50 p-3 text-amber-800"><ShieldAlert className="h-4 w-4 shrink-0" /><span>{investigation.safety_flags.join(" ")}</span></div>)}
              <div className="flex gap-3 rounded-xl bg-lilac-50 p-4"><Sparkles className="h-5 w-5 shrink-0 text-plum-600" /><div><h4 className="font-semibold">Recommended next step</h4><p className="text-muted">{investigation.safe_next_step}</p></div></div>
              <p className="text-xs text-muted">{investigation.uncertainty_note} Generated by {model ?? "Gemini"}. A qualified technician confirms the real cause.</p>
              <SpeakButton text={investigation.customer_summary} language={lang} repairId={repair.id} label="Hear summary" />
            </div>
          )}
          <div className="mt-auto grid gap-3 pt-5 sm:grid-cols-2">
            <Link href={`/customer/repairs/${repair.id}/schedule`} className={`btn-primary py-3 ${done ? "" : "pointer-events-none opacity-50"}`} aria-disabled={!done}><CalendarDays className="h-4 w-4" /> Schedule a Visit</Link>
            <Link href={`/customer/repairs/${repair.id}`} className="btn-secondary py-3"><FileText className="h-4 w-4" /> Track Repair</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
