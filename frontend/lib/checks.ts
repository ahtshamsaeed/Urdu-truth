export type CheckVerdict = "real" | "fake" | "uncertain";

export type CheckRecord = {
  id: string;
  user_id: string;
  input_text: string;
  image_url: string | null;
  verdict: CheckVerdict;
  confidence: number;
  created_at: string;
};

export function isCheckRecord(value: unknown): value is CheckRecord {
  if (typeof value !== "object" || value === null) return false;

  return (
    "id" in value &&
    typeof value.id === "string" &&
    "user_id" in value &&
    typeof value.user_id === "string" &&
    "input_text" in value &&
    typeof value.input_text === "string" &&
    "image_url" in value &&
    (typeof value.image_url === "string" || value.image_url === null) &&
    "verdict" in value &&
    (value.verdict === "real" ||
      value.verdict === "fake" ||
      value.verdict === "uncertain") &&
    "confidence" in value &&
    typeof value.confidence === "number" &&
    Number.isFinite(value.confidence) &&
    "created_at" in value &&
    typeof value.created_at === "string"
  );
}
