"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import PasswordStrengthIndicator from "../../components/password-strength-indicator";
import { getPasswordStrength } from "../../lib/password-strength";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";

const inputClass =
  "h-11 w-full rounded-xl border border-slate-700/80 bg-[#07111f] px-3.5 pr-11 text-[14px] text-white outline-none transition placeholder:text-slate-400 hover:border-slate-600 focus:border-cyan-400/80 focus:ring-4 focus:ring-cyan-400/[0.08]";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] =
    useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const passwordsDoNotMatch =
    confirmPassword.length > 0 && password !== confirmPassword;
  const passwordIsStrong = getPasswordStrength(password).isStrong;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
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
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      setSuccessMessage("Your password has been updated. Redirecting to sign in...");
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setSuccessMessage(
          "Your password has been updated. Redirecting to your dashboard...",
        );
        window.setTimeout(() => router.replace("/dashboard"), 1200);
        return;
      }

      window.setTimeout(() => router.replace("/login?password_updated=1"), 1200);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We couldn't update your password. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#06111f] px-4 py-8 text-white sm:px-6 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.025)_1px,transparent_1px)] bg-size-[52px_52px]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(75vw,700px)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-700/[0.08] blur-[130px]" />

      <section
        className="relative z-10 w-full max-w-[420px]"
        aria-labelledby="reset-password-heading"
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
              id="reset-password-heading"
              className="text-[26px] font-semibold tracking-[-0.035em]"
            >
              Set a new password
            </h1>
            <p className="mt-1.5 text-[14px] text-slate-400">
              Choose a password that meets all the strength requirements.
            </p>
          </header>

          <form
            className="mx-auto w-full max-w-[340px] space-y-4"
            onSubmit={handleSubmit}
          >
            <div>
              <label
                htmlFor="new-password"
                className="mb-2 block text-[13px] font-medium text-slate-300"
              >
                New password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  name="password"
                  type={isPasswordVisible ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter a new password"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                  aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                  aria-pressed={isPasswordVisible}
                  className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded text-slate-400 transition hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <PasswordVisibilityIcon visible={isPasswordVisible} />
                </button>
                <PasswordStrengthIndicator password={password} />
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="mb-2 block text-[13px] font-medium text-slate-300"
              >
                Confirm new password
              </label>
              <div className="relative">
                <input
                  id="confirm-new-password"
                  name="confirmPassword"
                  type={isConfirmPasswordVisible ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  aria-invalid={passwordsDoNotMatch}
                  aria-describedby={
                    passwordsDoNotMatch ? "reset-password-mismatch" : undefined
                  }
                  placeholder="Enter the password again"
                  className={`${inputClass} ${
                    passwordsDoNotMatch
                      ? "border-rose-400/70 focus:border-rose-400 focus:ring-rose-400/[0.08]"
                      : ""
                  }`}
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
                  <PasswordVisibilityIcon visible={isConfirmPasswordVisible} />
                </button>
              </div>
              {passwordsDoNotMatch && (
                <p
                  id="reset-password-mismatch"
                  role="alert"
                  className="mt-1.5 text-[13px] leading-5 text-rose-300"
                >
                  Passwords do not match.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || Boolean(successMessage)}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-cyan-400 px-4 text-[14px] font-semibold text-[#04111b] transition hover:bg-cyan-300 disabled:cursor-wait disabled:opacity-70"
            >
              {isSubmitting ? "Updating password..." : "Update password"}
            </button>
          </form>

          {errorMessage && (
            <p
              role="alert"
              className="mx-auto mt-4 max-w-[340px] rounded-lg border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-[12px] leading-5 text-rose-200"
            >
              {errorMessage}
            </p>
          )}

          {successMessage && (
            <p
              role="status"
              className="mx-auto mt-4 max-w-[340px] rounded-lg border border-emerald-400/20 bg-emerald-400/[0.08] px-3 py-2 text-[12px] leading-5 text-emerald-200"
            >
              {successMessage}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

function PasswordVisibilityIcon({ visible }: { visible: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path
        d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="12"
        r="2.5"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      {!visible && (
        <path
          d="m4 4 16 16"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
