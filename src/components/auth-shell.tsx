import Image from "next/image";
import { Mic, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/ui";

// Shared auth layout matching REF-013 (sign in) / REF-012 (sign up).
// The artwork is sized to the viewport HEIGHT and pinned bottom-left, and the left text is sized in vh,
// so heading / face / speech bubble keep the same arrangement on every screen (no text over her face).
export function AuthShell({ title, highlight, subtitle, features, children }: {
  title: string; highlight: string; subtitle: string; features: [LucideIcon, string, string][]; children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#e9e5fd] lg:h-dvh lg:min-h-0">
      <div className="pointer-events-none fixed inset-0 hidden lg:block" aria-hidden>
        <div className="absolute bottom-0 left-0 h-dvh" style={{ width: "calc(100dvh * 1671 / 941)" }}>
          <Image src="/images/hero-customer.webp" alt="" fill priority sizes="180vh" className="object-cover" />
          {/* Pinned in image coordinates: beside her head, never over it. */}
          <div className="absolute top-[40.5%] left-[23.5%] flex items-center gap-[1.2vh] rounded-[1.6vh] bg-white px-[1.6vh] py-[1.2vh] text-ink shadow-xl">
            <span className="grid h-[4.4vh] w-[4.4vh] place-items-center rounded-full bg-violet-brand"><Mic className="h-[2.2vh] w-[2.2vh] text-white" /></span>
            <span className="text-[1.6vh] leading-snug font-semibold whitespace-nowrap">“My washing machine<br />is not draining…”</span>
          </div>
        </div>
      </div>

      <div className="relative mx-auto grid min-h-screen max-w-[1600px] items-center gap-8 px-6 py-8 lg:h-dvh lg:min-h-0 lg:grid-cols-[1.1fr_1fr] lg:overflow-hidden lg:px-[4vw] lg:py-0">
        <div className="hidden h-dvh flex-col py-[4.5dvh] text-white lg:flex">
          <Logo light />
          <h1 className="mt-[5dvh] text-[6.2dvh] leading-[1.12] font-extrabold">{title}<br /><span className="text-lilac-300">{highlight}</span></h1>
          <p className="mt-[2dvh] max-w-[62dvh] text-[2.2dvh] leading-snug text-white/90">{subtitle}</p>
          <div className="flex-1" />
          <ul className="flex gap-[2.5vw]">
            {features.map(([Icon, a, b]) => (
              <li key={a} className="flex items-center gap-3">
                <span className="grid h-[5.2dvh] w-[5.2dvh] place-items-center rounded-xl bg-white/20 backdrop-blur"><Icon className="h-[2.6dvh] w-[2.6dvh]" /></span>
                <span className="text-[1.6dvh] leading-tight font-semibold">{a}<br />{b}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mx-auto w-full min-h-0 max-w-xl lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:py-8">
          <div className="lg:flex lg:min-h-full lg:flex-col lg:justify-center">
            <div className="mb-6 lg:hidden"><Logo /></div>
            <div className="rounded-3xl border border-white/70 bg-white/90 p-8 shadow-2xl shadow-plum-900/10 backdrop-blur md:p-12">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
