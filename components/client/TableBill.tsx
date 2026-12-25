"use client";

import { useEffect, useState } from "react";
import type { BillSplitView, BillView, Language, OrderStatus } from "@/types/app";

interface Copy {
  title: string;
  hint: string;
  empty: string;
  total: string;
  paid: string;
  remaining: string;
  split: string;
  parts: string;
  equal: string;
  perPerson: string;
  perDish: string;
  methods: Record<string, string>;
  settled: string;
  status: Record<OrderStatus, string>;
  shared: string;
}

const COPY: Record<Language, Copy> = {
  fr: {
    title: "L'addition",
    hint: "Mise à jour automatique. Payez à table ou à la caisse.",
    empty: "Aucune addition en cours.",
    total: "Total de la table",
    paid: "Déjà payé",
    remaining: "Reste à payer",
    split: "Partager",
    parts: "parts",
    equal: "À parts égales",
    perPerson: "Par personne",
    perDish: "Par plat",
    methods: { cash: "espèces", card: "carte", online: "en ligne" },
    settled: "Table soldée.",
    status: {
      new: "Reçue",
      preparing: "En préparation",
      ready: "Prête",
      served: "Servie",
      cancelled: "Annulée",
    },
    shared: "partagé",
  },
  ar: {
    title: "الحساب",
    hint: "يُحدَّث تلقائياً. ادفع على الطاولة أو عند الصندوق.",
    empty: "لا يوجد حساب جارٍ.",
    total: "مجموع الطاولة",
    paid: "المدفوع",
    remaining: "المتبقي",
    split: "تقسيم",
    parts: "حصص",
    equal: "حصص متساوية",
    perPerson: "حسب الشخص",
    perDish: "حسب الطبق",
    methods: { cash: "نقداً", card: "بالبطاقة", online: "عبر الإنترنت" },
    settled: "تمت تسوية الطاولة.",
    status: {
      new: "مستلم",
      preparing: "قيد التحضير",
      ready: "جاهز",
      served: "تم التقديم",
      cancelled: "ملغى",
    },
    shared: "مشترك",
  },
  en: {
    title: "The bill",
    hint: "Updates automatically. Pay at the table or at the counter.",
    empty: "No open bill.",
    total: "Table total",
    paid: "Already paid",
    remaining: "Remaining",
    split: "Split",
    parts: "shares",
    equal: "Equally",
    perPerson: "Per person",
    perDish: "Per dish",
    methods: { cash: "cash", card: "card", online: "online" },
    settled: "Table settled.",
    status: {
      new: "Received",
      preparing: "Preparing",
      ready: "Ready",
      served: "Served",
      cancelled: "Cancelled",
    },
    shared: "shared",
  },
};

function money(value: number, currency: string): string {
  return `${value.toFixed(2)} ${currency}`;
}

interface TableBillProps {
  token: string;
  language: Language;
}

/**
 * Guest bill. The endpoint takes only the table token; totals and splits are
 * computed by Postgres so the shares always add up to the table total.
 */
