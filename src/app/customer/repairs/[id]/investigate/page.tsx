import { notFound } from "next/navigation";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import { InvestigationRoom } from "./room";

// AI Investigation Room (REF-045). Data is loaded server-side under RLS; the client drives turns.
export default async function InvestigatePage(props: PageProps<"/customer/repairs/[id]/investigate">) {
  const { id } = await props.params;
  const { sb } = await requireRole("customer");
  const { data: repair } = await sb.from("repair_requests")
    .select("id, code, title, status, language, case_brief, appliance:appliances(category, brand, model, nickname, capacity)").eq("id", id).maybeSingle();
  if (!repair) notFound();
  const [{ data: conv }, { data: msgs }, { data: inv }] = await Promise.all([
    sb.from("ai_conversations").select("id, state, turn_count, max_turns, language").eq("repair_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    sb.from("ai_messages").select("id, role, text, original_transcript, input_mode, tts_audio_path, quick_replies, created_at").eq("repair_id", id).order("created_at"),
    sb.from("ai_investigations").select("output, model, turn, created_at").eq("repair_id", id).eq("kind", "turn").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: "My Repairs", href: "/customer/repairs" }, { label: repair.code, href: `/customer/repairs/${id}` }, { label: "AI Investigation" }]}
        title="AI Investigation Room" subtitle="A guided, voice-enabled investigation using Gnani Prisma (speech-to-text), Google Gemini (reasoning) and Gnani Timbre (text-to-speech)." />
      <InvestigationRoom
        repair={JSON.parse(JSON.stringify(repair))}
        conversation={conv}
        messages={msgs ?? []}
        investigation={inv?.output ?? null}
        model={inv?.model ?? null}
      />
    </div>
  );
}
