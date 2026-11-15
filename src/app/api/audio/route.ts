import { NextResponse } from "next/server";
import { route, apiError } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabase/server";

// Returns a short-lived signed URL for a private audio file, after checking repair access via RLS.
export const GET = route<object>(async (s, req) => {
  const path = new URL(req.url).searchParams.get("path") ?? "";
  const [owner, repairId] = path.split("/");
  if (!owner || !repairId || path.includes("..")) return apiError("INVALID_INPUT", "Bad path", 400);
  const allowed = owner === s.user.id ||
    !!(await s.sb.from("repair_requests").select("id").eq("id", repairId).maybeSingle()).data;
  if (!allowed) return apiError("FORBIDDEN", "Not allowed", 403);
  const { data, error } = await supabaseAdmin().storage.from("audio").createSignedUrl(path, 300);
  if (error || !data) return apiError("NOT_FOUND", "Audio not found", 404);
  return NextResponse.redirect(data.signedUrl);
});
