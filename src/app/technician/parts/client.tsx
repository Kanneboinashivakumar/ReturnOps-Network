"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { reservePart, settleReservation } from "./actions";

export function ReserveForm({ itemId, jobs, max }: { itemId: string; jobs: { id: string; label: string }[]; max: number }) {
  const [repairId, setRepairId] = useState(jobs[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!jobs.length) return <span className="text-xs text-muted">No open jobs</span>;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        <select aria-label="Job" value={repairId} onChange={(e) => setRepairId(e.target.value)} className="input w-40 py-1.5 text-xs">{jobs.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}</select>
        <input aria-label="Quantity" type="number" min={1} max={Math.min(max, 20)} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="input w-14 py-1.5 text-xs" />
        <button disabled={pending} onClick={() => start(async () => { const r = await reservePart(itemId, repairId, qty); setMsg(r); router.refresh(); })} className="btn-primary px-3 py-1.5 text-xs">{pending ? <Loader2 className="h-3 w-3 animate-spin" /> : "Reserve"}</button>
      </div>
      {msg && <span className={`text-xs ${msg.error ? "text-red-600" : "text-emerald-700"}`}>{msg.error ?? msg.ok}</span>}
    </div>
  );
}

export function SettleButtons({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  const run = (to: "used" | "released") => start(async () => { const r = await settleReservation(id, to); if (r.error) setErr(r.error); router.refresh(); });
  return (
    <div className="mt-2 flex items-center gap-2">
      <button disabled={pending} onClick={() => run("used")} className="btn-primary px-3 py-1 text-xs">Mark used</button>
      <button disabled={pending} onClick={() => run("released")} className="btn-secondary px-3 py-1 text-xs">Release</button>
      {pending && <Loader2 className="h-3 w-3 animate-spin text-plum-600" />}
      {err && <span className="text-xs text-red-600">{err}</span>}
    </div>
  );
}
