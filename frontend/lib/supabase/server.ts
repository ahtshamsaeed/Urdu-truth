import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SESSION_PREFERENCE_COOKIE } from "./constants";

export async function createSupabaseServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to frontend/.env.local.",
    );
  }

  const cookieStore = await cookies();
  const rememberSession =
    cookieStore.get(SESSION_PREFERENCE_COOKIE)?.value === "true";

  return createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, {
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
}
