"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Channel = ReturnType<ReturnType<typeof createClient>["channel"]>;

/**
 * Phase D — single alert center for the staff spaces: sound (explicitly
 * enabled once, browser policy), vibration, and a blinking tab title while the
 * page is in the background. Listens to new orders and new table calls.
 */
export function StaffAlerts() {
  const [soundOn, setSoundOn] = useState(false);
  const [lastAlert, setLastAlert] = useState<string | null>(null);
  // Read through a ref: toggling the sound must not tear down the subscription,
  // or an order arriving at that moment would ring for nobody.
  const soundOnRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  const originalTitle = useRef<string>("");
  const blinkRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    originalTitle.current = document.title;
    return () => {
      if (blinkRef.current) clearInterval(blinkRef.current);
    };
  }, []);

  const stopBlink = useCallback(() => {
    if (blinkRef.current) {
      clearInterval(blinkRef.current);
      blinkRef.current = null;
    }
    document.title = originalTitle.current;
  }, []);

  const startBlink = useCallback(() => {
    if (document.visibilityState === "visible") return;
    if (blinkRef.current) return;
    let on = false;
    blinkRef.current = setInterval(() => {
      on = !on;
      document.title = on
        ? `🔔 Nouvelle activité — ${originalTitle.current}`
        : originalTitle.current;
    }, 900);
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") stopBlink();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [stopBlink]);

  const alert = useCallback(
    (label: string) => {
      setLastAlert(label);

      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([180, 80, 180]);
      }

      if (soundOnRef.current && audioRef.current) {
        const context = audioRef.current;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(880, context.currentTime);
        oscillator.frequency.setValueAtTime(660, context.currentTime + 0.18);
        gain.gain.setValueAtTime(0.12, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.45);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.45);
      }

      startBlink();
    },
    [startBlink],
  );

  useEffect(() => {
    const supabase = createClient();
    let channel: Channel | null = null;

    channel = supabase
      .channel("staff-alerts")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders" },
        (payload) => {
          const person = (payload.new as { person_name?: string }).person_name;
          alert(person ? `Nouvelle commande · ${person}` : "Nouvelle commande");
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "service_requests" },
        (payload) => {
          const type = (payload.new as { type?: string }).type;
          alert(type === "bill" ? "Demande d'addition" : "Appel de table");
        },
      )
      .subscribe();

    return () => {
      if (channel) void supabase.removeChannel(channel);
    };
  }, [alert]);

  async function toggleSound(): Promise<void> {
    if (soundOn) {
      soundOnRef.current = false;
      setSoundOn(false);
      return;
    }

    const AudioContextClass =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    audioRef.current = new AudioContextClass();
    await audioRef.current.resume().catch(() => undefined);
    soundOnRef.current = true;
    setSoundOn(true);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void toggleSound()}
        aria-pressed={soundOn}
        className={`inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-semibold ${
          soundOn
            ? "border-emerald-600 bg-emerald-50 text-emerald-900"
            : "border-stone-300 text-stone-700 hover:bg-stone-100"
        }`}
      >
        {soundOn ? "🔔 Son activé" : "🔕 Activer le son"}
      </button>
      {lastAlert && (
        <span role="status" aria-live="polite" className="text-xs font-semibold text-brand-800">
          {lastAlert}
        </span>
      )}
    </div>
  );
}
