"use client";

import { useEffect, useState, useTransition } from "react";
import { ordersByStatus, productionSummary } from "@/lib/orders/production";
import { nextStatus } from "@/lib/orders/transitions";
import { useRealtimeOrders } from "@/lib/hooks/useRealtimeOrders";
import { canMarkItemsReady, canSetOrderStatus } from "@/lib/auth/permissions";
import {
  updateOrderItemReadyAction,
  updateOrderStatusAction,
} from "@/app/staff/actions";
import type { FloorTableView } from "@/lib/services/floor";
import type {
  ActiveOrderStatus,
  ActiveOrderView,
  OrderLineView,
  OrderStatus,
  StaffRole,
} from "@/types/app";

const COLUMNS: Array<{
  status: ActiveOrderStatus;
  title: string;
  empty: string;
  dot: string;
  edge: string;
}> = [
  {
    status: "new",
    title: "Nouveau",
    empty: "Aucune nouvelle commande.",
    dot: "bg-red-500",
    edge: "border-t-red-500",
  },
  {
    status: "preparing",
    title: "En préparation",
    empty: "Rien sur le feu.",
    dot: "bg-amber-500",
    edge: "border-t-amber-500",
  },
  {
    status: "ready",
    title: "Prêt",
    empty: "Aucun plat à emporter.",
    dot: "bg-emerald-500",
    edge: "border-t-emerald-500",
  },
];

const NEXT_LABEL: Record<OrderStatus, string> = {
  new: "Commencer",
  preparing: "Marquer prête",
  ready: "Marquer servie",
  served: "Servie",
  cancelled: "Annulée",
};

function waitingLabel(createdAt: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));
  return minutes < 1 ? "à l'instant" : `${minutes} min`;
}

function waitMinutes(createdAt: string, now: number): number {
  return Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));
}

function waitTone(minutes: number, warn: number, late: number): string {
  if (minutes >= late) return "text-red-700 font-bold";
  if (minutes >= warn) return "text-amber-700 font-semibold";
  return "text-stone-500";
}

interface KitchenBoardProps {
  initialOrders: ActiveOrderView[];
  role: StaffRole;
  waitWarnMinutes?: number;
  waitLateMinutes?: number;
  todayFloor?: FloorTableView[];
}

