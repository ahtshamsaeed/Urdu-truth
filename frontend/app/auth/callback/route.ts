import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return (
    value === "signup" ||
    value === "invite" ||
    value === "magiclink" ||
    value === "recovery" ||
    value === "email_change" ||
    value === "email"
  );
}

function getSafeNextUrl(path: string | null, requestUrl: URL) {
  if (!path?.startsWith("/") || path.startsWith("//") || path.includes("\\")) {
    return new URL("/dashboard", requestUrl);
  }

  const destination = new URL(path, requestUrl);
  return destination.origin === requestUrl.origin
    ? destination
    : new URL("/dashboard", requestUrl);
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const nextPath = request.nextUrl.searchParams.get("next");
  const recoveryFlow = nextPath === "/reset-password";
  const signupFlow = nextPath === "/login";
  const failureUrl = new URL(
    recoveryFlow
      ? "/forgot-password?error=link_expired"
      : signupFlow
        ? "/signup?error=link_expired"
      : "/login?error=oauth_callback_failed",
    request.url,
  );
  const callbackError =
    request.nextUrl.searchParams.has("error") ||
    request.nextUrl.searchParams.has("error_code") ||
    request.nextUrl.searchParams.has("error_description");

  if (callbackError || (!code && (!tokenHash || !isEmailOtpType(type)))) {
    return NextResponse.redirect(
      recoveryFlow
        ? new URL("/forgot-password?error=link_expired", request.url)
        : signupFlow
          ? new URL("/signup?error=link_expired", request.url)
        : new URL("/login?error=missing_auth_code", request.url),
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return NextResponse.redirect(failureUrl);
      }
    } else if (tokenHash && isEmailOtpType(type)) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (error) {
        return NextResponse.redirect(failureUrl);
      }
    }

    return NextResponse.redirect(getSafeNextUrl(nextPath, request.nextUrl));
  } catch {
    return NextResponse.redirect(failureUrl);
  }
}
