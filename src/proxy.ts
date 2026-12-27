import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/env";

const MEMBERS_ONLY = ["/home", "/edit", "/paint-shop", "/top-8", "/new-password", "/cliques/new"];
const SIGNED_OUT_ONLY = ["/", "/login", "/signup"];

// Refreshes the Supabase session cookie, then sends people to the right side of the door.
// These redirects are a convenience. Row level security is what protects the data.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(toSet, headers) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const { pathname, search } = request.nextUrl;

  let target: URL | null = null;
  if (!signedIn && MEMBERS_ONLY.includes(pathname)) {
    target = new URL("/login", request.url);
    target.searchParams.set("next", pathname + search);
  } else if (signedIn && SIGNED_OUT_ONLY.includes(pathname)) {
    target = new URL("/home", request.url);
  }
  if (!target) return response;

  const redirect = NextResponse.redirect(target);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|svg|jpg|webp)$).*)"],
};
