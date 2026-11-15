import Link from "next/link";
import { MessageSquare, Mail, BookOpen, Wrench, ChevronDown } from "lucide-react";
import { requireRole } from "@/lib/supabase/server";
import { PageHeader, fmtDate } from "@/components/ui";
import { TicketForm } from "./ticket-form";

const FAQ = [
  ["How does voice reporting work?", "Record up to 30 seconds in English, Hindi or Telugu. Gnani Prisma converts it to text, you can correct the transcript, and then the AI assistant asks a few follow-up questions. Each question is spoken back to you by Gnani Timbre."],
  ["Is the AI result a final diagnosis?", "No. The AI lists possible causes to help prepare your technician. A qualified technician inspects the appliance and confirms the actual cause and repair."],
  ["Which languages are supported?", "English, Hindi and Telugu have been tested end-to-end. Telugu–English mixed speech is available as experimental."],
  ["What is the Repair Passport?", "A permanent service history for each appliance. Every entry is labelled with who provided it — you, the AI assistant, or a verified technician."],
  ["Who can see my recordings and documents?", "They are stored privately. Only you and the technician or service centre handling your repair can access them."],
  ["How do I cancel a repair?", "Open the repair from My Repairs and choose “Cancel request”. Repairs already in progress must be cancelled through support."],
];

// Help & Support (REF-050)
export default async function HelpPage(props: PageProps<"/customer/help">) {
  const { repair } = (await props.searchParams) as { repair?: string };
  const { sb } = await requireRole("customer");
  const [{ data: tickets }, { data: repairs }] = await Promise.all([
    sb.from("support_tickets").select("code, subject, status, created_at").order("created_at", { ascending: false }).limit(10),
    sb.from("repair_requests").select("id, code, title").order("created_at", { ascending: false }).limit(20),
  ]);
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader crumbs={[{ label: "Dashboard", href: "/customer" }, { label: "Help & Support" }]} title="Help & Support" subtitle="Find answers or raise a ticket with our support team." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Wrench, t: "Report a Repair", d: "Start a voice or text report", href: "/customer/report" },
          { icon: MessageSquare, t: "Raise a Ticket", d: "We usually reply within a day", href: "#ticket" },
          { icon: BookOpen, t: "FAQs", d: "Common questions answered", href: "#faq" },
          { icon: Mail, t: "Email Support", d: "support@repairops.example", href: "mailto:support@repairops.example" },
        ].map((c) => (
          <Link key={c.t} href={c.href} className="card flex items-center gap-4 p-4 hover:border-lilac-300">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-lilac-100"><c.icon className="h-5 w-5 text-plum-600" /></span>
            <span><span className="block font-semibold">{c.t}</span><span className="text-sm text-muted">{c.d}</span></span>
          </Link>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <section id="faq" className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Frequently Asked Questions</h2>
          <div className="divide-y divide-lilac-200">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium">{q}<ChevronDown className="h-4 w-4 transition group-open:rotate-180" /></summary>
                <p className="mt-2 text-sm text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>
        <div className="space-y-6">
          <section id="ticket" className="card p-5">
            <h2 className="mb-3 text-lg font-bold">Raise a Support Ticket</h2>
            <TicketForm repairs={repairs ?? []} defaultRepair={repair} />
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-bold">My Tickets</h2>
            {!tickets?.length ? <p className="text-sm text-muted">No tickets yet.</p> : (
              <ul className="space-y-2">{tickets.map((t) => (
                <li key={t.code} className="flex items-center justify-between gap-3 rounded-xl border border-lilac-200 p-3 text-sm">
                  <span><span className="block font-medium">{t.subject}</span><span className="text-xs text-muted">{t.code} · {fmtDate(t.created_at)}</span></span>
                  <span className={`pill capitalize ${t.status === "resolved" ? "bg-emerald-100 text-emerald-800" : t.status === "in_progress" ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800"}`}>{t.status.replace("_", " ")}</span>
                </li>
              ))}</ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
