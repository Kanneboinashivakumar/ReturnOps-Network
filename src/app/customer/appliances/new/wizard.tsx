"use client";
import { useActionState, useRef, useState } from "react";
import { Check, Upload, FileText, Loader2, ShieldCheck, Info, Pencil, ArrowLeft, ArrowRight } from "lucide-react";
import { createAppliance, type ActionState } from "../../actions";
import { APPLIANCE_TYPES, applianceType, ApplianceIcon } from "@/components/ui";

const STEPS = ["Appliance Details", "Purchase & Warranty", "Review & Add"];

// Add Appliance (REF-018) -> Purchase & Warranty (REF-053) -> Review & Add (REF-041). One form, real submission.
export function ApplianceWizard() {
  const [step, setStep] = useState(0);
  const [state, action, pending] = useActionState<ActionState, FormData>(createAppliance, null);
  const formRef = useRef<HTMLFormElement>(null);
  const [vals, setVals] = useState<Record<string, string>>({ category: "washing_machine" });
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setVals((v) => ({ ...v, [k]: e.target.value }));

  function next() {
    setErr(null);
    if (step === 0 && !vals.brand?.trim()) return setErr("Please enter the brand.");
    if (step === 1 && vals.purchase_date && vals.warranty_expiry && vals.warranty_expiry < vals.purchase_date) return setErr("Warranty expiry cannot be before the purchase date.");
    if (step === 1 && file && file.size > 5 * 1024 * 1024) return setErr("Invoice must be under 5 MB.");
    setStep((s) => s + 1);
  }

  const field = (k: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label" htmlFor={k}>{label}</label>
      <input id={k} name={k} value={vals[k] ?? ""} onChange={set(k)} className="input" {...props} />
    </div>
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <form ref={formRef} action={action}className="card p-6">
        <ol className="mb-8 flex items-center gap-2" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-2">
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${i < step ? "bg-emerald-500 text-white" : i === step ? "bg-plum-600 text-white" : "border border-lilac-300 text-muted"}`}>
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span className={`hidden text-sm sm:block ${i === step ? "font-semibold" : "text-muted"}`}>{s}</span>
              {i < STEPS.length - 1 && <span className="h-px flex-1 bg-lilac-300" />}
            </li>
          ))}
        </ol>

        {/* All inputs stay mounted so the final submit contains every value. */}
        <div className={step === 0 ? "space-y-5" : "hidden"}>
          <div>
            <span className="label">Appliance type</span>
            <div className="grid max-h-[340px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-5">
              {APPLIANCE_TYPES.map((t) => (
                <button type="button" key={t.value} onClick={() => setVals((v) => ({ ...v, category: t.value }))} aria-pressed={vals.category === t.value}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-medium ${vals.category === t.value ? "border-plum-600 bg-lilac-100 text-plum-700" : "border-lilac-200 hover:border-lilac-300"}`}>
                  <ApplianceIcon category={t.value} size="md" /> <span className="text-center leading-tight">{t.label}</span>
                </button>
              ))}
            </div>
            <input type="hidden" name="category" value={vals.category} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("brand", "Brand *", { placeholder: "e.g. Samsung", maxLength: 60 })}
            {field("model", "Model number", { placeholder: "e.g. WW70T4020CX", maxLength: 80 })}
            {field("serial_number", "Serial number", { placeholder: "Found on the rating label", maxLength: 80 })}
            {field("capacity", "Capacity / size", { placeholder: "e.g. 7 kg, 1.5 ton", maxLength: 40 })}
            {field("nickname", "Nickname", { placeholder: "e.g. Home Washer", maxLength: 60 })}
            {field("location", "Location in home", { placeholder: "e.g. Utility area", maxLength: 60 })}
          </div>
        </div>

        <div className={step === 1 ? "space-y-5" : "hidden"}>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("purchase_date", "Purchase date", { type: "date", max: new Date().toISOString().slice(0, 10) })}
            {field("purchase_price", "Purchase price (₹)", { type: "number", min: 0, step: "1", inputMode: "numeric" })}
            {field("retailer", "Purchased from", { placeholder: "Store or website", maxLength: 80 })}
            {field("invoice_number", "Invoice number", { maxLength: 60 })}
            {field("warranty_provider", "Warranty provider", { placeholder: "Manufacturer / extended", maxLength: 80 })}
            <div>
              <label className="label" htmlFor="warranty_type">Warranty type</label>
              <select id="warranty_type" name="warranty_type" value={vals.warranty_type ?? ""} onChange={set("warranty_type")} className="input">
                <option value="">Not sure</option><option>Standard</option><option>Extended</option><option>Comprehensive</option><option>No warranty</option>
              </select>
            </div>
            {field("warranty_expiry", "Warranty expiry", { type: "date" })}
          </div>
          <div>
            <span className="label">Invoice / warranty card (PDF, JPG, PNG · max 5 MB)</span>
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-lilac-300 bg-lilac-50 p-6 text-center hover:border-plum-500">
              <Upload className="h-6 w-6 text-plum-600" />
              <span className="text-sm">{file ? <><FileText className="mr-1 inline h-4 w-4" />{file.name} ({Math.round(file.size / 1024)} KB)</> : "Click to upload your invoice"}</span>
              <input type="file" name="invoice" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>
        </div>

        {step === 2 && (
          <div className="space-y-4">
            {[
              { title: "Appliance Details", go: 0, rows: [["Type", applianceType(vals.category).label], ["Brand", vals.brand], ["Model", vals.model], ["Serial number", vals.serial_number], ["Capacity", vals.capacity], ["Nickname", vals.nickname], ["Location", vals.location]] },
              { title: "Purchase & Warranty", go: 1, rows: [["Purchase date", vals.purchase_date], ["Price", vals.purchase_price && `₹${Number(vals.purchase_price).toLocaleString("en-IN")}`], ["Retailer", vals.retailer], ["Invoice no.", vals.invoice_number], ["Warranty", [vals.warranty_type, vals.warranty_provider].filter(Boolean).join(" · ")], ["Warranty expiry", vals.warranty_expiry], ["Invoice file", file?.name]] },
            ].map((sec) => (
              <section key={sec.title} className="rounded-xl border border-lilac-200 p-4">
                <div className="mb-2 flex items-center justify-between"><h3 className="font-semibold">{sec.title}</h3>
                  <button type="button" onClick={() => setStep(sec.go)} className="btn-ghost px-2 py-1 text-xs"><Pencil className="h-3.5 w-3.5" /> Edit</button></div>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  {sec.rows.map(([k, v]) => (<div key={k}><dt className="text-muted">{k}</dt><dd className="font-medium">{v || "—"}</dd></div>))}
                </dl>
              </section>
            ))}
          </div>
        )}

        {(err || state?.error) && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err || state?.error}</p>}

        <div className="mt-8 flex justify-between">
          {step > 0 ? <button type="button" onClick={() => setStep((s) => s - 1)} className="btn-secondary"><ArrowLeft className="h-4 w-4" /> Back</button> : <span />}
          {step < 2
            ? <button key="next" type="button" onClick={next} className="btn-primary">Continue <ArrowRight className="h-4 w-4" /></button>
            : <button key="submit" type="submit" disabled={pending} className="btn-primary">{pending && <Loader2 className="h-4 w-4 animate-spin" />} Add Appliance</button>}
        </div>
      </form>

      <aside className="space-y-4">
        <div className="card p-5">
          <h3 className="flex items-center gap-2 font-semibold"><Info className="h-5 w-5 text-plum-600" /> Why does this matter?</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>• Model and serial number help technicians find compatible parts.</li>
            <li>• Purchase and warranty details are kept in your Repair Passport.</li>
            <li>• Saved appliances make future repair reports faster.</li>
          </ul>
        </div>
        <div className="card flex gap-3 p-5 text-sm">
          <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
          <p className="text-muted">Documents are stored privately and only shared with technicians handling your repairs. Warranty status is not verified with manufacturers.</p>
        </div>
      </aside>
    </div>
  );
}
