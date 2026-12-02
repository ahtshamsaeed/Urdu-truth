import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#06111f] px-6 py-12 text-slate-200">
      <article className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-[#0b1728] p-6 sm:p-8">
        <Link
          href="/"
          className="text-sm font-semibold text-cyan-300 hover:text-cyan-200"
        >
          UrduTruth
        </Link>
        <h1 className="mt-6 text-3xl font-semibold text-white">
          Terms of Service
        </h1>
        <p className="mt-4 leading-7 text-slate-300">
          UrduTruth provides informational fact-checking assistance. Results are
          not a substitute for professional verification or authoritative
          reporting.
        </p>
        <p className="mt-4 leading-7 text-slate-300">
          Submit only content you are permitted to use. Do not misuse the service
          for unlawful activity, harassment, or automated abuse.
        </p>
        <Link
          href="/signup"
          className="mt-8 inline-flex h-11 items-center rounded-xl bg-cyan-400 px-5 text-sm font-semibold text-[#04111b] hover:bg-cyan-300"
        >
          Back to signup
        </Link>
      </article>
    </main>
  );
}
