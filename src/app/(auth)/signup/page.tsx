import { Users, Zap, ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { SignupForm } from "./form";

// Create account (REF-012)
export default function SignupPage() {
  return (
    <AuthShell title="Create Your" highlight="RepairOps Account" subtitle="Join the AI-powered repair network to report, track and manage all your repairs."
      features={[[Users, "Report & Track", "Repairs"], [Zap, "AI Diagnosis", "& Guidance"], [ShieldCheck, "Verified", "Technicians"]]}>
      <SignupForm />
    </AuthShell>
  );
}