export function TableBill({ token, language }: TableBillProps) {
  const copy = COPY[language];
  const [bill, setBill] = useState<BillView | null>(null);
  const [split, setSplit] = useState<BillSplitView | null>(null);
  const [mode, setMode] = useState<"equal" | "person" | "item">("person");
  const [parts, setParts] = useState(3);
  const [error, setError] = useState<string | null>(null);
  const [showSplit, setShowSplit] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function load() {
      try {
        const response = await fetch("/api/table/bill", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept-Language": language },
          body: JSON.stringify({ token }),
          cache: "no-store",
        });

        if (cancelled) return;
        if (response.ok) {
          const data = (await response.json()) as { bill: BillView | null };
          setBill(data.bill);
          setError(null);
        }
      } catch {
        // Silent: the bill is secondary, the menu must stay usable.
      } finally {
        if (!cancelled) timer = setTimeout(load, 10_000);
      }
    }

    void load();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [token, language]);

  useEffect(() => {
    if (!showSplit) return;

    let cancelled = false;

    async function loadSplit() {
      try {
        const response = await fetch("/api/table/bill/split", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept-Language": language },
          body: JSON.stringify({ token, mode, ...(mode === "equal" ? { parts } : {}) }),
          cache: "no-store",
        });

        if (cancelled) return;
        const data = (await response.json()) as BillSplitView | { error?: { message?: string } };

        if (response.ok && "shares" in data) {
          setSplit(data);
          setError(null);
        } else {
          setError("error" in data ? (data.error?.message ?? null) : null);
        }
      } catch {
        if (!cancelled) setError(null);
      }
    }

    void loadSplit();

    return () => {
      cancelled = true;
    };
  }, [showSplit, mode, parts, token, language]);

  if (!bill || bill.orders.length === 0) return null;

  return (
    <details className="tawla-card tawla-disclosure mt-3 px-4 py-1">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3">
        <h2 className="text-sm font-bold">{copy.title}</h2>
        <span className="ms-auto text-sm font-bold text-brand-800">
          {bill.remaining > 0 ? money(bill.remaining, bill.currency) : `✓ ${money(bill.total, bill.currency)}`}
        </span>
      </summary>
      <p className="text-xs text-stone-500">{copy.hint}</p>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-stone-50 p-2">
          <dt className="text-[11px] text-stone-500">{copy.total}</dt>
          <dd className="text-sm font-bold">{money(bill.total, bill.currency)}</dd>
        </div>
        <div className="rounded-lg bg-stone-50 p-2">
          <dt className="text-[11px] text-stone-500">{copy.paid}</dt>
          <dd className="text-sm font-bold text-emerald-700">{money(bill.paid, bill.currency)}</dd>
        </div>
        <div className="rounded-lg bg-stone-50 p-2">
          <dt className="text-[11px] text-stone-500">{copy.remaining}</dt>
          <dd className="text-sm font-bold text-brand-800">{money(bill.remaining, bill.currency)}</dd>
        </div>
      </dl>

      <ul className="mt-3 divide-y divide-stone-100 text-sm">
        {bill.orders.map((order) => (
          <li key={order.id} className="py-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">
                {order.personName}
                {order.code && (
                  <span className="ms-2 text-[11px] font-normal text-stone-500">{order.code}</span>
                )}
              </span>
              <span className="text-xs text-stone-600">
                {money(order.total, bill.currency)}
                {order.paid > 0 && (
                  <span className="ms-1 text-emerald-700">({money(order.paid, bill.currency)})</span>
                )}
              </span>
            </div>
            <p className="text-[11px] uppercase tracking-wide text-brand-700">
              {copy.status[order.status]}
            </p>
            <ul className="mt-0.5 text-xs text-stone-600">
              {order.items.map((item, index) => (
                <li key={`${order.id}-${index}`}>
                  {item.quantity} × {item.name}
                  {item.shared && (
                    <span className="ms-1 rounded bg-brand-50 px-1.5 text-[10px] font-semibold text-brand-800">
                      {copy.shared}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      {bill.payments.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs text-stone-600">
          {bill.payments
            .filter((payment) => payment.status === "paid")
            .map((payment) => (
              <li key={payment.id}>
                ✓ {copy.methods[payment.method] ?? payment.method} ·{" "}
                {money(payment.amount + payment.tip, bill.currency)}
              </li>
            ))}
        </ul>
      )}

      {bill.remaining <= 0 ? (
        <p className="mt-3 rounded-lg bg-emerald-50 p-2 text-xs font-semibold text-emerald-800">
          {copy.settled}
        </p>
      ) : (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowSplit((current) => !current)}
            aria-expanded={showSplit}
            className="min-h-11 rounded-lg border border-stone-300 px-3 text-xs font-semibold text-stone-700 hover:bg-stone-100"
          >
            {copy.split}
          </button>

          {showSplit && (
            <div className="mt-2 rounded-xl border border-stone-200 p-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["equal", copy.equal],
                    ["person", copy.perPerson],
                    ["item", copy.perDish],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setMode(value)}
                    aria-pressed={mode === value}
                    className={`min-h-11 rounded-lg px-3 text-xs font-semibold ${
                      mode === value
                        ? "bg-brand-700 text-white"
                        : "border border-stone-300 text-stone-700"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {mode === "equal" && (
                <label className="mt-2 flex items-center gap-2 text-xs font-semibold">
                  {copy.parts}
                  <input
                    type="number"
                    min={2}
                    max={50}
                    value={parts}
                    onChange={(event) =>
                      setParts(Math.min(50, Math.max(2, Number(event.target.value) || 2)))
                    }
                    className="min-h-11 w-20 rounded-lg border border-stone-300 px-2 text-center"
                  />
                </label>
              )}

              {error && (
                <p role="alert" className="mt-2 text-xs text-red-700">
                  {error}
                </p>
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
            </div>
          )}
        </div>
      )}
    </details>
  );
}
