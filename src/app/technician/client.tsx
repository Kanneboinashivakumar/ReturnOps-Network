"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check } from "lucide-react";
import { acceptJob } from "./actions";

export function AcceptButton({ id, goTo = false }: { id: string; goTo?: boolean }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  return (
    <span className="inline-flex items-center gap-2">
      {err && <span className="text-xs text-red-600">{err}</span>}
      <button className="btn-primary py-1.5" disabled={pending} onClick={() => start(async () => {
        const r = await acceptJob(id);
        if (r.error) setErr(r.error); else if (goTo) router.refresh(); else router.push(`/technician/jobs/${id}`);
      })}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Accept Job</button>
    </span>
  );
}
