import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import type { CheckVerdict } from "../../../lib/checks";

type ModelResult = {
  verdict: CheckVerdict;
  confidence: number;
};

const maxInputLength = 5000;
const maxImageSizeBytes = 10 * 1024 * 1024;
const allowedImageTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
const maxChecksPerMinute = 10;
const rateLimitWindowMs = 60_000;
const requestsByUser = new Map<string, number[]>();

function jsonError(message: string, status: number, retryAfter?: number) {
  const response = NextResponse.json({ error: message }, { status });
  if (retryAfter !== undefined) {
    response.headers.set("Retry-After", String(retryAfter));
  }
  return response;
}

function isCheckVerdict(value: unknown): value is CheckVerdict {
  return value === "real" || value === "fake" || value === "uncertain";
}

function takeRateLimitToken(userId: string) {
  const now = Date.now();
  const recentRequests = (requestsByUser.get(userId) ?? []).filter(
    (timestamp) => now - timestamp < rateLimitWindowMs,
  );

  if (recentRequests.length >= maxChecksPerMinute) {
    requestsByUser.set(userId, recentRequests);
    return {
      allowed: false,
      retryAfter: Math.max(
        1,
        Math.ceil((rateLimitWindowMs - (now - recentRequests[0])) / 1000),
      ),
    };
  }

  recentRequests.push(now);
  requestsByUser.set(userId, recentRequests);
  return { allowed: true, retryAfter: 0 };
}

async function getModelResult(
  inputText: string,
  imageDataUrl: string | null,
): Promise<{
  result: ModelResult;
  mock: boolean;
}> {
  const modelApiUrl = process.env.MODEL_API_URL;
  if (!modelApiUrl) {
    return {
      result: { verdict: "uncertain", confidence: 0 },
      mock: true,
    };
  }

  const response = await fetch(modelApiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input_text: inputText,
      ...(imageDataUrl ? { image_data_url: imageDataUrl } : {}),
    }),
    signal: AbortSignal.timeout(30_000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Model service returned HTTP ${response.status}.`);
  }

  const payload: unknown = await response.json();
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("verdict" in payload) ||
    !("confidence" in payload) ||
    !isCheckVerdict(payload.verdict) ||
    typeof payload.confidence !== "number" ||
    !Number.isFinite(payload.confidence) ||
    payload.confidence < 0 ||
    payload.confidence > 100
  ) {
    throw new Error("Model service returned an invalid check result.");
  }

  return {
    result: {
      verdict: payload.verdict,
      confidence: payload.confidence,
    },
    mock: false,
  };
}

export async function POST(request: NextRequest) {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch (error) {
    console.error("Could not initialize Supabase for a check request.", error);
    return jsonError("Fact-checking is temporarily unavailable.", 503);
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) {
    return jsonError("Your session could not be verified. Please sign in again.", 401);
  }
  if (!user) return jsonError("Sign in to run a fact-check.", 401);

  let rawInput: string | undefined;
  let image: File | null = null;
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return jsonError("Request body must be valid form data.", 400);
    }

    const formText = formData.get("input_text");
    if (typeof formText === "string") rawInput = formText;

    const formImage = formData.get("image");
    if (formImage instanceof File && formImage.size > 0) image = formImage;
  } else {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Request body must be valid JSON or form data.", 400);
    }
    const value =
      typeof body === "object" && body !== null && "input_text" in body
        ? body.input_text
        : undefined;
    if (typeof value === "string") rawInput = value;
  }

  if (rawInput !== undefined && rawInput.length > maxInputLength) {
    return jsonError(`Text must be ${maxInputLength} characters or fewer.`, 400);
  }

  const inputText = rawInput?.trim() ?? "";
  if (!inputText && !image) {
    return jsonError("Enter post text or select an image to fact-check.", 400);
  }
  if (image && !allowedImageTypes.has(image.type)) {
    return jsonError("Choose a PNG, JPG, or WEBP image.", 400);
  }
  if (image && image.size > maxImageSizeBytes) {
    return jsonError("Image must be 10 MB or smaller.", 400);
  }

  const rateLimit = takeRateLimitToken(user.id);
  if (!rateLimit.allowed) {
    return jsonError(
      "You have reached the limit of 10 checks per minute. Please try again shortly.",
      429,
      rateLimit.retryAfter,
    );
  }

  let modelResult: Awaited<ReturnType<typeof getModelResult>>;
  try {
    const imageDataUrl = image
      ? `data:${image.type};base64,${Buffer.from(await image.arrayBuffer()).toString("base64")}`
      : null;
    modelResult = await getModelResult(
      inputText || "[Image-only submission]",
      imageDataUrl,
    );
  } catch (error) {
    console.error("Fact-check model request failed.", error);
    return jsonError("The fact-check service is unavailable. Please try again.", 502);
  }

  const { data: savedCheck, error: insertError } = await supabase
    .from("checks")
    .insert({
      user_id: user.id,
      input_text: inputText || "[Image-only submission]",
      image_url: null,
      verdict: modelResult.result.verdict,
      confidence: modelResult.result.confidence,
    })
    .select("id, user_id, input_text, image_url, verdict, confidence, created_at")
    .single();

  if (insertError) {
    console.error("Could not save a fact-check result.", insertError);
    return jsonError("The result could not be saved. Please try again.", 500);
  }

  return NextResponse.json({ ...savedCheck, mock: modelResult.mock });
}

export async function DELETE(request: NextRequest) {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch (error) {
    console.error("Could not initialize Supabase to delete a check.", error);
    return jsonError("History is temporarily unavailable.", 503);
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return jsonError("Sign in to delete a check.", 401);
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return jsonError("A valid check ID is required.", 400);
  }

  const { data: deletedCheck, error: deleteError } = await supabase
    .from("checks")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (deleteError) {
    console.error("Could not delete a fact-check result.", deleteError);
    return jsonError("The check could not be deleted. Please try again.", 500);
  }
  if (!deletedCheck) return jsonError("This check was not found.", 404);

  return NextResponse.json({ id: deletedCheck.id });
}
