"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRealtimeServiceRequests } from "@/lib/hooks/useRealtimeServiceRequests";
import { handleServiceRequestAction } from "@/app/staff/actions";
import type { ServiceRequestType, ServiceRequestView } from "@/types/app";

const TYPE_LABEL: Record<ServiceRequestType, string> = {
  waiter: "Serveur",
  bill: "Addition",
  water: "Eau",
  other: "Autre",
};

const PAYMENT_LABEL: Record<"cash" | "card", string> = {
  cash: "espèces",
  card: "carte",
};

const TYPE_ICON: Record<ServiceRequestType, string> = {
  waiter: "🔔",
  bill: "🧾",
  water: "💧",
  other: "💬",
};

function waitingLabel(createdAt: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));
  return minutes < 1 ? "à l'instant" : `${minutes} min`;
}

/** Two short tones; browsers only allow audio after a user gesture. */
function playChime(context: AudioContext): void {
  for (const [offset, frequency] of [
    [0, 880],
    [0.18, 1180],
  ] as const) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + offset;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.32);
  }
}

interface ServiceRequestsPanelProps {
  initialRequests: ServiceRequestView[];
}

export function ServiceRequestsPanel({ initialRequests }: ServiceRequestsPanelProps) {
  const { requests, connectionState, refresh } = useRealtimeServiceRequests(initialRequests);
  const [now, setNow] = useState(() => Date.now());
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isPending, startTransition] = useTransition();
  const audioRef = useRef<AudioContext | null>(null);
  const knownIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const ids = new Set(requests.map((request) => request.id));
    const known = knownIdsRef.current;
    knownIdsRef.current = ids;

    // No chime on first load, only when a genuinely new request arrives.
    if (!known || !soundEnabled) return;
    if (!requests.some((request) => !known.has(request.id))) return;

    const context = audioRef.current;
    if (!context) return;
    if (context.state === "suspended") void context.resume();
    playChime(context);
  }, [requests, soundEnabled]);

  function enableSound(): void {
    const AudioContextClass =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextClass) return;

    if (!audioRef.current) {
      audioRef.current = new AudioContextClass();
    }
    void audioRef.current.resume();
    setSoundEnabled(true);
  }

  function markHandled(request: ServiceRequestView): void {
    setError(null);
    setPendingId(request.id);

    startTransition(async () => {
      const result = await handleServiceRequestAction({ requestId: request.id });
      setPendingId(null);

      if (!result.ok) {
        setError(result.message);
        return;
      }

      await refresh();
    });
  }

  return (
    <section aria-labelledby="service-requests-heading">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 id="service-requests-heading" className="text-xl font-bold">
            Demandes des tables
          </h2>
          {requests.length > 0 && (
            <span
              aria-live="polite"
              className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white"
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              {requests.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${
              connectionState === "connected"
                ? "bg-emerald-100 text-emerald-800"
                : connectionState === "reconnecting"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-stone-200 text-stone-600"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {connectionState === "connected"
              ? "Temps réel"
              : connectionState === "reconnecting"
                ? "Reconnexion…"
                : "Connexion…"}
          </span>
          <button
            type="button"
            onClick={enableSound}
            aria-pressed={soundEnabled}
            className={`inline-flex min-h-11 items-center rounded-lg border px-3 font-semibold ${
              soundEnabled
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-stone-300 hover:bg-stone-100"
            }`}
          >
            {soundEnabled ? "🔊 Son activé" : "🔈 Activer le son"}
          </button>
        </div>
      </header>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}

      {requests.length === 0 ? (
        <p className="mt-3 text-sm text-stone-500">
          Aucune demande en attente. Les appels des tables arrivent ici automatiquement.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
          {requests.map((request) => (
            <li key={request.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span aria-hidden="true" className="text-xl">
                {TYPE_ICON[request.type]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Table {request.tableNumber}</span>
                <span className="block text-xs text-stone-500">
                  {TYPE_LABEL[request.type]}
                  {request.paymentMethod ? ` (${PAYMENT_LABEL[request.paymentMethod]})` : ""} ·{" "}
                  {waitingLabel(request.createdAt, now)}
                </span>
              </span>
              <button
                type="button"
                onClick={() => markHandled(request)}
                disabled={isPending || pendingId === request.id}
                className="min-h-11 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white disabled:opacity-50 hover:bg-brand-600"
              >
                {pendingId === request.id ? "Traitement…" : "Traitée"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
