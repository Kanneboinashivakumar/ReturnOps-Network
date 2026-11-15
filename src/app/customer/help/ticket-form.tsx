"use client";
import { useActionState, useEffect, useRef } from "react";
import { Loader2, Send } from "lucide-react";
import { createTicket, type ActionState } from "../actions";

export function TicketForm({ repairs, defaultRepair }: { repairs: { id: string; code: string; title: string }[]; defaultRepair?: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createTicket, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="category">Category</label>
          <select id="category" name="category" className="input" defaultValue={defaultRepair ? "repair" : "general"}>
            <option value="general">General</option><option value="repair">Repair issue</option><option value="account">Account</option><option value="technical">App problem</option><option value="billing">Billing</option>
          </select></div>
        <div><label className="label" htmlFor="repair_id">Related repair</label>
          <select id="repair_id" name="repair_id" className="input" defaultValue={defaultRepair ?? ""}>
            <option value="">None</option>{repairs.map((r) => <option key={r.id} value={r.id}>{r.code} — {r.title}</option>)}
          </select></div>
      </div>
      <div><label className="label" htmlFor="subject">Subject</label><input id="subject" name="subject" required minLength={4} maxLength={120} className="input" /></div>
      <div><label className="label" htmlFor="message">Message</label><textarea id="message" name="message" required minLength={10} maxLength={2000} rows={4} className="input" /></div>
      {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{state.ok}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Submit Ticket</button>
    </form>
  );
}
