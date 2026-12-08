"use client";

import { useState, useTransition } from "react";
import {
  deleteLoyaltyAction,
  exportLoyaltyAction,
  purgeDataAction,
  updateSettingsAction,
} from "@/app/admin/settings-actions";
import type { RestaurantSettingsRow } from "@/lib/services/settings";

function download(name: string, content: string): void {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function SettingsPanel({ settings }: { settings: RestaurantSettingsRow }) {
  const [threshold, setThreshold] = useState(String(settings.loyaltyRewardThreshold));
  const [retention, setRetention] = useState(String(settings.retentionDays));
  const [warnMinutes, setWarnMinutes] = useState(String(settings.waitWarnMinutes));
  const [lateMinutes, setLateMinutes] = useState(String(settings.waitLateMinutes));
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(): void {
    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await updateSettingsAction({
        loyaltyRewardThreshold: Number(threshold),
        retentionDays: Number(retention),
        waitWarnMinutes: Number(warnMinutes),
        waitLateMinutes: Number(lateMinutes),
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }
      setMessage("Réglages enregistrés.");
    });
  }

  function exportData(): void {
    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await exportLoyaltyAction({ phone });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      download(`fidelite-${phone.replace(/\D/g, "").slice(-4)}.json`, result.data.json);
      setMessage("Export téléchargé.");
    });
  }

  function removeData(): void {
    if (!window.confirm("Supprimer définitivement les données de fidélité de ce numéro ?")) {
      return;
    }

    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await deleteLoyaltyAction({ phone });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setMessage(
        result.data.deleted ? "Données supprimées." : "Aucun compte pour ce numéro.",
      );
    });
  }

  function purge(): void {
    if (
      !window.confirm(
        "Supprimer maintenant les commandes et comptes plus anciens que la durée de conservation ?",
      )
    ) {
      return;
    }

    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await purgeDataAction();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setMessage(`Purge terminée : ${result.data.summary}`);
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-bold">Fidélité et conservation</h2>
        <p className="mt-1 text-sm text-stone-500">
          Le seuil de récompense compte les achats comptés ; la durée de conservation pilote la
          purge automatique.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-stone-600">
            Achats avant récompense
            <input
              type="number"
              min={2}
              max={50}
              value={threshold}
              onChange={(event) => setThreshold(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-600">
            Conservation des données (jours)
            <input
              type="number"
              min={7}
              max={3650}
              value={retention}
              onChange={(event) => setRetention(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-600">
            Attente « orange » (minutes)
            <input
              type="number"
              min={1}
              max={120}
              value={warnMinutes}
              onChange={(event) => setWarnMinutes(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-600">
            Attente « rouge » (minutes)
            <input
              type="number"
              min={1}
              max={240}
              value={lateMinutes}
              onChange={(event) => setLateMinutes(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="mt-3 min-h-11 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-bold">Données d&apos;un numéro de fidélité</h2>
        <p className="mt-1 text-sm text-stone-500">
          Export (droit d&apos;accès) et suppression (droit à l&apos;effacement). Le numéro est
          haché avant la requête, il n&apos;est jamais stocké en clair.
        </p>
        <label className="mt-3 block text-xs font-semibold text-stone-600">
          Téléphone du client
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            maxLength={20}
            className="mt-1 min-h-11 w-64 rounded-lg border border-stone-300 px-3 text-sm"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportData}
            disabled={pending || phone.trim().length < 6}
            className="min-h-11 rounded-lg border border-stone-300 px-3 text-sm font-semibold hover:bg-stone-100 disabled:opacity-50"
          >
            Exporter en JSON
          </button>
          <button
            type="button"
            onClick={removeData}
            disabled={pending || phone.trim().length < 6}
            className="min-h-11 rounded-lg bg-red-700 px-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            Supprimer les données
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-bold">Purge manuelle</h2>
        <p className="mt-1 text-sm text-stone-500">
          La purge tourne chaque nuit si pg_cron est activé. Ce bouton applique la même règle
          immédiatement (commandes servies/annulées et comptes inactifs trop anciens).
        </p>
        <button
          type="button"
          onClick={purge}
          disabled={pending}
          className="mt-3 min-h-11 rounded-lg border border-stone-300 px-3 text-sm font-semibold hover:bg-stone-100 disabled:opacity-50"
        >
          Purger maintenant
        </button>
        <p className="mt-2 text-xs text-stone-500">
          <a href="/confidentialite" className="underline">
            Voir la page de confidentialité publique
          </a>
        </p>
      </section>

      {message && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
