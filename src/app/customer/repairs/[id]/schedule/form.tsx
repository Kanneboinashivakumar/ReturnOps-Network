"use client";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { Loader2, CalendarDays, Clock, MapPin, Star, ShieldCheck, ArrowLeft, UserCheck, Award, Zap } from "lucide-react";
import { scheduleVisit, type ActionState } from "../../../actions";

const SLOTS = [["09:00", "09:00 – 11:00 AM"], ["11:00", "11:00 AM – 01:00 PM"], ["14:00", "02:00 – 04:00 PM"], ["16:00", "04:00 – 06:00 PM"]] as const;
type Tech = { id: string; name: string; avatar: string | null; specialty: string | null; years: number | null; rating: number | null; reviews: number; completed: number; open: number; area: string | null };

export function ScheduleForm({ repairId, defaultAddress, current, techs, canChoose, currentTech }: {
  repairId: string; defaultAddress: string; current: string | null; techs: Tech[]; canChoose: boolean; currentTech: string | null;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(scheduleVisit, null);
  const days = useMemo(() => Array.from({ length: 10 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; }), []);
  const iso = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [date, setDate] = useState(iso(days[1]));
  const [slot, setSlot] = useState("");
  const [tech, setTech] = useState(currentTech ?? techs[0]?.id ?? "");
  const [now] = useState(() => Date.now());
  const isPast = (s: string) => new Date(`${date}T${s}:00+05:30`).getTime() < now + 30 * 60 * 1000;
  const earliest = [...techs].sort((a, b) => a.open - b.open)[0]?.id;

  return (
    <form action={action} className="min-w-0 space-y-4">
      <input type="hidden" name="repair_id" value={repairId} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="slot" value={slot} />
      <input type="hidden" name="technician_id" value={canChoose ? tech : ""} />
      <div className="card grid gap-6 p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section>
          <h3 className="mb-3 flex items-center gap-2 font-bold"><UserCheck className="h-5 w-5 text-plum-600" /> Choose a Technician</h3>
          {!canChoose && <p className="mb-3 rounded-lg bg-lilac-50 p-2 text-xs text-muted">Your technician is already working on this repair — you can still change the visit time.</p>}
          <div className="space-y-3" role="radiogroup" aria-label="Technician">
            {techs.map((t, i) => (
              <label key={t.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${tech === t.id ? "border-plum-600 bg-lilac-100" : "border-lilac-200 hover:border-lilac-300"} ${canChoose ? "" : "pointer-events-none opacity-60"}`}>
                <input type="radio" name="tech-choice" value={t.id} checked={tech === t.id} onChange={() => setTech(t.id)} className="h-4 w-4 accent-plum-600" disabled={!canChoose} />
                {t.avatar
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={t.avatar} alt="" className="h-14 w-14 rounded-xl object-cover" />
                  : <span className="grid h-14 w-14 place-items-center rounded-xl bg-lilac-200 font-bold text-plum-700">{t.name[0]}</span>}
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-bold">{t.name}
                    {i === 0 && t.rating && <span className="pill bg-white text-plum-700"><Award className="h-3 w-3" /> Top rated</span>}
                    {t.id === earliest && i !== 0 && <span className="pill bg-amber-100 text-amber-800"><Zap className="h-3 w-3" /> Earliest slot</span>}
                  </span>
                  <span className="block truncate text-xs text-muted">{t.specialty ?? "Appliance technician"}{t.years ? ` · ${t.years} yrs exp` : ""}</span>
                  <span className="mt-1 flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{t.rating ? `${t.rating} (${t.reviews} review${t.reviews === 1 ? "" : "s"})` : "New"}</span>
                    <span className="flex items-center gap-1 text-emerald-700"><ShieldCheck className="h-3.5 w-3.5" /> Verified · {t.completed} repairs</span>
                  </span>
                </span>
              </label>
            ))}
            {!techs.length && <p className="text-sm text-muted">No technicians available yet — the service centre will assign one.</p>}
          </div>
        </section>
        <section>
          <h3 className="mb-3 flex items-center gap-2 font-bold"><CalendarDays className="h-5 w-5 text-plum-600" /> Pick a Date & Time</h3>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {days.map((d) => (
              <button key={iso(d)} type="button" onClick={() => { setDate(iso(d)); setSlot(""); }} aria-pressed={date === iso(d)}
                className={`flex min-w-14 flex-col items-center rounded-xl border px-2 py-2 ${date === iso(d) ? "border-plum-600 bg-plum-600 text-white" : "border-lilac-200 hover:border-lilac-300"}`}>
                <span className="text-xs">{d.toLocaleDateString("en-IN", { weekday: "short" })}</span>
                <span className="text-lg font-bold">{d.getDate()}</span>
                <span className="text-[10px]">{d.toLocaleDateString("en-IN", { month: "short" })}</span>
              </button>
            ))}
          </div>
          <h4 className="mt-4 mb-2 flex items-center gap-2 text-sm font-semibold"><Clock className="h-4 w-4 text-plum-600" /> Available time slots</h4>
          <div className="grid grid-cols-2 gap-2">
            {SLOTS.map(([s, label]) => (
              <button key={s} type="button" disabled={isPast(s)} onClick={() => setSlot(s)} aria-pressed={slot === s}
                className={`rounded-xl border py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 ${slot === s ? "border-plum-600 bg-plum-600 text-white" : "border-lilac-200 hover:border-lilac-300"}`}>{label}</button>
            ))}
          </div>
          <label htmlFor="address" className="mt-4 mb-2 flex items-center gap-2 text-sm font-semibold"><MapPin className="h-4 w-4 text-plum-600" /> Service location</label>
          <textarea id="address" name="address" required minLength={5} maxLength={200} rows={2} defaultValue={defaultAddress} className="input" placeholder="House, street, area, city" />
          {current && <p className="mt-2 text-xs text-muted">Currently booked: {new Date(current).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>}
        </section>
      </div>
      {state?.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="flex flex-wrap justify-between gap-3">
        <Link href={`/customer/repairs/${repairId}/investigate`} className="btn-secondary px-6 py-3"><ArrowLeft className="h-4 w-4" /> Back to Investigation</Link>
        <button className="btn-primary px-8 py-3" disabled={pending || !slot}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarDays className="h-4 w-4" />} Confirm Appointment</button>
      </div>
    </form>
  );
}
