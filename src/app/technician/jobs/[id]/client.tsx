"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play, Wrench, Users, Package, ClipboardCheck, CheckCircle2, Save } from "lucide-react";
import { moveStatus, addLog, setCheck, completeRepair } from "../../actions";
import { VoiceRecorder } from "@/components/voice";

function useAct() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  const router = useRouter();
  const run = (fn: () => Promise<{ error?: string; ok?: string }>) => start(async () => { const r = await fn(); setMsg(r); router.refresh(); });
  return { pending, msg, run };
}

export function JobActions({ id, status }: { id: string; status: string }) {
  const { pending, msg, run } = useAct();
  const buttons: { to: string; label: string; icon: typeof Play; primary?: boolean }[] =
    status === "assigned" ? [{ to: "under_investigation", label: "Start Diagnosis", icon: Play, primary: true }]
    : status === "under_investigation" ? [{ to: "repair_in_progress", label: "Start Repair", icon: Wrench, primary: true }, { to: "awaiting_expert", label: "Request Expert", icon: Users }, { to: "awaiting_parts", label: "Waiting for Parts", icon: Package }]
    : status === "awaiting_expert" ? [{ to: "under_investigation", label: "Resume Diagnosis", icon: Play, primary: true }]
    : status === "awaiting_parts" ? [{ to: "repair_in_progress", label: "Parts Arrived — Resume Repair", icon: Wrench, primary: true }]
    : status === "repair_in_progress" ? [{ to: "awaiting_quality_check", label: "Repair Done — Quality Check", icon: ClipboardCheck, primary: true }]
    : [];
  if (!buttons.length) return null;
  return (
    <section className="card p-5">
      <h2 className="mb-3 text-lg font-bold">Next Step</h2>
      <div className="flex flex-wrap gap-2">
        {buttons.map((b) => <button key={b.to} disabled={pending} onClick={() => run(() => moveStatus(id, b.to))} className={b.primary ? "btn-primary" : "btn-secondary"}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <b.icon className="h-4 w-4" />} {b.label}</button>)}
      </div>
      {status === "under_investigation" && <p className="mt-2 text-xs text-muted">Record the confirmed root cause in the work log before starting the repair. Use “Expert advice” entries to record guidance from an expert.</p>}
      {msg?.error && <p role="alert" className="mt-2 text-sm text-red-600">{msg.error}</p>}
    </section>
  );
}

export function WorkLogForm({ id }: { id: string }) {
  const { pending, msg, run } = useAct();
  const [kind, setKind] = useState("observation");
  const [text, setText] = useState("");
  const [audioPath, setAudioPath] = useState<string | null>(null);
  const [vErr, setVErr] = useState<string | null>(null);
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await addLog(id, { kind: kind as "observation", text, audioPath }); if (r.ok) { setText(""); setAudioPath(null); } return r; }); }} className="space-y-2 border-t border-lilac-200 pt-4">
      <div className="flex gap-2">
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="input w-auto" aria-label="Entry type">
          <option value="observation">Observation</option><option value="test">Test result</option><option value="root_cause">Root cause (confirmed)</option>
          <option value="action">Repair action</option><option value="part">Part used</option><option value="expert_advice">Expert advice</option><option value="note">Note</option>
        </select>
        <VoiceRecorder compact language="en-IN" repairId={id} onError={setVErr} onTranscribed={(t) => { setText((x) => (x ? x + " " : "") + t.transcript); setAudioPath(t.audioPath); setVErr(null); }} />
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} className="input" placeholder="Type, or tap the mic to dictate (Gnani Prisma)…" />
      {vErr && <p className="text-xs text-red-600">{vErr}</p>}
      {msg?.error && <p className="text-xs text-red-600">{msg.error}</p>}
      <button className="btn-primary" disabled={pending || text.trim().length < 3}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Add entry</button>
    </form>
  );
}

export function Checklist({ id, checks }: { id: string; checks: { check_name: string; passed: boolean | null; confirmed_at: string | null }[] }) {
  const { pending, msg, run } = useAct();
  const all = checks.length > 0 && checks.every((c) => c.passed === true);
  return (
    <section className="card p-5">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><ClipboardCheck className="h-5 w-5 text-plum-600" /> Quality Verification</h2>
      <ul className="space-y-2">{checks.map((c) => (
        <li key={c.check_name} className="flex items-center justify-between gap-3 rounded-xl border border-lilac-200 p-3 text-sm">
          <span>{c.check_name}</span>
          <span className="flex gap-1">
            <button disabled={pending} onClick={() => run(() => setCheck(id, c.check_name, true))} className={`rounded-lg px-3 py-1 text-xs font-semibold ${c.passed === true ? "bg-emerald-600 text-white" : "border border-lilac-300"}`}>Pass</button>
            <button disabled={pending} onClick={() => run(() => setCheck(id, c.check_name, false))} className={`rounded-lg px-3 py-1 text-xs font-semibold ${c.passed === false ? "bg-red-600 text-white" : "border border-lilac-300"}`}>Fail</button>
          </span>
        </li>
      ))}</ul>
      {msg?.error && <p role="alert" className="mt-2 text-sm text-red-600">{msg.error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button disabled={pending || !all} onClick={() => run(() => completeRepair(id))} className="btn-primary">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Complete & Verify Repair</button>
        <button disabled={pending} onClick={() => run(() => moveStatus(id, "repair_in_progress"))} className="btn-secondary">Back to repair</button>
      </div>
      <p className="mt-2 text-xs text-muted">Completion requires a confirmed root cause, at least one repair action and every check passed. This is recorded as technician-verified in the customer&apos;s Repair Passport.</p>
    </section>
  );
}