export function KitchenBoard({
  initialOrders,
  role,
  waitWarnMinutes = 8,
  waitLateMinutes = 15,
  todayFloor = [],
}: KitchenBoardProps) {
  const { orders, connectionState, refresh } = useRealtimeOrders(initialOrders);
  const [now, setNow] = useState(() => Date.now());
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const columns = ordersByStatus(orders);
  const production = productionSummary(orders);
  const activeCount = orders.length;
  const tableCount = new Set(orders.map((order) => order.tableId)).size;
  const servedToday = todayFloor
    .flatMap((table) =>
      table.orders
        .filter((order) => order.status === "served")
        .map((order) => ({ ...order, tableNumber: table.tableNumber })),
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const mayTickItems = canMarkItemsReady(role);
  // Cancelling is a floor action with a mandatory reason (see ServiceBoard).

  function toggleItemReady(line: OrderLineView) {
    setError(null);
    setPendingItemId(line.id);

    startTransition(async () => {
      const result = await updateOrderItemReadyAction({
        orderItemId: line.id,
        ready: !line.ready,
      });
      setPendingItemId(null);

      if (!result.ok) {
        setError(result.message);
        return;
      }

      await refresh();
    });
  }

  function changeStatus(order: ActiveOrderView, status: OrderStatus) {
    setError(null);
    setPendingId(order.id);

    startTransition(async () => {
      const result = await updateOrderStatusAction({ orderId: order.id, status });
      setPendingId(null);

      if (!result.ok) {
        setError(result.message);
        return;
      }

      await refresh();
    });
  }

  return (
    <section aria-labelledby="kitchen-heading">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="kitchen-heading" className="text-xl font-bold">
            Commandes en cours
          </h2>
          <p className="text-sm text-stone-500">
            {activeCount} commande{activeCount > 1 ? "s" : ""} active
            {activeCount > 1 ? "s" : ""} · {tableCount} table
            {tableCount > 1 ? "s" : ""}
          </p>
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
            onClick={() => void refresh()}
            className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 px-3 font-semibold hover:bg-stone-100"
          >
            Rafraîchir
          </button>
        </div>
      </header>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}

      {production.length > 0 && (
        <section aria-labelledby="production-heading" className="mt-4 rounded-2xl bg-ink p-4 text-white">
          <h3 id="production-heading" className="text-sm font-semibold text-brand-200">
            Reste à préparer, toutes tables confondues
          </h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {production.map((line) => (
              <li key={line.name} className="rounded-xl bg-white/10 px-3 py-2">
                <span className="text-lg font-bold">{line.quantity}×</span>{" "}
                <span className="font-semibold">{line.name}</span>
                <span className="ms-2 text-xs text-stone-300">
                  T{line.tables.join(", T")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        {COLUMNS.map((column) => (
          <section
            key={column.status}
            aria-labelledby={`column-${column.status}`}
            className="rounded-2xl bg-cream-100 p-3"
          >
            <h3
              id={`column-${column.status}`}
              className="flex items-center gap-2 px-1 pb-2 font-bold"
            >
              <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
              {column.title}
              <span className="ms-auto rounded-full bg-white px-2.5 py-0.5 text-sm">
                {columns[column.status].length}
              </span>
            </h3>

            {columns[column.status].length === 0 ? (
              <p className="px-1 pb-1 text-sm text-stone-500">{column.empty}</p>
            ) : (
              <div className="space-y-3">
                {columns[column.status].map((order) => {
                  const next = nextStatus(order.status);
                  const canAdvance = next !== null && canSetOrderStatus(role, next);
                  const minutes = waitMinutes(order.createdAt, now);
                  const late = minutes >= waitLateMinutes && order.status !== "ready";
                  const allTicked = order.items.length > 0 && order.items.every((line) => line.ready);
                  return (
                    <article
                      key={order.id}
                      className={`rounded-xl border-t-4 bg-white p-3 shadow-card animate-fade-up ${column.edge}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xl font-bold leading-tight">Table {order.tableNumber}</p>
                          <p className="truncate text-sm text-ink-soft">
                            {order.personName}
                            {order.code && ` · ${order.code}`}
                          </p>
                        </div>
                        <div className="shrink-0 text-end">
                          <p className={`text-sm ${waitTone(minutes, waitWarnMinutes, waitLateMinutes)}`}>
                            {waitingLabel(order.createdAt, now)}
                          </p>
                          {late && (
                            <span className="tawla-chip bg-red-100 text-red-800 animate-pulse-soft">
                              En retard
                            </span>
                          )}
                        </div>
                      </div>

                      {order.note && (
                        <p className="mt-2 rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900">
                          Note : {order.note}
                        </p>
                      )}

                      <ul className="mt-2 divide-y divide-cream-200">
                        {order.items.map((line) => {
                          const locked = isPending || order.status === "ready" || !mayTickItems;
                          return (
                            <li key={line.id}>
                              <button
                                type="button"
                                onClick={() => toggleItemReady(line)}
                                disabled={locked || pendingItemId === line.id}
                                aria-pressed={line.ready}
                                className="flex min-h-11 w-full items-center gap-3 py-1.5 text-start disabled:cursor-default"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 text-sm font-bold ${
                                    line.ready
                                      ? "border-emerald-600 bg-emerald-600 text-white"
                                      : "border-stone-300 text-transparent"
                                  }`}
                                >
                                  ✓
                                </span>
                                <span className={line.ready ? "text-stone-500 line-through" : ""}>
                                  <strong>{line.quantity}×</strong> {line.name}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>

                      {next && canAdvance && (
                        <button
                          type="button"
                          onClick={() => changeStatus(order, next)}
                          disabled={isPending || pendingId === order.id}
                          className={`tawla-btn mt-3 min-h-12 w-full ${
                            allTicked && order.status === "preparing"
                              ? "bg-emerald-700 text-white hover:bg-emerald-800"
                              : "tawla-btn-primary"
                          }`}
                        >
                          {pendingId === order.id ? "Traitement…" : NEXT_LABEL[order.status]}
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>

      {servedToday.length > 0 && (
        <details className="tawla-card mt-6 p-4">
          <summary className="cursor-pointer text-sm font-bold">
            Historique du jour · {servedToday.length} commande
            {servedToday.length > 1 ? "s" : ""} servie{servedToday.length > 1 ? "s" : ""}
          </summary>
          <ul className="mt-3 divide-y divide-cream-200 text-sm">
            {servedToday.slice(0, 30).map((order) => (
              <li key={order.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                <span className="font-semibold">
                  Table {order.tableNumber} · {order.personName}
                  <span className="ms-2 text-xs font-normal text-ink-soft">
                    {order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}
                  </span>
                </span>
                <span className="text-xs text-emerald-700">
                  Servie · {new Date(order.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
