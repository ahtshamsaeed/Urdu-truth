"use client";

import { getPasswordStrength, passwordRequirements } from "../lib/password-strength";

const strengthStyles = {
  Weak: {
    text: "text-rose-300",
    bar: "bg-rose-400",
    badge: "border-rose-300/15 bg-rose-300/[0.08]",
    dot: "bg-rose-300",
  },
  Medium: {
    text: "text-amber-300",
    bar: "bg-amber-400",
    badge: "border-amber-300/15 bg-amber-300/[0.08]",
    dot: "bg-amber-300",
  },
  Strong: {
    text: "text-emerald-300",
    bar: "bg-emerald-400",
    badge: "border-emerald-300/15 bg-emerald-300/[0.08]",
    dot: "bg-emerald-300",
  },
};

export default function PasswordStrengthIndicator({
  password,
}: {
  password: string;
}) {
  const { score, strength } = getPasswordStrength(password);
  const style = strengthStyles[strength];

  const missingRequirements = passwordRequirements.filter(
    ({ test }) => !test(password),
  );

  if (!password || missingRequirements.length === 0) return null;

  return (
    <div className="absolute left-1/2 top-full z-20 mt-2 w-[230px] -translate-x-1/2 rounded-xl border border-cyan-300/15 bg-[linear-gradient(145deg,rgba(15,31,49,0.98),rgba(7,17,31,0.98))] p-2.5 text-left shadow-[0_14px_36px_rgba(0,0,0,0.48),0_0_18px_rgba(34,211,238,0.07)] ring-1 ring-white/[0.04]">
      <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-l border-t border-cyan-300/15 bg-[#102033]" />
      <div className="relative flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="h-3.5 w-3.5 shrink-0 text-cyan-300"
            aria-hidden="true"
          >
            <path
              d="M10 2.5 16 5v4.4c0 3.7-2.5 6.7-6 8.1-3.5-1.4-6-4.4-6-8.1V5l6-2.5Z"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="m7.4 9.8 1.7 1.7 3.6-3.7"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="truncate text-[10px] font-semibold tracking-[0.02em] text-slate-200">
            Password security
          </span>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${style.badge} ${style.text}`}>
          <span className={`h-1 w-1 rounded-full ${style.dot}`} />
          {strength}
        </span>
      </div>
      <div className="mt-2">
        <div
          className="flex min-w-0 gap-1"
          role="meter"
          aria-label="Password strength"
          aria-valuemin={0}
          aria-valuemax={passwordRequirements.length}
          aria-valuenow={score}
          aria-valuetext={strength}
        >
          {passwordRequirements.map((requirement, index) => (
            <span
              key={requirement.label}
              className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
                index < score ? style.bar : "bg-slate-700/80"
              }`}
            />
          ))}
        </div>
      </div>
      <div className="mt-2 border-t border-white/[0.06] pt-1.5" aria-live="polite">
        <p className="mb-1 text-[9px] font-medium uppercase tracking-[0.09em] text-slate-500">
          Still needed
        </p>
        <ul className="flex flex-wrap gap-1">
          {missingRequirements.map(({ label }) => (
            <li
              key={label}
              className="rounded-md border border-white/[0.06] bg-white/[0.035] px-1.5 py-0.5 text-[9px] leading-3 text-slate-400"
            >
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
