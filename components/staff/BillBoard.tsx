"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/orders/group";
import {
  closeSessionAction,
  fetchSplitAction,
  recordPaymentAction,
  redeemRewardAction,
} from "@/app/staff/billing-actions";
import type { BillSplitMode, BillSplitView, BillView } from "@/types/app";

export interface SessionWithBill {
  sessionId: string;
  tableNumber: number;
  openedAt: string;
  bill: BillView;
}

const METHOD_LABEL: Record<string, string> = {
  cash: "Espèces",
  card: "Carte",
  online: "En ligne",
};

function money(value: number, currency: string): string {
  return formatMoney(value, currency);
}

/** Cash/card collection, split proposals and table closing. */
export function BillBoard({ sessions }: { sessions: SessionWithBill[] }) {
  return (
    <div className="space-y-6">
      <LoyaltyRedeem />

      {sessions.length === 0 ? (
        <p className="rounded-xl bg-stone-100 p-4 text-sm text-stone-600">
          Aucune table ouverte. Une addition s&apos;ouvre automatiquement à la première commande.
        </p>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {sessions.map((session) => (
            <li key={session.sessionId}>
              <SessionCard session={session} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SessionCard({ session }: { session: SessionWithBill }) {
  const router = useRouter();
  const { bill } = session;
  const [amount, setAmount] = useState(() => bill.remaining.toFixed(2));
  const [tip, setTip] = useState("0");
  const [method, setMethod] = useState<"cash" | "card">("cash");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [mode, setMode] = useState<BillSplitMode>("person");
  const [parts, setParts] = useState(3);
  const [split, setSplit] = useState<BillSplitView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submitPayment(): void {
    setError(null);
    const parsedAmount = Number(amount.replace(",", "."));

    startTransition(async () => {
      const result = await recordPaymentAction({
        sessionId: session.sessionId,
        method,
        amount: parsedAmount,
        tip: Number(tip.replace(",", ".")) || 0,
        ...(orderId ? { orderId } : {}),
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setOrderId(null);
      setSplit(null);
      router.refresh();
    });
  }

  function loadSplit(nextMode: BillSplitMode, nextParts = parts): void {
    setMode(nextMode);
    setParts(nextParts);
    setError(null);

    startTransition(async () => {
      const result = await fetchSplitAction({
        sessionId: session.sessionId,
        mode: nextMode,
        ...(nextMode === "equal" ? { parts: nextParts } : {}),
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setSplit(result.data);
    });
  }

  function closeTable(): void {
    setError(null);
    startTransition(async () => {
      const result = await closeSessionAction({ sessionId: session.sessionId });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      router.refresh();
    });
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-100 pb-2">
        <h2 className="text-xl font-bold">Table {session.tableNumber}</h2>
        <span className="text-xs text-stone-500">
          ouverte à{" "}
          {new Date(session.openedAt).toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </header>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-stone-50 p-2">
          <dt className="text-[11px] text-stone-500">Total</dt>
          <dd className="text-sm font-bold">{money(bill.total, bill.currency)}</dd>
        </div>
        <div className="rounded-lg bg-stone-50 p-2">
          <dt className="text-[11px] text-stone-500">Payé</dt>
          <dd className="text-sm font-bold text-emerald-700">{money(bill.paid, bill.currency)}</dd>
        </div>
        <div className="rounded-lg bg-stone-50 p-2">
          <dt className="text-[11px] text-stone-500">Reste</dt>
          <dd className="text-sm font-bold text-brand-800">
            {money(bill.remaining, bill.currency)}
          </dd>
        </div>
      </dl>

      <ul className="mt-3 divide-y divide-stone-100 text-sm">
        {bill.orders.map((order) => {
          const orderRemaining = Math.max(0, order.total - order.paid);
          return (
            <li key={order.id} className="py-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">
                  {order.personName}
                  {order.code && (
                    <span className="ms-2 rounded bg-stone-100 px-1.5 text-[11px] font-semibold text-stone-600">
                      {order.code}
                    </span>
                  )}
                </span>
                <span className="text-xs">
                  {money(order.total, bill.currency)}
                  {order.paid > 0 && (
                    <span className="ms-1 text-emerald-700">
                      · payé {money(order.paid, bill.currency)}
                    </span>
                  )}
                </span>
              </div>
              <ul className="mt-0.5 text-xs text-stone-600">
                {order.items.map((item, index) => (
                  <li key={`${order.id}-${index}`}>
                    {item.quantity} × {item.name}
                    {item.shared && <span className="ms-1 font-semibold">(partagé)</span>}
                  </li>
                ))}
              </ul>
              {orderRemaining > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setOrderId(order.id);
                    setAmount(orderRemaining.toFixed(2));
                  }}
                  className="mt-1 inline-flex min-h-9 items-center rounded-lg border border-stone-300 px-2 text-[11px] font-semibold hover:bg-stone-100"
                >
                  Encaisser {order.personName} ({money(orderRemaining, bill.currency)})
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {orderId && (
        <p className="mt-2 rounded-lg bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-900">
          Paiement ciblé sur une personne.{" "}
          <button type="button" onClick={() => setOrderId(null)} className="underline">
            annuler
          </button>
        </p>
      )}

      <fieldset className="mt-3 rounded-xl border border-stone-200 p-3">
        <legend className="px-1 text-xs font-semibold">Encaisser</legend>
        <div className="flex flex-wrap gap-2">
          {(["cash", "card"] as const).map((value) => (
            <label key={value} className="flex min-h-11 items-center gap-1.5 text-xs font-semibold">
              <input
                type="radio"
                name={`method-${session.sessionId}`}
                checked={method === value}
                onChange={() => setMethod(value)}
                className="h-4 w-4"
              />
              {METHOD_LABEL[value]}
            </label>
          ))}
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <label className="block text-[11px] font-semibold text-stone-600">
            Montant
            <input
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-2 text-sm"
            />
          </label>
          <label className="block text-[11px] font-semibold text-stone-600">
            Pourboire
            <input
              inputMode="decimal"
              value={tip}
              onChange={(event) => setTip(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-2 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={() => setAmount(bill.remaining.toFixed(2))}
            className="mt-5 min-h-11 rounded-lg border border-stone-300 px-2 text-xs font-semibold hover:bg-stone-100"
          >
            Tout encaisser
          </button>
        </div>
        <button
          type="button"
          onClick={submitPayment}
          disabled={pending || bill.remaining <= 0}
          className="mt-2 min-h-11 w-full rounded-lg bg-brand-700 px-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Enregistrement…" : "Marquer payé"}
        </button>
      </fieldset>

      <details className="mt-3 rounded-xl border border-stone-200 p-3">
        <summary className="cursor-pointer text-xs font-semibold text-brand-800">
          Séparer l&apos;addition
        </summary>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              ["equal", "Parts égales"],
              ["person", "Par personne"],
              ["item", "Par plat"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => loadSplit(value)}
              aria-pressed={mode === value}
              className={`min-h-11 rounded-lg px-3 text-xs font-semibold ${
                mode === value ? "bg-brand-700 text-white" : "border border-stone-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "equal" && (
          <label className="mt-2 flex items-center gap-2 text-xs font-semibold">
            Nombre de parts
            <input
              type="number"
              min={2}
              max={50}
              value={parts}
              onChange={(event) => {
                const next = Math.min(50, Math.max(2, Number(event.target.value) || 2));
                loadSplit("equal", next);
              }}
              className="min-h-11 w-20 rounded-lg border border-stone-300 px-2 text-center"
            />
          </label>
        )}

        {split && split.shares.length > 0 && (
          <ul className="mt-2 divide-y divide-stone-100 text-sm">
            {split.shares.map((share, index) => (
              <li
                key={`${share.label}-${index}`}
                className="flex justify-between gap-2 py-1.5"
              >
                <span className="truncate">{share.label}</span>
                <span className="font-semibold">{money(share.amount, bill.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </details>

      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-800">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={closeTable}
        disabled={pending || bill.remaining > 0}
        className="mt-3 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-50"
      >
        Clôturer la table
      </button>
      {bill.remaining > 0 && (
        <p className="mt-1 text-center text-[11px] text-stone-500">
          La clôture est possible une fois la table soldée.
        </p>
      )}
    </section>
  );
}

/** One phone, one reward: nothing is stored besides the hash. */
function LoyaltyRedeem() {
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(): void {
    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await redeemRewardAction({ phone });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setMessage(`Récompense validée. Reste ${result.data.rewardsAvailable} récompense(s).`);
      setPhone("");
    });
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold">Valider une récompense fidélité</h2>
      <p className="mt-0.5 text-xs text-stone-500">
        Le numéro est haché localement : aucun numéro brut n&apos;est stocké.
      </p>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <label className="block text-[11px] font-semibold text-stone-600">
          Téléphone du client
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            maxLength={20}
            className="mt-1 min-h-11 w-56 rounded-lg border border-stone-300 px-3 text-sm"
          />
        </label>
        <button
          type="button"
          onClick={submit}
          disabled={pending || phone.trim().length < 6}
          className="min-h-11 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Validation…" : "Valider la récompense"}
        </button>
      </div>
      {message && <p role="status" className="mt-2 text-xs text-emerald-800">{message}</p>}
      {error && <p role="alert" className="mt-2 text-xs text-red-800">{error}</p>}
    </section>
  );
}
