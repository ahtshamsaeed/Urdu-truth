import { redirect } from "next/navigation";
import CheckHistory from "../../../components/check-history";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

export default async function HistoryPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: checks, error } = await supabase
    .from("checks")
    .select("id, user_id, input_text, image_url, verdict, confidence, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Could not load the user's check history.", error);
    throw new Error("Your check history could not be loaded. Please try again.");
  }

  return <CheckHistory initialChecks={checks ?? []} />;
}
