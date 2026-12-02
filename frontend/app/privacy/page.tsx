import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#06111f] px-4 py-8 text-slate-200 sm:px-6 sm:py-12">
      <article className="mx-auto max-w-2xl rounded-[24px] border border-white/[0.09] bg-[linear-gradient(145deg,rgba(13,28,47,0.98),rgba(8,18,33,0.98))] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.28)] sm:p-8">
        <Link
          href="/"
          className="text-sm font-semibold text-cyan-300 transition hover:text-cyan-200"
        >
          UrduTruth
        </Link>
        <h1 className="mt-7 text-3xl font-semibold tracking-[-0.035em] text-white sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-5 text-[15px] leading-7 text-slate-300">
          UrduTruth processes submitted text and images to provide
          fact-checking results. Account information is used to authenticate
          and manage your checks.
        </p>
        <p className="mt-4 text-[15px] leading-7 text-slate-300">
          Images are not stored by the application. Protect credentials and do
          not submit sensitive personal information unless necessary.
        </p>
        <Link
          href="/signup"
          className="mt-8 inline-flex min-h-11 items-center rounded-xl bg-cyan-400 px-5 text-sm font-semibold text-[#04111b] transition hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1728]"
        >
          Back to signup
        </Link>
      </article>
    </main>
  );
}
