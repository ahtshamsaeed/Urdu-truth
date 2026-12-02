"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  formatCountdown,
  LINK_EXPIRY_MINUTES,
  RESEND_COOLDOWN_SECONDS,
} from "../../lib/auth-email-settings";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";

const inputClass =
  "h-11 w-full rounded-xl border border-slate-700/80 bg-[#07111f] px-3.5 text-[14px] text-white outline-none transition placeholder:text-slate-400 hover:border-slate-600 focus:border-cyan-400/80 focus:ring-4 focus:ring-cyan-400/[0.08]";

const successMessage = "If an account exists, a reset link has been sent";
const expiredLinkErrors = new Set(["invalid_link", "reset_failed", "link_expired"]);

export default function ForgotPasswordForm({
  initialError,
}: {
  initialError?: string;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [email, setEmail] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");
  const hasExpiredLink = initialError !== undefined && expiredLinkErrors.has(initialError);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timeoutId = window.setTimeout(() => {
      setResendCooldown((remaining) => Math.max(remaining - 1, 0));
    }, 1000);
    return () => window.clearTimeout(timeoutId);
  }, [resendCooldown]);

  async function sendResetLink(targetEmail: string) {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });

    if (error) throw error;
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
    setResendError("");
    setResendMessage("");
    setHasSubmitted(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    const targetEmail = email.trim();

    try {
      await sendResetLink(targetEmail);
    } catch {
      setErrorMessage(
        "We couldn't send a reset link right now. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend() {
    if (resendCooldown > 0 || isResending) return;

    setResendError("");
    setResendMessage("");
    setIsResending(true);
    try {
      await sendResetLink(email.trim());
      setResendMessage(successMessage);
    } catch {
      setResendError(
        "We couldn't send a new reset link right now. Please try again.",
      );
    } finally {
      setIsResending(false);
    }
  }

  const formattedTime = formatCountdown(resendCooldown);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#06111f] px-4 py-8 text-white sm:px-6 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.025)_1px,transparent_1px)] bg-size-[52px_52px]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(75vw,700px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-700/[0.08] blur-[130px]" />

      <section
        className="relative z-10 w-full max-w-[420px]"
        aria-labelledby="forgot-password-heading"
      >
        <div className="rounded-[22px] border border-white/[0.09] bg-[#0b1728]/95 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.34)] sm:rounded-[24px] sm:p-8">
          <Link
            href="/"
            className="mx-auto mb-6 flex w-fit items-center gap-3"
            aria-label="UrduTruth home"
          >
            <Image
              src="/urdu-truth-logo.png"
              alt=""
              width={52}
              height={52}
              className="h-[46px] w-[46px] object-contain"
            />
            <span className="text-[13px] font-bold tracking-[0.17em] text-slate-200">
              URDU <span className="text-cyan-300">TRUTH</span>
            </span>
          </Link>

          <header className="mb-6 text-center">
            <h1
              id="forgot-password-heading"
              className="text-[26px] font-semibold tracking-[-0.035em]"
            >
              {hasExpiredLink ? "This link has expired" : "Forgot password?"}
            </h1>
            <p className="mt-1.5 text-[14px] text-slate-400">
              {hasExpiredLink
                ? "Request a new email to reset your password."
                : "Enter your email and we'll send you a reset link."}
            </p>
          </header>

          {hasSubmitted ? (
            <div className="mx-auto max-w-[300px] space-y-3 text-center">
              <p
                role="status"
                className="rounded-lg border border-emerald-400/20 bg-emerald-400/[0.08] px-3 py-3 text-[13px] leading-5 text-emerald-200"
              >
                {successMessage}
              </p>
              <p className="text-[13px] leading-5 text-slate-300">
                The link expires in {LINK_EXPIRY_MINUTES} minutes.
              </p>
              <button
                type="button"
                onClick={handleResend}
                disabled={resendCooldown > 0 || isResending}
                className="flex h-11 w-full items-center justify-center rounded-xl bg-cyan-400 px-4 text-[14px] font-semibold text-[#04111b] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isResending
                  ? "Sending new link..."
                  : resendCooldown > 0
                    ? `Resend in ${formattedTime}`
                    : "Resend email"}
              </button>
              {resendMessage && (
                <p
                  role="status"
                  className="rounded-lg border border-emerald-400/20 bg-emerald-400/[0.08] px-3 py-2 text-[12px] leading-5 text-emerald-200"
                >
                  {resendMessage}
                </p>
              )}
              {resendError && (
                <p
                  role="alert"
                  className="rounded-lg border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-[12px] leading-5 text-rose-200"
                >
                  {resendError}
                </p>
              )}
            </div>
          ) : (
            <form
              className="mx-auto w-full max-w-[340px] space-y-4"
              onSubmit={handleSubmit}
            >
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-2 block text-[13px] font-medium text-slate-300"
                >
                  Email address
                </label>
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  className={inputClass}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-11 w-full items-center justify-center rounded-xl bg-cyan-400 px-4 text-[14px] font-semibold text-[#04111b] transition hover:bg-cyan-300 disabled:cursor-wait disabled:opacity-70"
              >
                {isSubmitting
                  ? "Sending reset link..."
                  : hasExpiredLink
                    ? "Request new email"
                    : "Send reset link"}
              </button>
            </form>
          )}

          {errorMessage && (
            <p
              role="alert"
              className="mx-auto mt-4 max-w-[340px] rounded-lg border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-[12px] leading-5 text-rose-200"
            >
              {errorMessage}
            </p>
          )}

          <p className="mt-6 text-center text-[14px] text-slate-400">
            Remembered your password?{" "}
            <Link
              href="/login"
              className="font-semibold text-cyan-300 transition hover:text-cyan-200"
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
