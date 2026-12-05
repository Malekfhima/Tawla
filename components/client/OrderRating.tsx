"use client";

import { useState } from "react";
import type { Language } from "@/types/app";

interface RatingCopy {
  title: string;
  prompt: string;
  star: (value: number) => string;
  commentLabel: string;
  commentPlaceholder: string;
  submit: string;
  sending: string;
  thanksTitle: string;
  thanksBody: string;
  error: string;
  ratingRequired: string;
}

const COPY: Record<Language, RatingCopy> = {
  fr: {
    title: "Votre avis",
    prompt: "Comment s'est passé votre service ?",
    star: (value) => `${value} étoile${value > 1 ? "s" : ""}`,
    commentLabel: "Un commentaire ? (optionnel)",
    commentPlaceholder: "Service rapide, plats délicieux…",
    submit: "Envoyer mon avis",
    sending: "Envoi…",
    thanksTitle: "Merci pour votre avis !",
    thanksBody: "Votre retour nous aide à améliorer le service.",
    error: "Envoi impossible. Vérifiez votre connexion puis réessayez.",
    ratingRequired: "Choisissez une note entre 1 et 5 étoiles.",
  },
  ar: {
    title: "تقييمك",
    prompt: "كيف كانت خدمتك؟",
    star: (value) => (value === 1 ? "نجمة واحدة" : `${value} نجوم`),
    commentLabel: "ملاحظة؟ (اختياري)",
    commentPlaceholder: "خدمة سريعة، أطباق لذيذة…",
    submit: "إرسال التقييم",
    sending: "جارٍ الإرسال…",
    thanksTitle: "شكراً على تقييمك!",
    thanksBody: "يساعدنا رأيك على تحسين الخدمة.",
    error: "تعذر الإرسال. تحقق من اتصالك ثم أعد المحاولة.",
    ratingRequired: "اختر تقييماً من 1 إلى 5 نجوم.",
  },
  en: {
    title: "Your feedback",
    prompt: "How was your service?",
    star: (value) => `${value} star${value > 1 ? "s" : ""}`,
    commentLabel: "A comment? (optional)",
    commentPlaceholder: "Fast service, delicious food…",
    submit: "Send my feedback",
    sending: "Sending…",
    thanksTitle: "Thank you for your feedback!",
    thanksBody: "Your feedback helps us improve the service.",
    error: "Could not send. Check your connection and try again.",
    ratingRequired: "Choose a rating between 1 and 5 stars.",
  },
};

interface OrderRatingProps {
  orderId: string;
  language: Language;
}

type RatingResponse =
  | { ok: true }
  | { error: { code: string; messages?: Record<string, string> } };

export function OrderRating({ orderId, language }: OrderRatingProps) {
  const copy = COPY[language];
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div
        role="status"
        className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4"
      >
        <p className="font-bold text-emerald-800">{copy.thanksTitle}</p>
        <p className="mt-1 text-sm text-emerald-700">{copy.thanksBody}</p>
      </div>
    );
  }

  async function submitRating(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    if (rating < 1 || rating > 5) {
      setError(copy.ratingRequired);
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`/api/orders/${orderId}/rating`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          comment: comment.trim() === "" ? undefined : comment.trim(),
        }),
      });

      const data = (await response.json()) as RatingResponse;

      if (response.ok || ("error" in data && data.error.code === "ALREADY_RATED")) {
        setDone(true);
        return;
      }

      setError(
        "error" in data
          ? data.error.messages?.[language] ?? copy.error
          : copy.error,
      );
    } catch {
      setError(copy.error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={submitRating}
      className="mt-6 rounded-xl border border-amber-200 bg-amber-50/60 p-4"
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      <h3 className="font-bold">{copy.title}</h3>
      <p className="mt-1 text-sm text-stone-600">{copy.prompt}</p>

      <div role="group" aria-label={copy.title} className="mt-3 flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            aria-label={copy.star(value)}
            aria-pressed={rating === value}
            onClick={() => {
              setRating(value);
              setError(null);
            }}
            className={`text-3xl leading-none transition ${
              value <= rating ? "text-amber-500" : "text-stone-300 hover:text-amber-400"
            }`}
          >
            {value <= rating ? "★" : "☆"}
          </button>
        ))}
      </div>

      <label className="mt-4 block text-sm font-semibold">
        {copy.commentLabel}
        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={300}
          rows={2}
          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-normal"
        />
      </label>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-4 w-full rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? copy.sending : copy.submit}
      </button>
    </form>
  );
}
