"use client";

import { useEffect, useState, useTransition } from "react";
import { formatMoney } from "@/lib/orders/group";
import { useRealtimeOrders } from "@/lib/hooks/useRealtimeOrders";
import { updateOrderStatusAction } from "@/app/staff/actions";
import { ServiceRequestsPanel } from "@/components/staff/ServiceRequestsPanel";
import { canSetOrderStatus } from "@/lib/auth/permissions";
import type {
  ActiveOrderView,
  ServiceRequestView,
  StaffRole,
} from "@/types/app";

const STATUS_LABEL: Record<string, string> = {
  new: "Nouvelle",
  preparing: "En préparation",
  ready: "Prête",
};

function waitingLabel(createdAt: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));
  return minutes < 1 ? "à l'instant" : `${minutes} min`;
}

function itemsSummary(order: ActiveOrderView): string {
  return order.items.map((line) => `${line.quantity}× ${line.name}`).join(", ");
}

interface ServiceBoardProps {
  initialOrders: ActiveOrderView[];
  initialRequests: ServiceRequestView[];
  role: StaffRole;
}

/** Waiter space: table calls and dishes waiting to be carried to the table. */
export function ServiceBoard({ initialOrders, initialRequests, role }: ServiceBoardProps) {
  const { orders, connectionState, refresh } = useRealtimeOrders(initialOrders);
  const [now, setNow] = useState(() => Date.now());
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const readyOrders = orders.filter((order) => order.status === "ready");
  const preparingOrders = orders.filter(
    (order) => order.status === "new" || order.status === "preparing",
  );
  const canServe = canSetOrderStatus(role, "served");
  const canCancel = canSetOrderStatus(role, "cancelled");

  function changeStatus(order: ActiveOrderView, status: "served" | "cancelled") {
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
    <div className="space-y-8">
      <ServiceRequestsPanel initialRequests={initialRequests} />

      <section aria-labelledby="ready-heading">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="ready-heading" className="text-xl font-bold">
              À servir
            </h2>
            <p className="text-sm text-stone-500">
              {readyOrders.length} commande{readyOrders.length > 1 ? "s" : ""} prête
              {readyOrders.length > 1 ? "s" : ""} en cuisine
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

        {readyOrders.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">
            Aucune commande prête. Elle apparaît ici dès que la cuisine la valide.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
            {readyOrders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    Table {order.tableNumber} · {order.personName}
                  </span>
                  <span className="block truncate text-xs text-stone-500">
                    {itemsSummary(order)} · {formatMoney(order.total)} ·{" "}
                    {waitingLabel(order.createdAt, now)}
                  </span>
                  {order.note && (
                    <span className="mt-1 block text-xs text-amber-900">Note : {order.note}</span>
                  )}
                </span>
                <span className="flex items-center gap-2">
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Annuler la commande de ${order.personName} ?`)) {
                          changeStatus(order, "cancelled");
                        }
                      }}
                      disabled={isPending || pendingId === order.id}
                      className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 px-3 text-sm font-semibold text-stone-600 hover:bg-stone-100 disabled:opacity-50"
                    >
                      Annuler
                    </button>
                  )}
                  {canServe && (
                    <button
                      type="button"
                      onClick={() => changeStatus(order, "served")}
                      disabled={isPending || pendingId === order.id}
                      className="inline-flex min-h-11 items-center rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
                    >
                      {pendingId === order.id ? "Traitement…" : "Servie"}
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="preparing-heading">
        <h2 id="preparing-heading" className="text-xl font-bold">
          En cuisine
        </h2>
        <p className="text-sm text-stone-500">
          Pour répondre aux clients sur les délais.
        </p>

        {preparingOrders.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">Aucune commande en préparation.</p>
        ) : (
          <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            {preparingOrders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    Table {order.tableNumber} · {order.personName}
                  </span>
                  <span className="block truncate text-xs text-stone-500">
                    {itemsSummary(order)}
                  </span>
                </span>
                <span className="text-xs font-semibold text-stone-600">
                  {STATUS_LABEL[order.status] ?? order.status} ·{" "}
                  {waitingLabel(order.createdAt, now)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
