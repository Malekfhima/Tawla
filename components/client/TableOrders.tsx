"use client";

import { useEffect, useState } from "react";
import type { Language, TableOrdersView } from "@/types/app";

interface Copy {
  title: string;
  hint: string;
  empty: string;
  total: string;
  forTable: string;
  status: Record<string, string>;
}

const COPY: Record<Language, Copy> = {
  fr: {
    title: "Mes commandes",
    hint: "Vos commandes sur cette table. Rafraîchi automatiquement.",
    empty: "Aucune commande active pour vous.",
    total: "Votre total",
    forTable: "partagé",
    status: {
      new: "Reçue",
      preparing: "En préparation",
      ready: "Prête",
    },
  },
  ar: {
    title: "طلباتي",
    hint: "طلباتك على هذه الطاولة. يُحدَّث تلقائياً.",
    empty: "لا يوجد طلب نشط لك.",
    total: "مجموعك",
    forTable: "مشترك",
    status: {
      new: "مستلم",
      preparing: "قيد التحضير",
      ready: "جاهز",
    },
  },
  en: {
    title: "My orders",
    hint: "Your orders at this table. Refreshed automatically.",
    empty: "No active order for you.",
    total: "Your total",
    forTable: "shared",
    status: {
      new: "Received",
      preparing: "Preparing",
      ready: "Ready",
    },
  },
};

const orderKey = (token: string) => `tawla:order:${token}`;
const ordersKey = (token: string) => `tawla:orders:${token}`;

/** Order ids placed by this browser for this table, newest first. */
function readOwnOrderIds(token: string): string[] {
  try {
    const ids: string[] = [];
    const single = window.localStorage.getItem(orderKey(token));
    if (single) ids.push(single);

    const raw = window.localStorage.getItem(ordersKey(token));
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const value of parsed) {
          if (typeof value === "string" && !ids.includes(value)) ids.push(value);
        }
      }
    }

    return ids.slice(0, 20);
  } catch {
    return [];
  }
}

function money(value: number, currency: string): string {
  return `${value.toFixed(2)} ${currency}`;
}

interface TableOrdersProps {
  token: string;
  language: Language;
  currency?: string;
}

/**
 * Personal view: this phone only asks for the order ids it placed itself, and
 * the server returns no other guest's order. Names are plain text: React
 * escapes them, so a first name cannot inject markup.
 */
export function TableOrders({ token, language, currency = "TND" }: TableOrdersProps) {
  const copy = COPY[language];
  const [view, setView] = useState<TableOrdersView | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function load() {
      try {
        const orderIds = readOwnOrderIds(token);
        if (orderIds.length === 0) {
          setView(null);
          setFailed(false);
          return;
        }

        const response = await fetch("/api/table/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept-Language": language },
          body: JSON.stringify({ token, orderIds }),
          cache: "no-store",
        });

        if (cancelled) return;

        if (response.ok) {
          setView((await response.json()) as TableOrdersView);
          setFailed(false);
        } else {
          setFailed(true);
        }
      } catch {
        if (!cancelled) setFailed(true);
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

  if (!view || view.orders.length === 0) {
    return failed ? (
      <p className="mt-4 rounded-xl bg-stone-100 p-3 text-xs text-stone-600">{copy.empty}</p>
    ) : null;
  }

  return (
    <section
      aria-labelledby="table-orders-title"
      className="mt-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="table-orders-title" className="text-sm font-bold">
          {copy.title}
        </h2>
        <span className="text-xs text-stone-500">{copy.hint}</span>
      </div>

      <ul className="mt-3 space-y-3">
        {view.orders.map((order) => (
          <li key={order.id} className="rounded-xl bg-stone-50 p-3">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-semibold">
                {order.personName}
                {order.code && (
                  <span className="ms-2 text-[11px] font-normal text-stone-500">{order.code}</span>
                )}
              </p>
              <span className="text-xs text-stone-600">{money(order.total, currency)}</span>
            </div>
            <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-700">
              {copy.status[order.status] ?? order.status}
            </p>
            <ul className="mt-1 space-y-0.5 text-xs text-stone-600">
              {order.items.map((item, index) => (
                <li key={`${order.id}-${index}`}>
                  {item.quantity} × {item.name}
                  {item.shared && (
                    <span className="ms-1 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-800">
                      {copy.forTable}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center justify-between border-t border-stone-200 pt-3 text-sm font-bold">
        <span>{copy.total}</span>
        <span>{money(view.total, currency)}</span>
      </div>
    </section>
  );
}
