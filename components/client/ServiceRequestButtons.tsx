"use client";

import { useState } from "react";
import type { Language, ServiceRequestType } from "@/types/app";

interface Copy {
  title: string;
  hint: string;
  sent: string;
  sending: string;
  error: string;
  labels: Record<ServiceRequestType, string>;
}

const COPY: Record<Language, Copy> = {
  fr: {
    title: "Besoin de quelque chose ?",
    hint: "Un serveur est prévenu immédiatement.",
    sent: "Demande envoyée",
    sending: "Envoi…",
    error: "Envoi impossible. Réessayez ou appelez un serveur.",
    labels: {
      waiter: "Appeler le serveur",
      bill: "Demander l'addition",
      water: "Besoin d'eau",
      other: "Autre demande",
    },
  },
  ar: {
    title: "هل تحتاج شيئاً؟",
    hint: "سيتم إبلاغ النادل فوراً.",
    sent: "تم إرسال الطلب",
    sending: "جارٍ الإرسال…",
    error: "تعذر الإرسال. أعد المحاولة أو نادِ النادل.",
    labels: {
      waiter: "استدعاء النادل",
      bill: "طلب الحساب",
      water: "أحتاج ماءً",
      other: "طلب آخر",
    },
  },
  en: {
    title: "Need something?",
    hint: "A waiter is notified right away.",
    sent: "Request sent",
    sending: "Sending…",
    error: "Could not send. Try again or call a waiter.",
    labels: {
      waiter: "Call the waiter",
      bill: "Ask for the bill",
      water: "Need water",
      other: "Other request",
    },
  },
};

const BUTTONS: ServiceRequestType[] = ["waiter", "bill", "water"];
const ICONS: Record<ServiceRequestType, string> = {
  waiter: "🔔",
  bill: "🧾",
  water: "💧",
  other: "💬",
};

type ButtonState = "idle" | "sending" | "sent";

interface ServiceRequestButtonsProps {
  token: string;
  language: Language;
}

/**
 * Guest service requests. The browser sends only the table token and a known
 * type; de-duplication and the 5 / 10 min limit are enforced in Postgres.
 */
export function ServiceRequestButtons({ token, language }: ServiceRequestButtonsProps) {
  const copy = COPY[language];
  const [states, setStates] = useState<Partial<Record<ServiceRequestType, ButtonState>>>({});
  const [error, setError] = useState<string | null>(null);

  async function send(type: ServiceRequestType): Promise<void> {
    if (states[type] === "sending" || states[type] === "sent") return;

    setError(null);
    setStates((current) => ({ ...current, [type]: "sending" }));

    try {
      const response = await fetch("/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept-Language": language },
        body: JSON.stringify({ token, type }),
      });

      if (response.ok) {
        setStates((current) => ({ ...current, [type]: "sent" }));
        return;
      }

      const data = (await response.json().catch(() => null)) as
        | { error?: { messages?: Partial<Record<Language, string>> } }
        | null;

      setStates((current) => ({ ...current, [type]: "idle" }));
      setError(data?.error?.messages?.[language] ?? copy.error);
    } catch {
      setStates((current) => ({ ...current, [type]: "idle" }));
      setError(copy.error);
    }
  }

  return (
    <section
      aria-labelledby="service-request-title"
      className="mt-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <h2 id="service-request-title" className="text-sm font-bold">
        {copy.title}
      </h2>
      <p className="mt-0.5 text-xs text-stone-500">{copy.hint}</p>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {BUTTONS.map((type) => {
          const state = states[type] ?? "idle";
          return (
            <button
              key={type}
              type="button"
              onClick={() => void send(type)}
              disabled={state !== "idle"}
              aria-live="polite"
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
                state === "sent"
                  ? "bg-emerald-100 text-emerald-800"
                  : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 active:bg-stone-200 disabled:opacity-60"
              }`}
            >
              <span aria-hidden="true">{state === "sent" ? "✓" : ICONS[type]}</span>
              {state === "sent" ? copy.sent : state === "sending" ? copy.sending : copy.labels[type]}
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-800">
          {error}
        </p>
      )}
    </section>
  );
}
