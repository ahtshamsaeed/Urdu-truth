"use client";

import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { isCheckRecord, type CheckRecord, type CheckVerdict } from "../lib/checks";

const verdictStyles: Record<
  CheckVerdict,
  { label: string; classes: string; description: string }
> = {
  real: {
    label: "Likely real",
    classes: "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-200",
    description: "The submitted claim was assessed as likely real.",
  },
  fake: {
    label: "Likely fake",
    classes: "border-rose-400/25 bg-rose-400/[0.08] text-rose-200",
    description: "The submitted claim was assessed as likely fake.",
  },
  uncertain: {
    label: "Uncertain",
    classes: "border-amber-400/25 bg-amber-400/[0.08] text-amber-200",
    description: "There is not enough information for a confident assessment.",
  },
};

export default function CheckPostForm() {
  const [text, setText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState<(CheckRecord & { mock: boolean }) | null>(
    null,
  );
  const fileInput = useRef<HTMLInputElement>(null);

  function chooseImage(file?: File) {
    if (!file) return;
    const supportedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!supportedTypes.includes(file.type)) {
      setErrorMessage("Choose a PNG, JPG, or WEBP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("Image must be 10 MB or smaller.");
      return;
    }
    setErrorMessage("");
    setSelectedFile(file);
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    chooseImage(event.dataTransfer.files[0]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    if (!text.trim() && !selectedFile) {
      setErrorMessage("Enter post text or select an image to fact-check.");
      return;
    }

    setErrorMessage("");
    setResult(null);
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.set("input_text", text);
      if (selectedFile) formData.set("image", selectedFile);

      const response = await fetch("/api/check", {
        method: "POST",
        body: formData,
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "The fact-check could not be completed. Please try again.";
        throw new Error(message);
      }

      if (
        !isCheckRecord(payload) ||
        !("mock" in payload) ||
        typeof payload.mock !== "boolean"
      ) {
        throw new Error("The fact-check service returned an invalid result.");
      }

      setResult({ ...payload, mock: payload.mock });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The fact-check could not be completed. Check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const verdictStyle = result ? verdictStyles[result.verdict] : null;

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <h1 className="text-[22px] font-semibold tracking-[-0.035em] text-slate-100 sm:text-[26px]">
          Check a Post
        </h1>
      </header>

      <form onSubmit={handleSubmit} className="grid gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-white/[0.075] bg-[#0b1728]/85">
          <div className="border-b border-white/[0.055] px-4 py-3.5">
            <h2 className="text-[13px] font-semibold text-slate-200">
              Post text
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Paste the complete text of the claim
            </p>
          </div>
          <div className="p-4">
            <label className="sr-only" htmlFor="claim-text">
              Post text
            </label>
            <textarea
              id="claim-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="یہاں اردو یا انگریزی پوسٹ کا متن درج کریں..."
              dir="auto"
              maxLength={5000}
              aria-describedby="claim-length"
              className="min-h-[210px] w-full resize-y rounded-lg border border-white/[0.08] bg-[#07111f] p-4 text-[14px] leading-7 text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/40"
            />
            <div
              id="claim-length"
              className="mt-3 flex items-center justify-between text-[10px] text-slate-500"
            >
              <span>Urdu and English supported</span>
              <span>{text.length}/5000</span>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-white/[0.075] bg-[#0b1728]/85">
          <div className="border-b border-white/[0.055] px-4 py-3.5">
            <h2 className="text-[13px] font-semibold text-slate-200">Image</h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Add a screenshot or image from the post
            </p>
          </div>
          <div className="p-4">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
              className="flex min-h-[210px] w-full flex-col items-center justify-center rounded-lg border border-dashed border-cyan-300/20 bg-[#07111f]/80 px-4 text-center transition hover:border-cyan-300/50 hover:bg-cyan-300/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
            >
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-300/[0.08] text-cyan-200">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path
                    d="M12 16V4m0 0L8 8m4-4 4 4M5 14v5h14v-5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="max-w-full break-all text-[13px] font-medium text-slate-200">
                {selectedFile ? selectedFile.name : "Drop image here or browse"}
              </span>
              <span className="mt-1.5 text-[11px] text-slate-500">
                PNG, JPG or WEBP · up to 10 MB
              </span>
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => chooseImage(event.target.files?.[0])}
            />
            {selectedFile && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  if (fileInput.current) fileInput.current.value = "";
                }}
                className="mt-2 text-[11px] text-rose-300 hover:text-rose-200"
              >
                Remove image
              </button>
            )}
            <p className="mt-3 text-[10px] leading-4 text-slate-600">
              The selected image is sent to the configured analysis service.
              It is not stored with your check.
            </p>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 lg:col-span-2">
          <p className="text-[11px] text-slate-500">
            {result?.mock
              ? "Demo result: the analysis service is not connected yet."
              : "Your check will be saved to your history."}
          </p>
          <button
            type="submit"
            disabled={isSubmitting || (!text.trim() && !selectedFile)}
            className="inline-flex min-h-11 min-w-[145px] items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-[#06111f] transition hover:bg-cyan-300 disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#06111f]/25 border-t-[#06111f]" />
                Checking…
              </>
            ) : (
              <>
                Analyze with AI <span aria-hidden="true">→</span>
              </>
            )}
          </button>
        </div>
      </form>

      {errorMessage && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-rose-400/20 bg-rose-400/[0.08] px-4 py-3 text-[13px] leading-5 text-rose-200"
        >
          {errorMessage}
        </p>
      )}

      {result && verdictStyle && (
        <section
          aria-live="polite"
          aria-labelledby="check-result-heading"
          className={`mt-5 rounded-xl border p-5 ${verdictStyle.classes}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-70">
                Fact-check result
              </p>
              <h2
                id="check-result-heading"
                className="mt-1 text-lg font-semibold"
              >
                {verdictStyle.label}
              </h2>
              <p className="mt-1 text-[12px] leading-5 opacity-80">
                {verdictStyle.description}
              </p>
            </div>
            <div className="rounded-lg border border-current/15 bg-black/10 px-3 py-2 text-right">
              <p className="text-[10px] uppercase tracking-[0.12em] opacity-65">
                Confidence
              </p>
              <p className="mt-0.5 text-xl font-semibold tabular-nums">
                {Math.round(result.confidence)}%
              </p>
            </div>
          </div>
          {result.mock && (
            <p className="mt-4 border-t border-current/10 pt-3 text-[11px] opacity-75">
              Mock result — connect MODEL_API_URL to enable real analysis.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
