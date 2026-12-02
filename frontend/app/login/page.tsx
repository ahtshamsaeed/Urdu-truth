import Login from "./login";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; password_updated?: string }>;
}) {
  const { error, password_updated: passwordUpdated } = await searchParams;
  return (
    <Login
      initialError={error}
      passwordUpdated={passwordUpdated === "1"}
    />
  );
}
