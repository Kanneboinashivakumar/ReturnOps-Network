import Image from "next/image";
import { Sparkles, MessageSquare } from "lucide-react";
import { initials, fmtDate } from "@/components/ui";
import { RealtimeRefresh } from "@/components/realtime";
import { MessageBox, ScrollEnd } from "./client";

export type Person = { id: string; full_name: string; avatar_url: string | null; specialty: string | null; years_experience: number | null; role?: string };

export function Avatar({ p, size = 40 }: { p: Pick<Person, "full_name" | "avatar_url">; size?: number }) {
  return p.avatar_url
    ? <Image src={p.avatar_url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
    : <span className="grid shrink-0 place-items-center rounded-full bg-lilac-200 text-xs font-bold text-plum-700" style={{ width: size, height: size }}>{initials(p.full_name)}</span>;
}

/** Case brief causes (AI suggestion) shown next to a consultation. */
export function BriefCauses({ brief }: { brief: { headline?: string; possible_causes?: { cause: string; likelihood: string }[] } | null }) {
  if (!brief) return <p className="text-sm text-muted">No AI case brief for this job.</p>;
  return (
    <div className="text-sm">
      <p className="font-semibold">{brief.headline}</p>
      <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-plum-700"><Sparkles className="h-3.5 w-3.5" /> Possible causes (Gemini, unconfirmed)</p>
      <ul className="mt-1 space-y-0.5">{(brief.possible_causes ?? []).map((c) => <li key={c.cause}>• {c.cause} <span className="text-xs text-muted">({c.likelihood})</span></li>)}</ul>
    </div>
  );
}

/** Chat thread for one consultation; live via Supabase Realtime. */
export function Thread({ consultationId, messages, people, me, closed }: {
  consultationId: string; messages: { id: string; author_id: string; text: string; created_at: string }[]; people: Map<string, Person>; me: string; closed: boolean;
}) {
  return (
    <div className="flex min-h-[420px] flex-col">
      <RealtimeRefresh table="expert_messages" filter={`consultation_id=eq.${consultationId}`} />
      <div className="max-h-[460px] flex-1 space-y-3 overflow-y-auto pr-1">
        {!messages.length && <p className="flex items-center gap-2 text-sm text-muted"><MessageSquare className="h-4 w-4" /> No messages yet.</p>}
        {messages.map((m) => {
          const p = people.get(m.author_id);
          const mine = m.author_id === me;
          return (
            <div key={m.id} className={`flex gap-2 ${mine ? "justify-end" : ""}`}>
              {!mine && p && <Avatar p={p} size={32} />}
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${mine ? "rounded-tr-sm bg-plum-600 text-white" : "rounded-tl-sm bg-lilac-50"}`}>
                {!mine && <div className="mb-0.5 text-xs font-semibold text-plum-700">{p?.full_name}{p?.role === "expert" ? " (Expert)" : ""}</div>}
                <p className="whitespace-pre-wrap">{m.text}</p>
                <div className={`mt-1 text-[11px] ${mine ? "text-white/70" : "text-muted"}`}>{fmtDate(m.created_at, true)}</div>
              </div>
            </div>
          );
        })}
        <ScrollEnd dep={messages.length} />
      </div>
      <div className="mt-3"><MessageBox consultationId={consultationId} disabled={closed} /></div>
    </div>
  );
}
