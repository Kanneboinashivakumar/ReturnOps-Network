"use client";
import { useActionState, useState, useTransition } from "react";
import { Star, Loader2, X } from "lucide-react";
import { submitReview, cancelRepair, type ActionState } from "../../actions";

export function ReviewForm({ repairId }: { repairId: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(submitReview, null);
  const [rating, setRating] = useState(0);
  if (state?.ok) return <p className="text-sm text-emerald-700">{state.ok}</p>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="repair_id" value={repairId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)}>
            <Star className={`h-7 w-7 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-lilac-300"}`} />
          </button>
        ))}
      </div>
      <textarea name="comment" rows={2} maxLength={1000} className="input" placeholder="How was your experience? (optional)" />
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button className="btn-primary" disabled={pending || !rating}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Submit review</button>
    </form>
  );
}

export function CancelButton({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  if (!["intake_processing", "awaiting_customer_information", "ready_for_technician", "assigned"].includes(status)) return null;
  return (
    <>
      <button className="btn-ghost text-red-600 hover:bg-red-50" disabled={pending}
        onClick={() => confirm("Cancel this repair request?") && start(async () => { const r = await cancelRepair(id); if (r.error) setMsg(r.error); })}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} Cancel request
      </button>
      {msg && <span className="text-sm text-red-600">{msg}</span>}
    </>
  );
}
