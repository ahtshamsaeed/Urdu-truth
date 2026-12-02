import { ProfileScreen } from "../../../components/workspace-screens";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

export default async function ProfilePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) redirect("/login");

  const metadataName =
    typeof user.user_metadata.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const email = user.email ?? "";
  const fullName = metadataName || email.split("@")[0] || "UrduTruth user";

  return (
    <ProfileScreen
      fullName={fullName}
      email={email}
      memberSince={user.created_at}
    />
  );
}
