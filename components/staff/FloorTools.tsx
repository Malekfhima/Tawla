"use client";

import { useState, useTransition } from "react";
import {
  setMenuItemAvailableAction,
  setTableActiveAction,
} from "@/app/staff/actions";
import type { StaffAvailabilityCategory } from "@/lib/services/menu";
import type { TableNumberView } from "@/lib/services/tables";

/** One-gesture sold-out. Guests see it live through Realtime. */
export function SoldOutPanel({ categories }: { categories: StaffAvailabilityCategory[] }) {
  const [items, setItems] = useState(() =>
    categories.flatMap((category) =>
      category.items.map((item) => ({ ...item, categoryName: category.name })),
    ),
  );
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggle(itemId: string, available: boolean): void {
    setError(null);
    setPendingId(itemId);

    startTransition(async () => {
      const result = await setMenuItemAvailableAction({ itemId, available });
      setPendingId(null);

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setItems((current) =>
        current.map((item) => (item.id === itemId ? { ...item, available } : item)),
      );
    });
  }

  return (
    <details className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <summary className="cursor-pointer font-bold">Rupture d&apos;un plat</summary>
      <p className="mt-1 text-xs text-stone-500">
        Un seul geste. Les clients voient le plat indisponible sans recharger.
      </p>

      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-800">
          {error}
        </p>
      )}

      <div className="mt-3 space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-sm">
              <span className="text-xs text-stone-500">{item.categoryName} · </span>
              {item.name}
              {!item.available && (
                <span className="ms-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                  en rupture
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => toggle(item.id, !item.available)}
              disabled={isPending || pendingId === item.id}
              className={`min-h-11 shrink-0 rounded-lg border px-3 text-xs font-semibold disabled:opacity-50 ${
                item.available
                  ? "border-amber-400 bg-amber-50 text-amber-900"
                  : "border-emerald-500 bg-emerald-50 text-emerald-900"
              }`}
            >
              {pendingId === item.id ? "…" : item.available ? "Signaler en rupture" : "Remettre"}
            </button>
          </div>
        ))}
      </div>
    </details>
  );
}

/** Transverse: staff opens a table before its QR code can place orders. */
export function TableActivePanel({ tables }: { tables: TableNumberView[] }) {
  const [rows, setRows] = useState(tables);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggle(tableId: string, active: boolean): void {
    setError(null);
    setPendingId(tableId);

    startTransition(async () => {
      const result = await setTableActiveAction({ tableId, active });
      setPendingId(null);

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setRows((current) =>
        current.map((table) => (table.id === tableId ? { ...table, active } : table)),
      );
    });
  }

  if (rows.length === 0) return null;

  return (
    <details className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <summary className="cursor-pointer font-bold">Tables ouvertes / fermées</summary>
      <p className="mt-1 text-xs text-stone-500">
        Une table fermée refuse les commandes : utile pour bloquer un faux scan avant le service.
      </p>

      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2 text-xs text-red-800">
          {error}
        </p>
      )}

      <ul className="mt-3 flex flex-wrap gap-2">
        {rows.map((table) => (
          <li key={table.id}>
            <button
              type="button"
              onClick={() => toggle(table.id, !table.active)}
              disabled={isPending || pendingId === table.id}
              aria-pressed={table.active}
              className={`min-h-11 rounded-lg border px-3 text-xs font-semibold disabled:opacity-50 ${
                table.active
                  ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                  : "border-stone-300 bg-stone-100 text-stone-600"
              }`}
            >
              Table {table.number} · {table.active ? "ouverte" : "fermée"}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
