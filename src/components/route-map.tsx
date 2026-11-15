import { Home, MapPin, Navigation, ExternalLink, CalendarDays } from "lucide-react";

// Visit location card (REF-017). Real embedded map of the stored visit address (Google Maps embed, no API key).
// Live technician GPS is not implemented, which the card states; "Open in Maps" gives real directions.
const minutesUntil = (d: Date | null) => (d ? Math.round((d.getTime() - Date.now()) / 60000) : null);

export function RouteMap({ address, technician, scheduledAt, status }: { address: string | null; technician: string | null; scheduledAt: string | null; status: string }) {
  const when = scheduledAt ? new Date(scheduledAt) : null;
  // Demo addresses carry a "(demo)" tag; strip it so the map geocodes the real locality.
  // Centre on the locality (last part of the address) — house/building names geocode unreliably.
  const area = address ? address.replace(/\(demo\)/gi, "").split(",").map((p) => p.trim()).filter(Boolean).slice(-1)[0] : null;
  const mapQuery = area ? (/hyderabad|bengaluru|india/i.test(area) ? area : `${area}, Hyderabad`) : null;
  const mins = minutesUntil(when);
  const done = ["completed_verified", "closed_unverified", "cancelled"].includes(status);
  const working = ["under_investigation", "repair_in_progress", "awaiting_quality_check", "awaiting_parts", "awaiting_expert"].includes(status);
  const headline = done ? "Visit completed" : working ? `${technician ?? "Technician"} is working on your appliance`
    : !technician ? "Technician not assigned yet" : mins === null ? "Visit not scheduled yet"
    : mins > 1440 ? `Visit in ${Math.round(mins / 1440)} day${Math.round(mins / 1440) > 1 ? "s" : ""}` : mins > 60 ? `Visit in ${Math.floor(mins / 60)} h ${mins % 60} min` : mins > 0 ? `Visit in ${mins} min` : "Visit window has started";

  return (
    <section className="card grid gap-4 p-4 sm:grid-cols-[1.4fr_1fr]">
      <div className="relative min-h-52 overflow-hidden rounded-xl border border-lilac-200 bg-lilac-50">
        {mapQuery ? (
          <iframe title="Visit location map" src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=15&output=embed`}
            className="absolute inset-0 h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        ) : null}
        {mapQuery && !done && technician && (
          // Illustrative route overlay: technician → home (map is centred on the visit locality).
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <path d="M86 18 C 78 30, 70 26, 64 38 S 56 52, 50 54" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 9 }} />
              <path d="M86 18 C 78 30, 70 26, 64 38 S 56 52, 50 54" fill="none" stroke="#6d28d9" strokeLinecap="round" strokeDasharray={working ? "0" : "10 7"} vectorEffect="non-scaling-stroke" style={{ strokeWidth: 5 }} />
            </svg>
            <span className="absolute top-[18%] left-[86%] grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-violet-brand text-white shadow-lg"><Navigation className="h-4 w-4" /></span>
            <span className="absolute top-[54%] left-[50%] grid h-10 w-10 -translate-x-1/2 -translate-y-full rotate-45 place-items-center rounded-full rounded-br-none bg-plum-700 text-white shadow-lg"><Home className="h-5 w-5 -rotate-45" /></span>
          </div>
        )}
        {!mapQuery && (
          <div className="grid h-full min-h-52 place-items-center p-4 text-center text-sm text-muted"><span><Home className="mx-auto mb-2 h-6 w-6 text-plum-600" />Add a visit address to see the map</span></div>
        )}
        <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-medium text-plum-800 shadow">Visit location · live technician GPS not enabled</span>
      </div>
      <div className="flex flex-col justify-center gap-3 text-sm">
        <div className="flex items-start gap-2 font-semibold"><Navigation className="mt-0.5 h-4 w-4 shrink-0 text-plum-600" />{headline}</div>
        {when && <div className="flex items-start gap-2 text-muted"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0" />{when.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</div>}
        <div className="flex items-start gap-2 text-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{address ?? "Add your visit address when scheduling"}</div>
        {address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className="btn-secondary w-full"><ExternalLink className="h-4 w-4" /> Open in Maps</a>}
      </div>
    </section>
  );
}
