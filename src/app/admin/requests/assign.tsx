"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { assignTechnician } from "../actions";

const ASSIGNABLE = ["ready_for_technician", "assigned", "under_investigation", "awaiting_expert", "awaiting_parts", "repair_in_progress"];

export function AssignSelect({ repairId, status, current, techs }: { repairId: string; status: string; current: string | null; techs: { id: string; name: string }[] }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | null>(null);
  const router = useRouter();
  if (!ASSIGNABLE.includes(status)) return <span className="text-muted">{techs.find((t) => t.id === current)?.name ?? "—"}</span>;
  return (
    <div className="flex items-center gap-2">
      <select aria-label="Assign technician" className="input w-48 py-1.5" disabled={pending || !techs.length} value={current ?? ""}
        onChange={(e) => e.target.value && start(async () => { const r = await assignTechnician(repairId, e.target.value); setMsg(r); router.refresh(); })}>
        <option value="">{techs.length ? "Assign technician…" : "No technicians"}</option>
        {techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      {pending && <Loader2 className="h-4 w-4 animate-spin text-plum-600" />}
      {msg?.error && <span className="text-xs text-red-600">{msg.error}</span>}
    </div>
  );
}
