export const passwordRequirements = [
  { label: "8+ characters", test: (value: string) => value.length >= 8 },
  { label: "Lowercase letter", test: (value: string) => /[a-z]/.test(value) },
  { label: "Uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
  { label: "Number", test: (value: string) => /\d/.test(value) },
  { label: "Symbol", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
] as const;

export function getPasswordStrength(value: string) {
  const score = passwordRequirements.filter(({ test }) => test(value)).length;
  const strength =
    score === passwordRequirements.length
      ? "Strong"
      : score >= 3
        ? "Medium"
        : "Weak";

  return {
    score,
    strength,
    isStrong: score === passwordRequirements.length,
  } as const;
}
