import Link from "next/link";
import { Logo } from "@/components/ui";

// Plain-language terms & privacy for the challenge prototype.
export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Logo />
      <h1 className="mt-8 text-3xl font-bold">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted">RepairOps Network is a prototype built for the Gnani AI Great Indian AI Internship Challenge 2026.</p>
      <ul className="mt-4 list-disc space-y-2 pl-6">
        <li>AI output (questions, possible causes, case briefs) is a suggestion, not a diagnosis. Qualified technicians decide and verify repairs.</li>
        <li>Never open an appliance, touch wiring or handle gas/refrigerant because of an AI suggestion.</li>
        <li>Do not upload other people&apos;s personal information or recordings without consent.</li>
        <li>The service is provided as-is for demonstration; availability is not guaranteed.</li>
      </ul>
      <h2 id="privacy" className="mt-10 text-2xl font-bold">Privacy Policy</h2>
      <ul className="mt-4 list-disc space-y-2 pl-6">
        <li>Voice recordings are sent to Gnani Prisma for transcription; follow-up questions are spoken by Gnani Timbre; repair text is analysed by Google Gemini.</li>
        <li>Recordings, documents and repair data are stored privately and visible only to you and the service centre / technician handling your repair.</li>
        <li>We store only what the repair needs: name, contact, appliance details, repair conversation and history.</li>
        <li>To delete your data, raise a ticket from Help &amp; Support.</li>
      </ul>
      <Link href="/signup" className="btn-primary mt-10">Back to sign up</Link>
    </div>
  );
}
