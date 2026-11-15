import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refreshes the Supabase session cookie and gates workspace routes. Role checks happen in layouts + RLS.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const p = request.nextUrl.pathname;
  // Public pages and API routes (which authenticate themselves) skip the Supabase round-trip.
  if (!/^\/(customer|technician|admin|expert)(\/|$)/.test(p)) return response;
  const { data } = await sb.auth.getUser();
  if (!data.user && /^\/(customer|technician|admin|expert)(\/|$)/.test(p)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", p);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/|.*\.(?:png|jpg|svg|webp|wav)$).*)"],
};
