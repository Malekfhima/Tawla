"use client";

import { useEffect, useState, useTransition } from "react";
import { groupOrdersByTable, formatMoney } from "@/lib/orders/group";
import { nextStatus } from "@/lib/orders/transitions";
import { useRealtimeOrders } from "@/lib/hooks/useRealtimeOrders";
import { canMarkItemsReady, canSetOrderStatus } from "@/lib/auth/permissions";
import {
  updateOrderItemReadyAction,
  updateOrderStatusAction,
} from "@/app/staff/actions";
import type { FloorTableView } from "@/lib/services/floor";
import type {
  ActiveOrderView,
  OrderLineView,
  OrderStatus,
  StaffRole,
} from "@/types/app";

const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "Nouvelle",
  preparing: "En préparation",
  ready: "Prête",
  served: "Servie",
  cancelled: "Annulée",
};

const NEXT_LABEL: Record<OrderStatus, string> = {
  new: "Commencer",
  preparing: "Marquer prête",
  ready: "Marquer servie",
  served: "Servie",
  cancelled: "Annulée",
};

const STATUS_STYLE: Record<OrderStatus, string> = {
  new: "border-l-4 border-l-red-500",
  preparing: "border-l-4 border-l-amber-500",
  ready: "border-l-4 border-l-emerald-500",
  served: "border-l-4 border-l-stone-300",
  cancelled: "border-l-4 border-l-stone-400",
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

  // Oldest orders first so the kitchen always sees the most urgent ticket on top.
  const sortedOrders = [...orders].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  const groups = groupOrdersByTable(sortedOrders);
  const activeCount = orders.length;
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
            {activeCount > 1 ? "s" : ""} · {groups.length} table
            {groups.length > 1 ? "s" : ""}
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
          {role === "admin" && (
            <a
              href="/admin"
              className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 px-3 font-semibold hover:bg-stone-100"
            >
              Admin
            </a>
          )}
        </div>
      </header>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}

      {groups.length === 0 ? (
        <p className="mt-3 text-sm text-stone-500">
          Aucune commande active. Les nouvelles commandes arrivent ici automatiquement.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <section
              key={group.tableId}
              className="tawla-card p-4 animate-fade-up"
            >
              <header className="flex items-baseline justify-between border-b border-stone-100 pb-2">
                <h2 className="text-xl font-bold">Table {group.tableNumber}</h2>
                <span className="text-xs text-stone-500">{formatMoney(group.total)}</span>
              </header>

              <div className="mt-3 space-y-3">
                {group.orders.map((order) => {
                  const next = nextStatus(order.status);
                  const canAdvance = next !== null && canSetOrderStatus(role, next);
                  return (
                    <article
                      key={order.id}
                      className={`rounded-lg bg-stone-50 p-3 ${STATUS_STYLE[order.status]}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <p className="font-semibold">{order.personName}</p>
                        <div className="flex items-center gap-2 text-[11px] text-ink-soft">
                          <span className="rounded-md bg-white px-1.5 py-0.5 font-semibold">
                            {STATUS_LABEL[order.status]}
                          </span>
                          <span
                            className={waitTone(
                              waitMinutes(order.createdAt, now),
                              waitWarnMinutes,
                              waitLateMinutes,
                            )}
                          >
                            {waitingLabel(order.createdAt, now)}
                          </span>
                          {waitMinutes(order.createdAt, now) >= waitLateMinutes &&
                            order.status !== "ready" && (
                              <span className="tawla-chip bg-red-100 text-red-800 animate-pulse-soft">
                                En retard
                              </span>
                            )}
                        </div>
                      </div>

                      <ul className="mt-2 space-y-1 text-sm">
                        {order.items.map((line) => {
                          const itemLocked = isPending || order.status === "ready" || !mayTickItems;
                          return (
                            <li key={line.id} className="flex items-center justify-between gap-2">
                              <span className={line.ready ? "text-stone-400 line-through" : ""}>
                                <strong>{line.quantity}×</strong> {line.name}
                              </span>
                              <span className="flex items-center gap-2">
                                <span className="text-stone-500">
                                  {formatMoney(line.unitPrice * line.quantity)}
                                </span>
                                {mayTickItems && (
                                  <button
                                    type="button"
                                    onClick={() => toggleItemReady(line)}
                                    disabled={itemLocked || pendingItemId === line.id}
                                    aria-pressed={line.ready}
                                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold disabled:opacity-50 ${
                                      line.ready
                                        ? "bg-emerald-600 text-white"
                                        : "border border-stone-300 text-stone-600 hover:bg-stone-100"
                                    }`}
                                  >
                                    {line.ready ? "✓ Prête" : "Prête ?"}
                                  </button>
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ul>

                      {order.note && (
                        <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">
                          Note : {order.note}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-2">
                        {next && canAdvance && (
                          <button
                            type="button"
                            onClick={() => changeStatus(order, next)}
                            disabled={isPending || pendingId === order.id}
                            className="tawla-btn tawla-btn-primary min-h-12 flex-1 px-4 text-sm"
                          >
                            {pendingId === order.id ? "Traitement…" : NEXT_LABEL[order.status]}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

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
