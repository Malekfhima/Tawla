"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/orders/group";
import {
  createStaffOrderAction,
  updateStaffOrderAction,
} from "@/app/staff/actions";

export interface ComposerTable {
  id: string;
  number: number;
}

export interface ComposerItem {
  id: string;
  name: string;
  price: number;
}

export interface ComposerCategory {
  id: string;
  name: string;
  items: ComposerItem[];
}

export interface ComposerInitialOrder {
  orderId: string;
  tableId: string;
  personName: string;
  note: string | null;
  lines: Array<{ menuItemId: string; quantity: number }>;
}

interface StaffOrderComposerProps {
  tables: ComposerTable[];
  menu: ComposerCategory[];
  initial?: ComposerInitialOrder;
  /** Table preselected when taking a new order from the floor. */
  defaultTableId?: string;
}

/**
 * Waiter-facing order form, used both to take a new order and to fix a `new`
 * one. Quantities stay local; prices and the total are recomputed by Postgres.
 */
export function StaffOrderComposer({
  tables,
  menu,
  initial,
  defaultTableId,
}: StaffOrderComposerProps) {
  const router = useRouter();
  const editing = Boolean(initial);
  const [tableId, setTableId] = useState(initial?.tableId ?? defaultTableId ?? tables[0]?.id ?? "");
  const [person, setPerson] = useState(initial?.personName ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const start: Record<string, number> = {};
    for (const line of initial?.lines ?? []) {
      start[line.menuItemId] = (start[line.menuItemId] ?? 0) + line.quantity;
    }
    return start;
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const itemsById = useMemo(() => {
    const map = new Map<string, ComposerItem>();
    for (const category of menu) {
      for (const item of category.items) map.set(item.id, item);
    }
    return map;
  }, [menu]);

  const lines = useMemo(
    () =>
      Object.entries(quantities)
        .map(([id, quantity]) => ({ item: itemsById.get(id), quantity }))
        .filter((line): line is { item: ComposerItem; quantity: number } => Boolean(line.item)),
    [quantities, itemsById],
  );

  const total = lines.reduce((sum, line) => sum + line.item.price * line.quantity, 0);

  function change(itemId: string, delta: number): void {
    setSuccess(null);
    setQuantities((current) => {
      const next = { ...current };
      const quantity = Math.min(20, Math.max(0, (next[itemId] ?? 0) + delta));
      if (quantity === 0) delete next[itemId];
      else next[itemId] = quantity;
      return next;
    });
  }

  function submit(): void {
    setError(null);
    setSuccess(null);

    if (!tableId) {
      setError("Choisissez une table.");
      return;
    }
    if (person.trim().length === 0) {
      setError("Indiquez le prénom du client.");
      return;
    }
    if (lines.length === 0) {
      setError("Ajoutez au moins un plat.");
      return;
    }

    const payload = {
      tableId,
      person: person.trim(),
      note: note.trim() === "" ? undefined : note.trim(),
      items: lines.map((line) => ({
        menu_item_id: line.item.id,
        quantity: line.quantity,
      })),
    };

    startTransition(async () => {
      const result = initial
        ? await updateStaffOrderAction({ ...payload, orderId: initial.orderId })
        : await createStaffOrderAction(payload);

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setSuccess(
        initial ? "Commande modifiée, cuisine prévenue." : "Commande envoyée en cuisine.",
      );

      if (!initial) {
        setQuantities({});
        setNote("");
      }

      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-stone-600">
          Table
          {editing ? (
            <span className="mt-2 block min-h-11 rounded-lg bg-stone-100 px-3 py-3 text-sm text-stone-700">
              Table {tables.find((table) => table.id === tableId)?.number ?? "?"}
            </span>
          ) : (
            <select
              value={tableId}
              onChange={(event) => setTableId(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-2 text-sm"
            >
              {tables.map((table) => (
                <option key={table.id} value={table.id}>
                  Table {table.number}
                </option>
              ))}
            </select>
          )}
        </label>

        <label className="block text-xs font-semibold text-stone-600">
          Prénom du client
          <input
            value={person}
            onChange={(event) => setPerson(event.target.value)}
            maxLength={40}
            className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm"
          />
        </label>
      </div>

      <div className="space-y-2">
        {menu.map((category) => (
          <details key={category.id} className="rounded-lg border border-stone-200 px-3 py-2">
            <summary className="cursor-pointer text-sm font-semibold">{category.name}</summary>
            <ul className="mt-2 divide-y divide-stone-100">
              {category.items.map((item) => {
                const quantity = quantities[item.id] ?? 0;
                return (
                  <li key={item.id} className="flex min-h-12 items-center gap-2 py-1.5">
                    <span className="min-w-0 flex-1 text-sm">
                      {item.name}
                      <span className="ms-2 text-xs text-stone-500">
                        {formatMoney(item.price)}
                      </span>
                    </span>
                    <span className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Retirer ${item.name}`}
                        onClick={() => change(item.id, -1)}
                        disabled={quantity === 0}
                        className="h-11 w-11 rounded-full border border-stone-300 font-bold disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
                      <button
                        type="button"
                        aria-label={`Ajouter ${item.name}`}
                        onClick={() => change(item.id, 1)}
                        className="h-11 w-11 rounded-full border border-stone-300 font-bold"
                      >
                        +
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </div>

      <label className="block text-xs font-semibold text-stone-600">
        Note cuisine (optionnel)
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={200}
          className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm"
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-2">
        <span className="text-sm font-semibold">
          {lines.length} ligne{lines.length > 1 ? "s" : ""} · {formatMoney(total)}
        </span>
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="min-h-11 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Envoi…" : editing ? "Enregistrer la modification" : "Envoyer en cuisine"}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-2 text-xs text-red-800">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800">
          {success}
        </p>
      )}
    </div>
  );
}
