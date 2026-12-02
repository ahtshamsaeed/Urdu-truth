import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_PREFERENCE_COOKIE } from "./lib/supabase/constants";

export async function proxy(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    return NextResponse.next({ request });
  }

  const rememberSession =
    request.cookies.get(SESSION_PREFERENCE_COOKIE)?.value === "true";
  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, {
            ...options,
            maxAge:
              options?.maxAge === 0
                ? 0
                : rememberSession
                  ? options?.maxAge
                  : undefined,
          });
        });
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  if (error) {
    console.error("Could not verify the Supabase session.", error);
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set(
      "error",
      "session_verification_failed",
    );
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!data?.claims) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/check/:path*",
    "/analysis/:path*",
    "/result/:path*",
    "/evidence/:path*",
    "/history/:path*",
    "/saved/:path*",
    "/settings/:path*",
    "/profile/:path*",
    "/how-it-works/:path*",
  ],
};
