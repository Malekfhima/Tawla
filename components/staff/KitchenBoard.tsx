"use client";

import { useEffect, useState, useTransition } from "react";
import { groupOrdersByTable, formatMoney } from "@/lib/orders/group";
import { nextStatus } from "@/lib/orders/transitions";
import { useRealtimeOrders } from "@/lib/hooks/useRealtimeOrders";
import {
  updateOrderItemReadyAction,
  updateOrderStatusAction,
} from "@/app/staff/actions";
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

interface KitchenBoardProps {
  initialOrders: ActiveOrderView[];
  role: StaffRole;
  displayName: string;
}

export function KitchenBoard({ initialOrders, role, displayName }: KitchenBoardProps) {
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

  const groups = groupOrdersByTable(orders);
  const activeCount = orders.length;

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
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
            Cuisine · {displayName}
          </p>
          <h1 className="text-2xl font-bold">Commandes en cours</h1>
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
            className="rounded-lg border border-stone-300 px-3 py-1.5 font-semibold hover:bg-stone-100"
          >
            Rafraîchir
          </button>
          {role === "admin" && (
            <a
              href="/admin"
              className="rounded-lg border border-stone-300 px-3 py-1.5 font-semibold hover:bg-stone-100"
            >
              Admin
            </a>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {groups.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500">
          Aucune commande active. Les nouvelles commandes arrivent ici automatiquement.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <section
              key={group.tableId}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
            >
              <header className="flex items-baseline justify-between border-b border-stone-100 pb-2">
                <h2 className="text-xl font-bold">Table {group.tableNumber}</h2>
                <span className="text-xs text-stone-500">{formatMoney(group.total)}</span>
              </header>

              <div className="mt-3 space-y-3">
                {group.orders.map((order) => {
                  const next = nextStatus(order.status);
                  return (
                    <article
                      key={order.id}
                      className={`rounded-lg bg-stone-50 p-3 ${STATUS_STYLE[order.status]}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <p className="font-semibold">{order.personName}</p>
                        <div className="flex items-center gap-2 text-[11px] text-stone-500">
                          <span className="rounded bg-white px-1.5 py-0.5 font-semibold">
                            {STATUS_LABEL[order.status]}
                          </span>
                          <span>{waitingLabel(order.createdAt, now)}</span>
                        </div>
                      </div>

                      <ul className="mt-2 space-y-1 text-sm">
                        {order.items.map((line) => {
                          const itemLocked = isPending || order.status === "ready";
                          return (
                            <li key={line.id} className="flex items-center justify-between gap-2">
                              <span className={line.ready ? "text-stone-400 line-through" : ""}>
                                <strong>{line.quantity}×</strong> {line.name}
                              </span>
                              <span className="flex items-center gap-2">
                                <span className="text-stone-500">
                                  {formatMoney(line.unitPrice * line.quantity)}
                                </span>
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
                        {next && (
                          <button
                            type="button"
                            onClick={() => changeStatus(order, next)}
                            disabled={isPending || pendingId === order.id}
                            className="flex-1 rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            {NEXT_LABEL[order.status]}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Annuler la commande de ${order.personName} ?`)) {
                              changeStatus(order, "cancelled");
                            }
                          }}
                          disabled={isPending || pendingId === order.id}
                          className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-600 disabled:opacity-50"
                        >
                          Annuler
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
