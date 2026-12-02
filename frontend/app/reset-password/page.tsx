import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "../../lib/supabase/server";
import ResetPasswordForm from "./reset-password-form";

export default async function ResetPasswordPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/forgot-password?error=invalid_link");
  }

  return <ResetPasswordForm />;
}
