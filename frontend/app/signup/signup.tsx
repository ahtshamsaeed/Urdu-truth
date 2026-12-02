"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import PasswordStrengthIndicator from "../../components/password-strength-indicator";
import { getPasswordStrength } from "../../lib/password-strength";
import {
  createSupabaseBrowserClient,
  setSessionPreference,
} from "../../lib/supabase/client";
import {
  formatCountdown,
  LINK_EXPIRY_MINUTES,
  RESEND_COOLDOWN_SECONDS,
} from "../../lib/auth-email-settings";

const inputClass =
  "h-11 w-full rounded-xl border border-slate-700/80 bg-[#07111f] px-3.5 text-[14px] text-white outline-none transition placeholder:text-slate-400 hover:border-slate-600 focus:border-cyan-400/80 focus:ring-4 focus:ring-cyan-400/[0.08]";

const passwordInputClass = `${inputClass} pr-11`;
const labelClass = "mb-2 block text-[13px] font-medium text-slate-300";
const accountExistsMessage =
  "An account with this email already exists.";

function getSignupErrorMessage(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Account creation failed.";
  const normalizedMessage = message.toLowerCase();

  if (
    normalizedMessage.includes("already registered") ||
    normalizedMessage.includes("already been registered") ||
    normalizedMessage.includes("user already exists")
  ) {
    return accountExistsMessage;
  }
  if (
    normalizedMessage.includes("weak password") ||
    normalizedMessage.includes("password should") ||
    normalizedMessage.includes("password must")
  ) {
    return "Please choose a stronger password with at least 8 characters.";
  }
  if (
    normalizedMessage.includes("rate limit") ||
    normalizedMessage.includes("too many requests") ||
    normalizedMessage.includes("429")
  ) {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  if (
    error instanceof TypeError ||
    normalizedMessage.includes("failed to fetch") ||
    normalizedMessage.includes("network")
  ) {
    return "A network error prevented account creation. Check your connection and try again.";
  }

  return message;
}

export default function Signup({
  initialError,
}: {
  initialError?: string;
}) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [hasEditedConfirmPassword, setHasEditedConfirmPassword] =
    useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const passwordsDoNotMatch =
    hasEditedConfirmPassword &&
    confirmPassword.length > 0 &&
    password !== confirmPassword;
  const passwordIsStrong = getPasswordStrength(password).isStrong;

  useEffect(() => {
    if (resendCooldown <= 0) return;

    const timeoutId = window.setTimeout(() => {
      setResendCooldown((remaining) => Math.max(remaining - 1, 0));
    }, 1000);

    return () => window.clearTimeout(timeoutId);
  }, [resendCooldown]);

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setErrorMessage("");

    if (password !== confirmPassword) {
      setHasEditedConfirmPassword(true);
      return;
    }
    if (!passwordIsStrong) {
      setErrorMessage(
        "Use at least 8 characters with lowercase and uppercase letters, a number, and a symbol.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      setSessionPreference(true);
      const supabase = createSupabaseBrowserClient();
      const result = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/login`,
        },
      });

      if (result.error) throw result.error;

      if (result.data.session) {
        router.replace("/dashboard");
      } else {
        setConfirmationEmail(email.trim());
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
        setResendMessage("");
        setResendError("");
      }
    } catch (error) {
      setErrorMessage(getSignupErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendEmail() {
    const targetEmail = (confirmationEmail || email).trim();
    if (!targetEmail || resendCooldown > 0 || isResending) return;

    setResendError("");
    setResendMessage("");
    setIsResending(true);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: targetEmail,
      });
      if (error) throw error;
      setResendMessage(
        "If this email can receive a confirmation link, a new email has been sent.",
      );
    } catch (error) {
      setResendError(getSignupErrorMessage(error));
    } finally {
      setIsResending(false);
    }
  }

  function useDifferentEmail() {
    setConfirmationEmail("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setIsPasswordVisible(false);
    setIsConfirmPasswordVisible(false);
    setHasEditedConfirmPassword(false);
    setErrorMessage("");
    setResendMessage("");
    setResendError("");
    setResendCooldown(0);
  }

  async function handleGoogleSignIn() {
    setErrorMessage("");
    if (!termsAccepted) {
      setErrorMessage("Please accept the Terms of Service and Privacy Policy first.");
      return;
    }

    setIsSubmitting(true);
    try {
      setSessionPreference(true);
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (error) throw error;
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Google sign-in could not be started. Please try again.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <main className="signup-page relative flex min-h-screen items-center justify-center overflow-hidden bg-[#06111f] px-4 py-8 text-white sm:px-6 sm:py-10">
      <div aria-hidden="true" className="signup-grid pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="signup-glow pointer-events-none absolute" />

      <section
        className="signup-card relative z-10 w-full max-w-[540px]"
        aria-labelledby="signup-heading"
      >
        <div className="rounded-[22px] border border-white/[0.09] bg-[#0b1728]/95 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.34)] sm:rounded-[24px] sm:p-8">
          <Link
            href="/"
            className="signup-logo mx-auto mb-5 flex w-fit items-center gap-3 sm:mb-6"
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

          {confirmationEmail ? (
            <div
              key="confirmation"
              className="signup-confirmation text-center"
              aria-labelledby="confirmation-heading"
            >
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.08] text-cyan-300">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-7 w-7"
                  aria-hidden="true"
                >
                  <path
                    d="M3.5 6.75A1.75 1.75 0 0 1 5.25 5h13.5a1.75 1.75 0 0 1 1.75 1.75v10.5A1.75 1.75 0 0 1 18.75 19H5.25a1.75 1.75 0 0 1-1.75-1.75V6.75Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="m4.5 6.5 7.5 6 7.5-6"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h1
                id="confirmation-heading"
                className="text-[26px] font-semibold tracking-[-0.035em]"
              >
                Check your email
              </h1>
              <p className="mx-auto mt-2 max-w-[360px] text-[14px] leading-6 text-slate-300">
                We sent a confirmation link to{" "}
                <span className="break-all font-medium text-white">
                  {confirmationEmail}
                </span>
                . Click it to activate your account.
              </p>
              <p className="mt-2 text-[13px] text-slate-400">
                Didn&apos;t get it? Check your spam folder.
              </p>
              <p className="mt-1 text-[12px] text-slate-400">
                The link expires in {LINK_EXPIRY_MINUTES} minutes.
              </p>

              <div className="mx-auto mt-6 w-full max-w-[360px] space-y-3">
                <button
                  type="button"
                  onClick={handleResendEmail}
                  disabled={resendCooldown > 0 || isResending}
                  className="flex h-11 w-full items-center justify-center rounded-xl bg-cyan-400 px-4 text-[14px] font-semibold text-[#04111b] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isResending
                    ? "Sending email..."
                    : resendCooldown > 0
                      ? `Resend in ${formatCountdown(resendCooldown)}`
                      : "Resend email"}
                </button>
                {resendMessage && (
                  <p
                    role="status"
                    className="rounded-lg border border-emerald-400/20 bg-emerald-400/[0.08] px-3 py-2 text-[13px] leading-5 text-emerald-200"
                  >
                    {resendMessage}
                  </p>
                )}
                {resendError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-[13px] leading-5 text-rose-200"
                  >
                    {resendError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={useDifferentEmail}
                  className="h-11 w-full rounded-xl border border-slate-700/80 bg-white/[0.02] px-4 text-[14px] font-medium text-slate-300 transition hover:border-slate-600 hover:bg-white/[0.05] hover:text-white"
                >
                  Use a different email
                </button>
              </div>
              <p className="mt-6 text-[14px] text-slate-400">
                <Link
                  href="/login"
                  className="font-semibold text-cyan-300 transition hover:text-cyan-200"
                >
                  Back to login
                </Link>
              </p>
            </div>
          ) : initialError === "link_expired" ? (
            <div
              key="expired-link"
              className="signup-confirmation text-center"
              aria-labelledby="expired-link-heading"
            >
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/[0.08] text-amber-200">
                <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h1
                id="expired-link-heading"
                className="text-[26px] font-semibold tracking-[-0.035em]"
              >
                This link has expired
              </h1>
              <p className="mx-auto mt-2 max-w-[360px] text-[14px] leading-6 text-slate-300">
                Request a new confirmation email to activate your account.
              </p>
              <form
                className="mx-auto mt-6 w-full max-w-[360px] space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleResendEmail();
                }}
              >
                <label htmlFor="expired-signup-email" className={labelClass}>
                  Email address
                </label>
                <input
                  id="expired-signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  className={inputClass}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <button
                  type="submit"
                  disabled={resendCooldown > 0 || isResending || !email.trim()}
                  className="flex h-11 w-full items-center justify-center rounded-xl bg-cyan-400 px-4 text-[14px] font-semibold text-[#04111b] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isResending
                    ? "Sending email..."
                    : resendCooldown > 0
                      ? `Resend in ${formatCountdown(resendCooldown)}`
                      : "Request new email"}
                </button>
                {resendMessage && (
                  <p
                    role="status"
                    className="rounded-lg border border-emerald-400/20 bg-emerald-400/[0.08] px-3 py-2 text-[13px] leading-5 text-emerald-200"
                  >
                    {resendMessage}
                  </p>
                )}
                {resendError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-[13px] leading-5 text-rose-200"
                  >
                    {resendError}
                  </p>
                )}
              </form>
              <p className="mt-6 text-[14px] text-slate-400">
                <Link href="/login" className="font-semibold text-cyan-300 transition hover:text-cyan-200">
                  Back to login
                </Link>
              </p>
            </div>
          ) : (
            <div key="signup-form" className="signup-form-content">
          <header className="mb-5 text-center sm:mb-6">
            <h1
              id="signup-heading"
              className="text-[26px] font-semibold tracking-[-0.035em]"
            >
              Create your account
            </h1>
            <p className="mt-1.5 text-[14px] text-slate-400">
              Sign up to start checking what matters.
            </p>
          </header>

          <form
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            onSubmit={handleSignup}
          >
            <div className="mx-auto w-full max-w-[360px] sm:col-span-2">
              <label htmlFor="full-name" className={labelClass}>
                Full name
              </label>
              <input
                id="full-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                placeholder="Your full name"
                className={inputClass}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
              />
            </div>

            <div className="mx-auto w-full max-w-[360px] sm:col-span-2">
              <label htmlFor="signup-email" className={labelClass}>
                Email address
              </label>
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                className={inputClass}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setErrorMessage("");
                }}
              />
            </div>

            <div className="mx-auto w-full max-w-[360px] sm:col-span-2">
              <label htmlFor="signup-password" className={labelClass}>
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  name="password"
                  type={isPasswordVisible ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  placeholder="Create a password"
                  className={passwordInputClass}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setErrorMessage("");
                  }}
                />
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                  aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                  aria-pressed={isPasswordVisible}
                  className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded text-slate-400 transition hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.6" />
                    {!isPasswordVisible && <path d="m4 4 16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
                  </svg>
                </button>
                <PasswordStrengthIndicator password={password} />
              </div>
            </div>

            <div className="mx-auto w-full max-w-[360px] sm:col-span-2">
              <label htmlFor="confirm-password" className={labelClass}>
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type={isConfirmPasswordVisible ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="Enter your password again"
                  aria-invalid={passwordsDoNotMatch}
                  aria-describedby={
                    passwordsDoNotMatch ? "password-mismatch" : undefined
                  }
                  className={`${passwordInputClass} ${
                    passwordsDoNotMatch
                      ? "border-rose-400/70 focus:border-rose-400 focus:ring-rose-400/[0.08]"
                      : ""
                  }`}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setHasEditedConfirmPassword(true);
                    setErrorMessage("");
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    setIsConfirmPasswordVisible((visible) => !visible)
                  }
                  aria-label={
                    isConfirmPasswordVisible
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  aria-pressed={isConfirmPasswordVisible}
                  className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded text-slate-400 transition hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.6" />
                    {!isConfirmPasswordVisible && <path d="m4 4 16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
                  </svg>
                </button>
              </div>
              {passwordsDoNotMatch && (
                <p
                  id="password-mismatch"
                  role="alert"
                  className="mt-1.5 text-[13px] leading-5 text-rose-300"
                >
                  Passwords do not match.
                </p>
              )}
            </div>

            <label
              htmlFor="terms"
              className="mx-auto flex w-full max-w-[360px] cursor-pointer items-start gap-2.5 pt-0.5 text-[13px] leading-5 text-slate-300 sm:col-span-2"
            >
              <input
                id="terms"
                name="terms"
                type="checkbox"
                required
                checked={termsAccepted}
                onChange={(event) => setTermsAccepted(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-600 bg-[#07111f] accent-cyan-400 focus:ring-cyan-400"
              />
              <span>
                I agree to the{" "}
                <a
                  href="/terms"
                  className="text-slate-300 underline decoration-slate-700 underline-offset-2 transition hover:text-white"
                >
                  Terms of Service
                </a>{" "}
                and{" "}
                <a
                  href="/privacy"
                  className="text-slate-300 underline decoration-slate-700 underline-offset-2 transition hover:text-white"
                >
                  Privacy Policy
                </a>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="signup-submit group relative mx-auto mt-1 flex h-11 w-full max-w-[360px] items-center justify-center gap-2 overflow-hidden rounded-xl bg-cyan-400 px-4 text-[14px] font-semibold text-[#04111b] shadow-[0_8px_28px_rgba(34,211,238,0.16)] transition duration-200 hover:-translate-y-0.5 hover:bg-cyan-300 hover:shadow-[0_12px_32px_rgba(34,211,238,0.24)] active:translate-y-0 disabled:cursor-wait disabled:opacity-70 sm:col-span-2"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              >
                <path
                  d="M3.5 10h13m0 0-5-5m5 5-5 5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </form>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-[12px] leading-5 text-rose-200"
            >
              <p>{errorMessage}</p>
              {errorMessage === accountExistsMessage && (
                <p className="mt-1.5">
                  <Link
                    href="/login"
                    className="font-semibold underline underline-offset-2"
                  >
                    Sign in
                  </Link>
                  {" or "}
                  <Link
                    href="/forgot-password"
                    className="font-semibold underline underline-offset-2"
                  >
                    reset your password
                  </Link>
                  .
                </p>
              )}
            </div>
          )}

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-800" />
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-600">
              Or sign up with
            </span>
            <span className="h-px flex-1 bg-slate-800" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="mx-auto flex h-11 w-full max-w-[360px] items-center justify-center gap-3 rounded-xl border border-slate-700/80 bg-white/[0.02] text-[14px] font-medium text-slate-300 transition hover:border-slate-600 hover:bg-white/[0.05] hover:text-white disabled:cursor-wait disabled:opacity-70"
          >
            <svg
              viewBox="0 0 48 48"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
              <path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8V33c3.4 6.6 10.2 11 18.2 11Z" />
              <path fill="#4CAF50" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.4H5.8a20 20 0 0 0 0 18l6.8-5.4Z" />
              <path fill="#1976D2" d="M24 12c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 5.8 29.5 4 24 4 16 4 9.2 8.4 5.8 15l6.8 5.4C14.2 15.6 18.7 12 24 12Z" />
            </svg>
            Continue with Google
          </button>

          <p className="mt-6 text-center text-[14px] text-slate-400">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-cyan-300 transition hover:text-cyan-200"
            >
              Sign in
            </Link>
          </p>
            </div>
          )}
        </div>
      </section>

      <style jsx>{`
        .signup-page {
          font-family: var(--font-geist-sans), Arial, Helvetica, sans-serif;
          isolation: isolate;
        }

        .signup-grid {
          background-image:
            linear-gradient(rgba(148, 163, 184, 0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(148, 163, 184, 0.025) 1px, transparent 1px);
          background-size: 52px 52px;
          mask-image: radial-gradient(ellipse at 50% 45%, black 8%, transparent 78%);
        }

        .signup-glow {
          top: 48%;
          left: 50%;
          width: min(75vw, 700px);
          aspect-ratio: 1;
          border-radius: 9999px;
          background: rgba(8, 145, 178, 0.075);
          filter: blur(130px);
          transform: translate(-50%, -50%);
        }

        .signup-card {
          animation: signup-enter 650ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
        }

        .signup-logo {
          animation: signup-enter 700ms 80ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
        }

        .signup-confirmation,
        .signup-form-content {
          animation: signup-confirmation-enter 350ms ease both;
        }

        .signup-submit::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            110deg,
            transparent 20%,
            rgba(255, 255, 255, 0.24) 48%,
            transparent 74%
          );
          transform: translateX(-120%);
          transition: transform 600ms ease;
        }

        .signup-submit:hover::before {
          transform: translateX(120%);
        }

        @keyframes signup-enter {
          from {
            opacity: 0;
            transform: translateY(16px);
            filter: blur(3px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
        }

        @keyframes signup-confirmation-enter {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .signup-card,
          .signup-logo,
          .signup-confirmation,
          .signup-form-content {
            animation: none;
          }

          .signup-submit::before {
            display: none;
          }
        }

        @media (max-width: 380px) {
          .signup-card > div {
            padding: 18px;
          }
        }

        @media (min-width: 640px) {
          .signup-card form {
            row-gap: 16px;
          }
        }
      `}</style>
    </main>
  );
}
