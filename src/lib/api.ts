import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ProviderError } from "@/lib/ai/providers";
import { getSession } from "@/lib/supabase/server";

export function apiError(code: string, message: string, status: number, retryable = false) {
  return NextResponse.json({ error: { code, message, retryable, requestId: crypto.randomUUID() } }, { status });
}

/** Wraps a route: requires a session and converts known errors into the standard error envelope. */
export function route<T>(handler: (s: NonNullable<Awaited<ReturnType<typeof getSession>>>, req: Request, params: T) => Promise<Response>) {
  return async (req: Request, ctx: { params: Promise<T> }) => {
    const s = await getSession();
    if (!s) return apiError("UNAUTHORIZED", "Please sign in again.", 401);
    try {
      return await handler(s, req, await ctx.params);
    } catch (e) {
      if (e instanceof ZodError) return apiError("INVALID_INPUT", e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "), 400);
      if (e instanceof ProviderError) return apiError(e.code, e.message, e.code === "RATE_LIMITED" ? 429 : 502, e.retryable);
      console.error(e);
      return apiError("INTERNAL", "Something went wrong. Your work is saved — please retry.", 500, true);
    }
  };
}
