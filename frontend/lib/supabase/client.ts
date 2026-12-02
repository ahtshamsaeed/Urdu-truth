import { createBrowserClient } from "@supabase/ssr";
import {
  SESSION_COOKIE_MAX_AGE,
  SESSION_PREFERENCE_COOKIE,
} from "./constants";

function getBrowserCookies() {
  if (typeof document === "undefined") return [];

  return document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .filter(Boolean)
    .map((cookie) => {
      const separator = cookie.indexOf("=");
      if (separator < 0) {
        throw new Error("The browser returned an invalid cookie.");
      }
      return {
        name: decodeURIComponent(cookie.slice(0, separator)),
        value: decodeURIComponent(cookie.slice(separator + 1)),
      };
    });
}

function writeBrowserCookie(
  name: string,
  value: string,
  options: {
    domain?: string;
    expires?: Date;
    httpOnly?: boolean;
    maxAge?: number;
    path?: string;
    sameSite?: boolean | "lax" | "strict" | "none";
    secure?: boolean;
  },
  rememberSession: boolean,
) {
  const attributes = [
    `${encodeURIComponent(name)}=${encodeURIComponent(value)}`,
    `Path=${options.path ?? "/"}`,
  ];
  if (options.domain) attributes.push(`Domain=${options.domain}`);
  if (options.expires) attributes.push(`Expires=${options.expires.toUTCString()}`);

  const maxAge =
    options.maxAge === 0
      ? 0
      : rememberSession
        ? options.maxAge ?? SESSION_COOKIE_MAX_AGE
        : undefined;
  if (maxAge !== undefined) attributes.push(`Max-Age=${maxAge}`);

  const sameSite =
    options.sameSite === true
      ? "strict"
      : options.sameSite === false
        ? undefined
        : options.sameSite ?? "lax";
  if (sameSite) {
    attributes.push(
      `SameSite=${sameSite[0].toUpperCase()}${sameSite.slice(1)}`,
    );
  }
  if (options.secure) attributes.push("Secure");
  if (options.httpOnly) {
    throw new Error("Supabase browser auth cookies cannot be HttpOnly.");
  }

  document.cookie = attributes.join("; ");
}

export function setSessionPreference(rememberSession: boolean) {
  const maxAge = rememberSession
    ? `; Max-Age=${SESSION_COOKIE_MAX_AGE}`
    : "";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_PREFERENCE_COOKIE}=${rememberSession}; Path=/; SameSite=Lax${maxAge}${secure}`;
}

export function clearSessionPreference() {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_PREFERENCE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

export function createSupabaseBrowserClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to frontend/.env.local.",
    );
  }

  return createBrowserClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll: getBrowserCookies,
      setAll(cookiesToSet) {
        const rememberSession =
          getBrowserCookies().find(
            ({ name }) => name === SESSION_PREFERENCE_COOKIE,
          )?.value === "true";

        cookiesToSet.forEach(({ name, value, options }) => {
          writeBrowserCookie(name, value, options, rememberSession);
        });
      },
    },
  });
}
