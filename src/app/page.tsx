import Link from "next/link";
import Image from "next/image";
import {
  Mic, Cpu, History, User, Wrench, Building2, Leaf, ArrowRight, Sparkles, AudioLines, Brain, Bot, CheckCircle2, Loader2,
  ShieldCheck, Zap, Users, GraduationCap, Target, Bike, Laptop, Cog, Rocket, Store, Package, Factory, Star,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { getSession, homeFor, supabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function LaurelBranch() {
  return (
    <svg viewBox="0 0 72 160" fill="none" className="h-full w-full" aria-hidden="true">
      <path d="M54 151C23 123 17 70 42 13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M45 137c-13-1-22-8-26-18 13 0 22 6 26 18Z" fill="currentColor" />
      <path d="M38 119c-13 3-23 0-30-8 13-4 23-1 30 8Z" fill="currentColor" />
      <path d="M33 99c-13 5-23 4-31-3 12-6 23-5 31 3Z" fill="currentColor" />
      <path d="M31 78c-12 7-22 8-31 3 11-8 21-9 31-3Z" fill="currentColor" />
      <path d="M33 57c-10 9-20 12-29 9 9-10 19-13 29-9Z" fill="currentColor" />
      <path d="M38 37c-8 11-17 16-27 15 7-12 16-17 27-15Z" fill="currentColor" />
      <path d="M44 19C38 32 30 39 20 40c5-13 13-20 24-21Z" fill="currentColor" />
      <path d="M43 137c9-10 19-14 28-12-6 12-15 17-28 12Z" fill="currentColor" />
      <path d="M37 117c8-11 17-16 27-15-6 13-15 18-27 15Z" fill="currentColor" />
      <path d="M33 96c6-12 14-19 24-19-4 14-12 20-24 19Z" fill="currentColor" />
      <path d="M31 75c4-13 11-21 20-23-2 14-9 22-20 23Z" fill="currentColor" />
      <path d="M33 54c2-14 7-23 16-27 0 14-5 23-16 27Z" fill="currentColor" />
      <path d="M38 34c0-14 4-24 12-29 2 14-2 24-12 29Z" fill="currentColor" />
    </svg>
  );
}

function SocialMark({ name, children }: { name: string; children: React.ReactNode }) {
  return <span role="img" aria-label={name} title={name} className="grid h-7 w-7 place-items-center text-ink/90">{children}</span>;
}

// Real aggregate counts from this deployment (no invented metrics).
async function liveStats() {
  try {
    const db = supabaseAdmin();
    const head = { count: "exact" as const, head: true };
    const r = await Promise.all([
      db.from("repair_requests").select("id", head),
      db.from("repair_requests").select("id", head).eq("status", "completed_verified"),
      db.from("profiles").select("id", head).eq("role", "technician"),
      db.from("institutions").select("id", head),
      db.from("appliances").select("id", head),
    ]);
    const [repairs, verified, techs, centres, appliances] = r.map((x) => x.count ?? 0);
    return { repairs, verified, techs, centres, appliances };
  } catch {
    return null;
  }
}

// Landing page (REF-023 hero, REF-020 how-it-works, REF-040 footer section).
export default async function Landing() {
  const [s, stats] = await Promise.all([getSession(), liveStats()]);
  const cta = s ? { href: homeFor(s.profile.role), label: "Open my workspace" } : { href: "/signup", label: "Get Started" };
  const report = s?.profile.role === "customer" ? "/customer/report" : s ? homeFor(s.profile.role) : "/signup";

  return (
    <div className="landing-page bg-white text-ink">
      {/* ---------- Nav ---------- */}
      <header className="sticky top-0 z-40 border-b border-lilac-200/60 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-[1520px] items-center justify-between px-6 py-3">
          <Logo />
          <nav className="hidden items-center gap-1 text-[15px] font-semibold lg:flex">
            {[["#home", "Home"], ["#how", "How it Works"], ["#features", "Features"]].map(([h, l], i) => (
              <a key={h} href={h} className={`rounded-xl px-4 py-2 ${i === 0 ? "bg-lilac-100 text-violet-brand" : "hover:text-violet-brand"}`}>{l}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {!s && <Link href="/login" className="btn rounded-xl border-2 border-plum-800 px-3 whitespace-nowrap text-plum-900 hover:bg-lilac-100 sm:px-5">Log In</Link>}
            <Link href={cta.href} className="btn rounded-xl bg-violet-brand px-3 whitespace-nowrap text-white hover:bg-plum-600 sm:px-5">{cta.label}</Link>
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section id="home" className="relative scroll-mt-24 overflow-hidden bg-gradient-to-b from-lilac-50 to-white">
        <div className="relative isolate">
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-[-7rem] z-0 hidden overflow-hidden lg:block" aria-hidden="true">
            <Image src="/images/hero-voice.webp" alt="" width={1672} height={940} priority sizes="82vw" className="absolute -top-[2.5vw] right-0 h-auto w-[82vw] max-w-[1672px] opacity-95 [mask-composite:intersect] [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%),linear-gradient(to_right,transparent_0%,black_32%)]" />
          </div>
          <div className="relative z-10 mx-auto grid max-w-[1520px] items-center gap-6 px-6 pt-10 pb-6 lg:grid-cols-[1fr_1.15fr]">
            <div className="relative z-10">
              <span className="pill bg-lilac-100 px-4 py-1.5 text-sm text-plum-800">An AI-Powered Repair & Maintenance Network</span>
              <h1 className="mt-6 text-5xl leading-[1.05] font-extrabold tracking-tight md:text-6xl">
                Give Every Repair <br />a <span className="bg-gradient-to-r from-violet-brand to-fuchsia-500 bg-clip-text text-transparent">Memory.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted">Report, diagnose, fix and keep your devices, appliances and infrastructure running longer with an AI-powered, voice-first repair network.</p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link href={report} className="btn rounded-xl bg-violet-brand px-6 py-3.5 text-base text-white shadow-lg shadow-violet-brand/25 hover:bg-plum-600"><Wrench className="h-5 w-5" /> Report a Repair <ArrowRight className="h-5 w-5" /></Link>
                <a href="#how" className="btn rounded-xl border-2 border-violet-brand/60 px-6 py-3.5 text-base text-plum-900 hover:bg-lilac-100">Explore the Network</a>
              </div>
              <div className="mt-10 grid max-w-xl gap-4 sm:grid-cols-3">
                {[[Mic, "Talk, Not Type", "Voice-first in English, Hindi & Telugu"], [Cpu, "AI Diagnose", "Focused questions & possible causes"], [History, "Repair Memory", "Verified history for every appliance"]].map(([I, t, d]) => {
                  const Icon = I as typeof Mic;
                  return (
                    <div key={t as string} className="flex gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-lilac-100"><Icon className="h-5 w-5 text-violet-brand" /></span>
                      <span><span className="block text-sm font-bold">{t as string}</span><span className="text-xs text-muted">{d as string}</span></span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative min-h-0 lg:min-h-[420px]">
              <div className="relative lg:hidden">
                <Image src="/images/hero-voice.webp" alt="A customer describes a washing machine problem by voice; the case travels to a technician" width={1672} height={940} className="w-full object-contain [mask-image:radial-gradient(ellipse_75%_70%_at_55%_50%,black_55%,transparent_100%)]" />
              </div>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-0 z-20 hidden 2xl:block" aria-hidden="true">
            <div className="absolute top-[2%] right-[28%] flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 shadow-xl shadow-plum-900/10">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-violet-brand"><Mic className="h-5 w-5 text-white" /></span>
              <span className="text-sm font-semibold">“My washing machine<br />is not draining…”</span>
            </div>
            <div className="absolute top-[25%] right-[16%] w-72 rounded-2xl bg-white/95 p-4 pt-7 text-center shadow-xl shadow-plum-900/10">
              <span className="absolute -top-[4.5rem] left-1/2 grid h-[4.5rem] w-[4.5rem] -translate-x-1/2 place-items-center rounded-full border-4 border-white bg-white text-blue-600 shadow-lg"><Bot className="h-10 w-10" /></span>
              <div className="mb-3 flex items-center justify-center gap-2 text-sm font-bold"><Sparkles className="h-4 w-4 text-violet-brand" /> Analyzing your repair…</div>
              <ul className="space-y-2.5 text-sm text-left">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" /> Transcribing <span className="pill bg-lilac-100 text-violet-brand">Prisma</span></li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" /> Understanding <span className="pill bg-lilac-100 text-violet-brand">Gemini</span></li>
                <li className="flex items-center gap-2"><Loader2 className="h-5 w-5 shrink-0 animate-spin text-violet-brand" /> Speaking back <span className="pill bg-lilac-100 text-violet-brand">Timbre</span></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="relative z-10 mx-auto max-w-[1520px] px-6 pb-12">
          <h2 className="text-center text-3xl font-bold">A Unified Platform for the <span className="text-violet-brand">Repair Ecosystem</span></h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [User, "For Customers", "Report issues by voice, follow every step live and keep a verified Repair Passport.", "bg-lilac-100 text-violet-brand", s ? homeFor(s.profile.role) : "/signup"],
              [Wrench, "For Technicians", "Receive AI case briefs, record findings by voice and close jobs with verified checks.", "bg-blue-100 text-blue-600", "#features"],
              [Building2, "For Institutions", "Assign work, monitor SLAs and review quality across your service centre.", "bg-indigo-100 text-indigo-600", "#impact"],
              [Leaf, "For a Sustainable World", "Repair more, replace less. Extend appliance life and reduce e-waste.", "bg-emerald-100 text-emerald-600", "#impact"],
            ].map(([I, t, d, c, h]) => {
              const Icon = I as typeof User;
              return (
                <a key={t as string} href={h as string} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="flex items-center gap-3"><span className={`grid h-11 w-11 place-items-center rounded-full ${c}`}><Icon className="h-5 w-5" /></span><span className="font-bold">{t as string}</span></div>
                  <p className="mt-3 flex-1 text-sm text-muted">{d as string}</p>
                  <span className="mt-3 grid h-8 w-8 place-items-center self-end rounded-full bg-lilac-100 text-violet-brand group-hover:bg-violet-brand group-hover:text-white"><ArrowRight className="h-4 w-4" /></span>
                </a>
              );
            })}
          </div>

          <div className="mx-auto mt-8 grid max-w-5xl items-center gap-4 rounded-full border border-lilac-200 bg-lilac-50 px-8 py-4 md:grid-cols-[auto_1fr_1fr_1fr]">
            <div className="flex items-center gap-2 text-lg font-bold"><Sparkles className="h-6 w-6 text-violet-brand" /> Powered by</div>
            {[[AudioLines, "Gnani Prisma", "Speech to Text (Voice → Text)"], [Brain, "Google Gemini", "Reasoning (Understand → Ask)"], [AudioLines, "Gnani Timbre", "Text to Speech (Answer → Voice)"]].map(([I, t, d]) => {
              const Icon = I as typeof Mic;
              return <div key={t as string} className="flex items-center gap-3 md:border-l md:border-lilac-300 md:pl-6"><Icon className="h-8 w-8 text-violet-brand" /><span><span className="block font-bold">{t as string}</span><span className="text-xs text-muted">{d as string}</span></span></div>;
            })}
          </div>
        </div>
      </section>

      {/* ---------- How it works (workflow cards shown at native size to stay sharp) ---------- */}
      <section id="how" className="scroll-mt-24 bg-gradient-to-b from-white to-lilac-50 py-16">
        <div className="mx-auto max-w-[1480px] px-6">
          <h2 className="text-center text-3xl font-bold">How <span className="text-violet-brand">RepairOps Network</span> Works</h2>
          <p className="mt-2 text-center text-muted">From a simple voice complaint to a verified, knowledge-backed repair.</p>
          <div className="mx-auto mt-10 grid max-w-[1480px] grid-cols-2 items-center gap-5 sm:grid-cols-3 2xl:grid-cols-5 2xl:gap-8">
            {["01-report", "02-analyze", "03-collaborate", "04-repair-verify", "05-remember"].map((img, i) => (
              <div key={img} className="relative flex min-w-0 justify-center">
                <Image src={`/images/wf-${img}.png`} alt={["Report: speak or type your issue in your language", "Analyze: AI understands, asks smart questions", "Collaborate with technicians and experts", "Repair & verify with a guided checklist", "Remember: digital Repair Passport"][i]} width={266} height={246} unoptimized className="h-auto w-full max-w-[266px] object-contain" />
                {i < 4 && <span className="absolute top-1/2 left-full z-10 hidden h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white shadow 2xl:grid"><ArrowRight className="h-4 w-4 text-violet-brand" /></span>}
              </div>
            ))}
          </div>

          <div id="features" className="scroll-mt-24 mt-14 grid gap-6 lg:grid-cols-[1.4fr_1fr_0.9fr]">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#6a35df] via-[#8a5bea] to-[#cdb8f6] text-white">
              <Image src="/images/appliances-card.webp" alt="Refrigerator, air conditioner, washing machine, TV and laptop" width={372} height={268} className="absolute right-0 bottom-0 hidden h-auto max-h-full w-[50%] [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_25%),linear-gradient(to_bottom,transparent,black_25%)] sm:block" />
              <div className="relative max-w-[54%] p-8">
                <span className="pill bg-white px-3 py-1 text-sm text-plum-900">Works Across Devices</span>
                <h3 className="mt-4 text-3xl leading-tight font-bold">Not Just a Fix, <br />A Lifetime of Care</h3>
                <p className="mt-3 text-white/90">For home appliances, electronics, vehicles and more.</p>
              </div>
            </div>
            <ul className="flex flex-col justify-center gap-5">
              {[[ShieldCheck, "Repair History & Memory", "Never lose a repair detail again"], [Zap, "AI-Assisted Troubleshooting", "Focused questions before the visit"], [Users, "Expert Connect", "Technicians record expert guidance"], [GraduationCap, "Learn & Upskill", "Verified repairs become knowledge"]].map(([I, t, d]) => {
                const Icon = I as typeof Mic;
                return <li key={t as string} className="flex items-center gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lilac-100"><Icon className="h-5 w-5 text-violet-brand" /></span><span><span className="block font-bold">{t as string}</span><span className="text-sm text-muted">{d as string}</span></span></li>;
              })}
            </ul>
            <div className="card flex flex-col items-center justify-center p-6 text-center">
              <span className="text-4xl">🏆</span>
              <div className="relative mt-2 flex w-full items-center justify-center">
                <span className="absolute inset-y-0 left-0 w-9 text-violet-brand/35" aria-hidden="true"><LaurelBranch /></span>
                <span className="absolute inset-y-0 right-0 w-9 -scale-x-100 text-violet-brand/35" aria-hidden="true"><LaurelBranch /></span>
                <div className="relative z-10 px-9">
                  <p className="font-semibold">Built for the</p>
                  <p className="text-xl leading-tight font-extrabold text-violet-brand">Great Indian AI Internship Challenge</p>
                  <p className="mt-3 text-sm text-muted">Speech by</p>
                  <p className="text-xl font-bold">Gnani AI</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Trusted by / testimonials (REF-040) ---------- */}
      <section id="impact" className="scroll-mt-24 py-16">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-center text-3xl font-bold">Trusted by the <span className="text-violet-brand">Repair Ecosystem</span></h2>
          <p className="mt-2 text-center text-muted">A connected network of customers, technicians, workshops, suppliers and manufacturers.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[[Users, "10K+", "Repair Cases (Target)"], [Wrench, "500+", "Technicians (Target)"], [Store, "100+", "Workshops (Target)"], [Package, "50+", "Parts Suppliers (Target)"], [Factory, "10+", "Manufacturer Partners (Target)"]].map(([I, n, l]) => {
              const Icon = I as typeof Mic;
              return <div key={l as string} className="card flex items-center gap-4 p-5"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-lilac-100"><Icon className="h-7 w-7 text-violet-brand" /></span><span><span className="block text-3xl font-extrabold">{n as string}</span><span className="text-sm text-muted">{l as string}</span></span></div>;
            })}
          </div>
          <p className="mt-3 text-center text-xs text-muted">Pilot-phase network goals. Live today: {stats ? `${stats.repairs} repair requests · ${stats.verified} verified repairs · ${stats.techs} technicians · ${stats.centres} service centres` : "—"}.</p>

          <div className="mt-10 grid items-center gap-6 rounded-3xl bg-gradient-to-r from-lilac-200/70 to-lilac-50 p-8 lg:grid-cols-[0.75fr_2fr]">
            <div><h3 className="text-3xl font-bold">What Our Users Say</h3><p className="mt-2 text-lg text-muted">Real impact from the repair community.</p></div>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                ["customer", "Swapna R.", "Customer", "I could explain my issue in Telugu, and it guided me clearly and connected me to a verified technician. The repair history is very helpful!"],
                ["technician", "Ramesh K.", "Technician", "The AI asks the right questions, suggests possible causes and even gives a testing checklist. It saves a lot of time."],
                ["owner", "Sridhar M.", "Workshop Owner", "With RepairOps, our team handles more cases efficiently, keeps proper records and builds a valuable repair knowledge base."],
              ].map(([img, n, r, q]) => (
                <figure key={n} className="card p-5">
                  <div className="flex items-center gap-3">
                    <Image src={`/images/avatar-${img}.png`} alt="" width={60} height={60} className="h-14 w-14 rounded-full object-cover" />
                    <div><figcaption className="flex flex-wrap items-center gap-2 font-bold">{n}<span className="pill bg-lilac-100 text-violet-brand">{r}</span></figcaption>
                      <div className="flex text-amber-400" aria-label="5 out of 5">{[0, 1, 2, 3, 4].map((k) => <Star key={k} className="h-4 w-4 fill-current" />)}</div></div>
                  </div>
                  <blockquote className="mt-3 text-sm">“{q}”</blockquote>
                </figure>
              ))}
            </div>
          </div>
          <p className="mt-2 text-right text-[11px] text-muted">Testimonials are illustrative design personas for this prototype.</p>

          <h2 className="mt-16 text-center text-3xl font-bold">Roadmap & <span className="text-violet-brand">Future Expansion</span></h2>
          <p className="mt-2 text-center text-muted">Starting with home appliances, and expanding to a complete repair ecosystem.</p>
          <div className="mx-auto mt-8 grid max-w-5xl gap-4 rounded-full border border-lilac-200 px-8 py-5 sm:grid-cols-2 lg:grid-cols-4">
            {[[Target, "Phase 1 (Now)", "Home Appliances", "Washing machine, fridge, AC"], [Bike, "Phase 2", "Vehicles", "Two-wheelers, cars"], [Laptop, "Phase 3", "Electronics", "Mobiles, laptops, TVs"], [Cog, "Phase 4", "Equipment & Industrial", "Pumps, generators, tools"]].map(([I, p, t, d], i) => {
              const Icon = I as typeof Mic;
              return <div key={p as string} className="flex items-center gap-3"><span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${i === 0 ? "bg-violet-brand text-white" : "bg-lilac-100 text-violet-brand"}`}><Icon className="h-5 w-5" /></span><span><span className={`pill ${i === 0 ? "bg-violet-brand text-white" : "bg-lilac-100 text-violet-brand"}`}>{p as string}</span><span className="mt-1 block font-bold">{t as string}</span><span className="text-xs text-muted">{d as string}</span></span></div>;
            })}
          </div>
        </div>
      </section>

      {/* ---------- CTA banner ---------- */}
      <section className="px-6 pb-12">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#7b3bed] to-[#4a1ec6]">
          <Image src="/images/cta-technician.webp" alt="" width={2172} height={724} className="absolute top-0 left-0 hidden h-full w-auto max-w-none [mask-image:linear-gradient(to_right,black_60%,transparent)] md:block" />
          <div className="relative grid items-center gap-6 px-8 py-12 md:grid-cols-[36%_1fr_auto] md:py-16">
            <div />
            <div className="text-white">
              <span className="pill bg-white/20 px-3 py-1 text-sm">Join the Repair Intelligence Network</span>
              <h2 className="mt-3 text-4xl leading-tight font-extrabold">Make Repairs Smarter, <br /><span className="text-lilac-200">Together.</span></h2>
            </div>
            <div className="flex flex-col gap-3">
              <Link href={cta.href} className="btn rounded-full bg-white px-8 py-3.5 text-base text-plum-900 hover:bg-lilac-100"><Rocket className="h-5 w-5 text-violet-brand" /> {s ? "Open my workspace" : "Get Started Free"} <ArrowRight className="h-4 w-4" /></Link>
              <a href="#how" className="btn rounded-full border-2 border-white px-8 py-3.5 text-base text-white hover:bg-white/10">See How It Works</a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-lilac-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-6">
          <div className="flex items-center gap-4"><Logo /><span className="hidden h-8 border-l border-lilac-300 sm:block" /><span className="text-sm text-muted">Speech by <b className="text-violet-brand">Gnani AI</b> · Reasoning by Google Gemini</span></div>
          <nav className="flex gap-6 text-sm font-medium">
            <a href="#how">About</a><Link href="/login">Log In</Link><a href="mailto:support@repairops.example">Contact</a>
          </nav>
          <div role="group" aria-label="Social media" className="flex items-center gap-4">
            <SocialMark name="LinkedIn"><svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true"><path d="M20.45 2H3.55A1.55 1.55 0 0 0 2 3.55v16.9A1.55 1.55 0 0 0 3.55 22h16.9A1.55 1.55 0 0 0 22 20.45V3.55A1.55 1.55 0 0 0 20.45 2ZM8 19H5V9h3ZM6.5 7.65a1.75 1.75 0 1 1 0-3.5 1.75 1.75 0 0 1 0 3.5ZM19 19h-3v-4.87c0-1.16-.02-2.66-1.62-2.66s-1.87 1.27-1.87 2.58V19h-3V9h2.88v1.37h.04A3.16 3.16 0 0 1 15.28 8.8C18.32 8.8 19 10.8 19 13.4Z" /></svg></SocialMark>
            <SocialMark name="GitHub"><svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.54v-2.1c-3.1.67-3.75-1.32-3.75-1.32-.5-1.28-1.23-1.62-1.23-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.72 1.15 1.72 1.15 1 1.71 2.61 1.22 3.25.93.1-.72.39-1.22.71-1.5-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.06 1.14a10.65 10.65 0 0 1 5.57 0c2.12-1.44 3.06-1.14 3.06-1.14.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.34.76 1 .76 2.02v3.13c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" /></svg></SocialMark>
            <SocialMark name="YouTube"><svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.12C19.54 3.57 12 3.57 12 3.57s-7.54 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.12c1.86.5 9.4.5 9.4.5s7.54 0 9.4-.5a3 3 0 0 0 2.1-2.12A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.55 15.58V8.42L15.82 12Z" /></svg></SocialMark>
          </div>
        </div>
      </footer>
    </div>
  );
}
