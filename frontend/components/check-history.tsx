"use client";

import Link from "next/link";
import { useState } from "react";
import type { CheckRecord, CheckVerdict } from "../lib/checks";

const verdictStyles: Record<CheckVerdict, string> = {
  real: "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300",
  fake: "border-rose-400/20 bg-rose-400/[0.08] text-rose-300",
  uncertain: "border-amber-400/20 bg-amber-400/[0.08] text-amber-300",
};

const verdictLabels: Record<CheckVerdict, string> = {
  real: "Likely real",
  fake: "Likely fake",
  uncertain: "Uncertain",
};

export default function CheckHistory({
  initialChecks,
}: {
  initialChecks: CheckRecord[];
}) {
  const [checks, setChecks] = useState(initialChecks);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  async function deleteCheck(id: string) {
    if (deletingId) return;
    setDeletingId(id);
    setErrorMessage("");
    try {
      const response = await fetch(`/api/check?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "This check could not be deleted. Please try again.";
        throw new Error(message);
      }
      setChecks((current) => current.filter((check) => check.id !== id));
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "This check could not be deleted. Please try again.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-300/80">
            Your activity
          </p>
          <h1 className="text-[22px] font-semibold tracking-[-0.035em] text-slate-100 sm:text-[26px]">
            Check history
          </h1>
          <p className="mt-1.5 text-[13px] leading-5 text-slate-400">
            Your saved fact-check results, newest first.
          </p>
        </div>
        <span className="rounded-full border border-white/[0.08] px-3 py-1.5 text-[11px] text-slate-400">
          {checks.length} {checks.length === 1 ? "check" : "checks"}
        </span>
      </header>

      {errorMessage && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-400/20 bg-rose-400/[0.08] px-4 py-3 text-[13px] leading-5 text-rose-200"
        >
          {errorMessage}
        </p>
      )}

      {checks.length === 0 ? (
        <section className="rounded-xl border border-white/[0.075] bg-[#0b1728]/85 px-5 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-300/15 bg-cyan-300/[0.06] text-cyan-200">
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
              <path d="M12 3.5 19 6v5.2c0 4.2-2.8 7.4-7 9.3-4.2-1.9-7-5.1-7-9.3V6l7-2.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="m9 12 2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2 className="mt-4 text-[15px] font-semibold text-slate-200">
            No checks yet
          </h2>
          <p className="mt-1 text-[12px] text-slate-500">
            Fact-check a post and your result will appear here.
          </p>
          <Link
            href="/check"
            className="mt-5 inline-flex h-9 items-center rounded-lg bg-cyan-400 px-3.5 text-xs font-semibold text-[#06111f] transition hover:bg-cyan-300"
          >
            Check a post
          </Link>
        </section>
      ) : (
        <section className="divide-y divide-white/[0.055] rounded-xl border border-white/[0.075] bg-[#0b1728]/85 px-4 sm:px-5">
          {checks.map((check) => (
            <article
              key={check.id}
              className="flex flex-wrap items-start justify-between gap-4 py-4 first:pt-5 last:pb-5"
            >
              <div className="min-w-0 flex-1">
                <p
                  className="line-clamp-3 whitespace-pre-wrap text-[13px] leading-6 text-slate-200"
                  dir="auto"
                >
                  {check.input_text}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    className={`rounded-md border px-2 py-1 font-semibold ${verdictStyles[check.verdict]}`}
                  >
                    {verdictLabels[check.verdict]}
                  </span>
                  <span className="text-slate-400">
                    {Math.round(check.confidence)}% confidence
                  </span>
                  <time
                    className="text-slate-600"
                    dateTime={check.created_at}
                  >
                    {new Date(check.created_at).toLocaleString()}
                  </time>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void deleteCheck(check.id)}
                disabled={deletingId !== null}
                aria-label={`Delete check: ${check.input_text.slice(0, 60)}`}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] px-2.5 text-[11px] text-slate-400 transition hover:border-rose-400/25 hover:bg-rose-400/[0.06] hover:text-rose-300 disabled:cursor-wait disabled:opacity-50"
              >
                {deletingId === check.id ? "Deleting…" : "Delete"}
              </button>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
