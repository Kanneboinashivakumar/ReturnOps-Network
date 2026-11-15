import { Suspense } from "react";
import { Mic, Zap, Clock } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "./form";

// Sign in (REF-013)
export default function LoginPage() {
  return (
    <AuthShell title="Sign in to" highlight="RepairOps Network" subtitle="Report, track and manage repairs with an AI-powered, voice-first network."
      features={[[Mic, "Voice or Text", "Reporting"], [Zap, "AI Diagnosis", "& Guidance"], [Clock, "Repair History", "& Service Tracking"]]}>
      <Suspense><LoginForm /></Suspense>
    </AuthShell>
  );
}
