export const RESEND_COOLDOWN_SECONDS = 60;
export const LINK_EXPIRY_MINUTES = 15;

export function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}
