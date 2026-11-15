"use client";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send, CheckCheck } from "lucide-react";
import { askExpert, sendExpertMessage, closeConsultation } from "./actions";

export function AskExpertForm({ jobs, experts, defaultJob }: { jobs: { id: string; label: string }[]; experts: { id: string; name: string }[]; defaultJob?: string }) {
  const [state, action, pending] = useActionState(askExpert, null);
  if (!jobs.length) return <p className="text-sm text-muted">You have no open jobs to consult on.</p>;
  if (!experts.length) return <p className="text-sm text-muted">No experts are registered yet.</p>;
  return (
    <form action={action} className="space-y-2">
      <select name="repair_id" defaultValue={defaultJob ?? jobs[0].id} className="input text-sm" aria-label="Job">{jobs.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}</select>
      <select name="expert_id" className="input text-sm" aria-label="Expert">{experts.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
      <textarea name="question" required minLength={10} maxLength={2000} rows={3} className="input text-sm" placeholder="Describe what you found and what you need help with…" />
      {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Ask an Expert</button>
    </form>
  );
}

export function MessageBox({ consultationId, disabled }: { consultationId: string; disabled?: boolean }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <form onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await sendExpertMessage(consultationId, text); if (r.error) setErr(r.error); else { setText(""); setErr(null); } router.refresh(); }); }}
      className="flex items-center gap-2 rounded-2xl border border-lilac-300 p-1.5 pl-3">
      <input value={text} onChange={(e) => setText(e.target.value)} disabled={disabled || pending} maxLength={2000} className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" placeholder={disabled ? "Consultation closed" : "Type a message…"} aria-label="Message" />
      <button disabled={disabled || pending || text.trim().length < 2} className="grid h-10 w-10 place-items-center rounded-full bg-plum-600 text-white disabled:opacity-40" aria-label="Send">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</button>
      {err && <span className="text-xs text-red-600">{err}</span>}
    </form>
  );
}

export function CloseButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return <button disabled={pending} onClick={() => start(async () => { await closeConsultation(id); router.refresh(); })} className="btn-secondary px-3 py-1.5 text-xs"><CheckCheck className="h-3.5 w-3.5" /> Close session</button>;
}

export function ScrollEnd({ dep }: { dep: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: "nearest" }); }, [dep]);
  return <div ref={ref} />;
}
