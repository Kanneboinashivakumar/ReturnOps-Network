"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Re-renders the server page when matching rows change (Supabase Realtime, RLS-filtered). */
export function RealtimeRefresh({ table, filter }: { table: string; filter?: string }) {
  const router = useRouter();
  useEffect(() => {
    const sb = supabaseBrowser();
    const ch = sb
      .channel(`rt-${table}-${filter ?? "all"}`)
      .on("postgres_changes", { event: "*", schema: "public", table, ...(filter ? { filter } : {}) }, () => router.refresh())
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [table, filter, router]);
  return null;
}
