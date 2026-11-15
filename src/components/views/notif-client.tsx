"use client";
import { useTransition } from "react";
import { CheckCheck, Loader2 } from "lucide-react";
import { markAllRead, markRead } from "@/app/shared-actions";

export function MarkAll() {
  const [p, start] = useTransition();
  return <button className="btn-secondary" disabled={p} onClick={() => start(() => markAllRead())}>{p ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />} Mark all as read</button>;
}
export function MarkOne({ id }: { id: string }) {
  const [p, start] = useTransition();
  return <button className="text-xs text-muted hover:text-plum-600" disabled={p} onClick={() => start(() => markRead(id))}>{p ? "…" : "Mark read"}</button>;
}
