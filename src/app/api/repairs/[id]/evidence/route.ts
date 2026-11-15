import { NextResponse } from "next/server";
import { route, apiError } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabase/server";

const MAX = 5 * 1024 * 1024;
// Magic bytes: JPEG FF D8 FF, PNG 89 50 4E 47, WEBP "RIFF....WEBP"
function sniff(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

// Customer (or assigned technician) attaches a photo to a repair. Stored privately in the evidence bucket.
export const POST = route<{ id: string }>(async (s, req, { id }) => {
  const { data: repair } = await s.sb.from("repair_requests").select("id, customer_id, assigned_technician_id").eq("id", id).maybeSingle();
  if (!repair || (repair.customer_id !== s.user.id && repair.assigned_technician_id !== s.user.id)) return apiError("FORBIDDEN", "You cannot add photos to this repair.", 403);
  const form = await req.formData();
  const file = form.get("photo");
  const description = String(form.get("description") ?? "").slice(0, 200) || null;
  if (!(file instanceof Blob) || !file.size) return apiError("INVALID_INPUT", "No photo received.", 400);
  if (file.size > MAX) return apiError("FILE_TOO_LARGE", "Photos must be under 5 MB.", 413);
  const type = sniff(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!type) return apiError("UNSUPPORTED_MEDIA", "Please upload a JPG, PNG or WEBP photo.", 415);
  const path = `${s.user.id}/${id}/photo-${crypto.randomUUID()}.${type.split("/")[1]}`;
  const db = supabaseAdmin();
  const up = await db.storage.from("evidence").upload(path, file, { contentType: type });
  if (up.error) return apiError("UPLOAD_FAILED", "Could not store the photo. Please retry.", 502, true);
  await db.from("repair_evidence").insert({
    repair_id: id, uploaded_by: s.user.id, storage_path: path, media_type: type, size_bytes: file.size, description,
    provenance: repair.customer_id === s.user.id ? "customer_reported" : "technician_observed",
  });
  return NextResponse.json({ ok: true });
});
