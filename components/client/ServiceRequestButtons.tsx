"use client";

import { useEffect, useRef, useState } from "react";
import type { Language, PaymentMethod, ServiceRequestType } from "@/types/app";

interface Copy {
  title: string;
  hint: string;
  sent: string;
  sending: string;
  error: string;
  cancel: string;
  cancelled: string;
  paymentTitle: string;
  payCash: string;
  payCard: string;
  labels: Record<ServiceRequestType, string>;
}

const COPY: Record<Language, Copy> = {
  fr: {
    title: "Besoin de quelque chose ?",
    hint: "Un serveur est prévenu immédiatement.",
    sent: "Demande envoyée",
    sending: "Envoi…",
    error: "Envoi impossible. Réessayez ou appelez un serveur.",
    cancel: "Annuler la demande",
    cancelled: "Demande annulée.",
    paymentTitle: "Comment souhaitez-vous payer ?",
    payCash: "Espèces",
    payCard: "Carte",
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
    cancel: "إلغاء الطلب",
    cancelled: "تم إلغاء الطلب.",
    paymentTitle: "كيف تريد الدفع؟",
    payCash: "نقداً",
    payCard: "بالبطاقة",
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
    cancel: "Cancel the request",
    cancelled: "Request cancelled.",
    paymentTitle: "How would you like to pay?",
    payCash: "Cash",
    payCard: "Card",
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

/**
 * A sent request unlocks after this delay so the guest can call again. If the
 * first call is still open, Postgres returns it instead of adding a duplicate.
 */
const RESEND_AFTER_MS = 120_000;

type ButtonState = "idle" | "sending" | "sent";

interface ServiceRequestButtonsProps {
  token: string;
  language: Language;
}

/**
 * Guest service requests. The browser sends only the table token, a known type
 * and (for the bill) the payment preference. De-duplication, the 5 / 10 min
 * limit and table ownership are enforced in Postgres.
 */
export function ServiceRequestButtons({ token, language }: ServiceRequestButtonsProps) {
  const copy = COPY[language];
  const [states, setStates] = useState<Partial<Record<ServiceRequestType, ButtonState>>>({});
  const [requestIds, setRequestIds] = useState<Partial<Record<ServiceRequestType, string>>>({});
  const [choosingPayment, setChoosingPayment] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const timersRef = useRef<Partial<Record<ServiceRequestType, ReturnType<typeof setTimeout>>>>({});

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of Object.values(timers)) clearTimeout(timer);
    };
  }, []);

  function unlockLater(type: ServiceRequestType): void {
    clearTimeout(timersRef.current[type]);
    timersRef.current[type] = setTimeout(() => {
      setStates((current) => (current[type] === "sent" ? { ...current, [type]: "idle" } : current));
    }, RESEND_AFTER_MS);
  }

  async function send(type: ServiceRequestType, paymentMethod?: PaymentMethod): Promise<void> {
    if (states[type] === "sending" || states[type] === "sent") return;

    setError(null);
    setNotice(null);
    setChoosingPayment(false);
    setStates((current) => ({ ...current, [type]: "sending" }));

    try {
      const response = await fetch("/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept-Language": language },
        body: JSON.stringify({
          token,
          type,
          ...(paymentMethod ? { paymentMethod } : {}),
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | { id?: string; error?: { messages?: Partial<Record<Language, string>> } }
        | null;

      if (response.ok && data?.id) {
        setStates((current) => ({ ...current, [type]: "sent" }));
        setRequestIds((current) => ({ ...current, [type]: data.id as string }));
        unlockLater(type);
        return;
      }

      setStates((current) => ({ ...current, [type]: "idle" }));
      setError(data?.error?.messages?.[language] ?? copy.error);
    } catch {
      setStates((current) => ({ ...current, [type]: "idle" }));
      setError(copy.error);
    }
  }

  async function cancel(type: ServiceRequestType): Promise<void> {
    const requestId = requestIds[type];
    if (!requestId) return;

    setError(null);
    setStates((current) => ({ ...current, [type]: "sending" }));

    try {
      const response = await fetch("/api/service-requests", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", "Accept-Language": language },
        body: JSON.stringify({ token, requestId }),
      });

      if (!response.ok) {
        setStates((current) => ({ ...current, [type]: "sent" }));
        setError(copy.error);
        return;
      }

      setStates((current) => ({ ...current, [type]: "idle" }));
      setRequestIds((current) => ({ ...current, [type]: undefined }));
      setNotice(copy.cancelled);
    } catch {
      setStates((current) => ({ ...current, [type]: "sent" }));
      setError(copy.error);
    }
  }

  return (
    <section
      aria-labelledby="service-request-title"
      className="tawla-card relative -mt-9 p-3"
    >
      <h2 id="service-request-title" className="sr-only">
        {copy.title}
      </h2>

      <div className="grid grid-cols-3 gap-2">
        {BUTTONS.map((type) => {
          const state = states[type] ?? "idle";
          return (
            <button
              key={type}
              type="button"
              onClick={() => {
                if (type === "bill") {
                  setChoosingPayment(true);
                  setNotice(null);
                  return;
                }
                void send(type);
              }}
              disabled={state !== "idle"}
              aria-live="polite"
              className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-xs font-semibold leading-tight transition-colors ${
                state === "sent"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-cream-50 text-ink hover:bg-cream-100 active:bg-cream-200 disabled:opacity-60"
              }`}
            >
              <span aria-hidden="true" className="text-2xl leading-none">{state === "sent" ? "✓" : ICONS[type]}</span>
              {state === "sent" ? copy.sent : state === "sending" ? copy.sending : copy.labels[type]}
            </button>
          );
        })}
      </div>

      {choosingPayment && (
        <div className="mt-3 rounded-xl border border-stone-300 p-3">
          <p className="text-xs font-semibold">{copy.paymentTitle}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void send("bill", "cash")}
              className="min-h-11 rounded-lg bg-brand-700 px-3 text-sm font-semibold text-white hover:bg-brand-600"
            >
              💵 {copy.payCash}
            </button>
            <button
              type="button"
              onClick={() => void send("bill", "card")}
              className="min-h-11 rounded-lg bg-brand-700 px-3 text-sm font-semibold text-white hover:bg-brand-600"
            >
              💳 {copy.payCard}
            </button>
          </div>
        </div>
      )}

      {(states.waiter === "sent" ||
        states.water === "sent" ||
        states.bill === "sent") && (
        <div className="mt-3 flex flex-wrap gap-2">
          {BUTTONS.filter((type) => states[type] === "sent").map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => void cancel(type)}
              className="min-h-11 rounded-lg border border-stone-300 px-3 text-xs font-semibold text-stone-600 hover:bg-stone-100"
            >
              {copy.cancel} · {copy.labels[type]}
            </button>
          ))}
        </div>
      )}

      {notice && (
        <p role="status" className="mt-3 rounded-lg bg-stone-100 p-2 text-xs text-stone-700">
          {notice}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-800">
          {error}
        </p>
      )}
    </section>
  );
}
