"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { formatMoney } from "@/lib/orders/group";
import { useRealtimeOrders } from "@/lib/hooks/useRealtimeOrders";
import { cancelOrderAction, updateOrderStatusAction } from "@/app/staff/actions";
import { ServiceRequestsPanel } from "@/components/staff/ServiceRequestsPanel";
import { StaffOrderComposer } from "@/components/staff/StaffOrderComposer";
import { SoldOutPanel, TableActivePanel } from "@/components/staff/FloorTools";
import type { FloorTableView } from "@/lib/services/floor";
import type { StaffAvailabilityCategory } from "@/lib/services/menu";
import type { TableNumberView } from "@/lib/services/tables";
import { canSetOrderStatus } from "@/lib/auth/permissions";
import type {
  ActiveOrderView,
  ServiceRequestView,
  StaffRole,
} from "@/types/app";
import type { ComposerCategory, ComposerTable } from "@/components/staff/StaffOrderComposer";

const STATUS_LABEL: Record<string, string> = {
  new: "Nouvelle",
  preparing: "En préparation",
  ready: "Prête",
  served: "Servie",
};

function waitMinutes(createdAt: string, now: number): number {
  return Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));
}

function waitingLabel(createdAt: string, now: number): string {
  const minutes = waitMinutes(createdAt, now);
  return minutes < 1 ? "à l'instant" : `${minutes} min`;
}

/** D — green under the warning threshold, orange, then red. */
function waitTone(minutes: number, warn: number, late: number): string {
  if (minutes >= late) return "text-red-700 font-bold";
  if (minutes >= warn) return "text-amber-700 font-semibold";
  return "text-emerald-700";
}

function itemsSummary(order: ActiveOrderView): string {
  return order.items
    .map((line) => `${line.quantity}× ${line.name}${line.ready ? " ✓" : ""}`)
    .join(", ");
}

interface ServiceBoardProps {
  initialOrders: ActiveOrderView[];
  initialRequests: ServiceRequestView[];
  role: StaffRole;
  tables: TableNumberView[];
  menu: ComposerCategory[];
  availability: StaffAvailabilityCategory[];
  todayFloor: FloorTableView[];
  waitWarnMinutes: number;
  waitLateMinutes: number;
}

/** Waiter space: table calls, dishes to carry and assisted ordering. */
export function ServiceBoard({
  initialOrders,
  initialRequests,
  role,
  tables,
  menu,
  availability,
  todayFloor,
  waitWarnMinutes,
  waitLateMinutes,
}: ServiceBoardProps) {
  const { orders, connectionState, refresh } = useRealtimeOrders(initialOrders);
  const [now, setNow] = useState(() => Date.now());
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const readyOrders = orders.filter((order) => order.status === "ready");
  const kitchenOrders = orders.filter(
    (order) => order.status === "new" || order.status === "preparing",
  );
  const canServe = canSetOrderStatus(role, "served");
  const canCancel = canSetOrderStatus(role, "cancelled");
  // Taking and cancelling orders are both floor-staff actions.
  const canTakeOrders = canCancel;

  function markServed(order: ActiveOrderView) {
    setError(null);
    setPendingId(order.id);

    startTransition(async () => {
      const result = await updateOrderStatusAction({ orderId: order.id, status: "served" });
      setPendingId(null);

      if (!result.ok) {
        setError(result.message);
        return;
      }

      await refresh();
    });
  }

  function confirmCancel(order: ActiveOrderView) {
    setError(null);

    startTransition(async () => {
      const result = await cancelOrderAction({ orderId: order.id, reason });
      if (!result.ok) {
        setError(result.message);
        return;
      }

      setCancelTarget(null);
      setReason("");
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
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/staff/serveur/addition"
              className="inline-flex min-h-11 items-center rounded-lg border border-brand-300 bg-brand-50 px-3 font-semibold text-brand-900 hover:bg-brand-100"
            >
              Additions & paiements
            </Link>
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
              <li key={order.id} className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      Table {order.tableNumber} · {order.personName}
                      {order.code && (
                        <span className="ms-2 rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-semibold text-stone-600">
                          {order.code}
                        </span>
                      )}
                      {order.createdBy && (
                        <span className="ms-2 text-[11px] font-normal text-brand-700">
                          saisie par le serveur
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-stone-500">
                      {itemsSummary(order)} · {formatMoney(order.total)} ·{" "}
                      <span
                        className={waitTone(
                          waitMinutes(order.createdAt, now),
                          waitWarnMinutes,
                          waitLateMinutes,
                        )}
                      >
                        {waitingLabel(order.createdAt, now)}
                      </span>
                    </span>
                    {order.note && (
                      <span className="mt-1 block text-xs text-amber-900">
                        Note : {order.note}
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-2">
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelTarget(order.id);
                          setReason("");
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
                        onClick={() => markServed(order)}
                        disabled={isPending || pendingId === order.id}
                        className="inline-flex min-h-11 items-center rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
                      >
                        {pendingId === order.id ? "Traitement…" : "Servie"}
                      </button>
                    )}
                  </span>
                </div>

                {cancelTarget === order.id && (
                  <CancelReason
                    reason={reason}
                    onReason={setReason}
                    pending={isPending}
                    onConfirm={() => confirmCancel(order)}
                    onClose={() => {
                      setCancelTarget(null);
                      setReason("");
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="preparing-heading">
        <h2 id="preparing-heading" className="text-xl font-bold">
          En cuisine
        </h2>
        <p className="text-sm text-stone-500">Pour répondre aux clients sur les délais.</p>

        {kitchenOrders.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">Aucune commande en préparation.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {kitchenOrders.map((order) => (
              <li
                key={order.id}
                className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      Table {order.tableNumber} · {order.personName}
                      {order.code && (
                        <span className="ms-2 rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-semibold text-stone-600">
                          {order.code}
                        </span>
                      )}
                      {order.createdBy && (
                        <span className="ms-2 text-[11px] font-normal text-brand-700">
                          saisie par le serveur
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-stone-500">
                      {itemsSummary(order)}
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-stone-600">
                    {STATUS_LABEL[order.status] ?? order.status} ·{" "}
                    <span
                      className={waitTone(
                        waitMinutes(order.createdAt, now),
                        waitWarnMinutes,
                        waitLateMinutes,
                      )}
                    >
                      {waitingLabel(order.createdAt, now)}
                    </span>
                  </span>
                </div>

                {order.status === "new" && canTakeOrders && tables.length > 0 && menu.length > 0 && (
                  <details className="mt-2 rounded-lg bg-stone-50 p-2">
                    <summary className="cursor-pointer text-xs font-semibold text-brand-700">
                      Modifier avant préparation
                    </summary>
                    <div className="mt-2">
                      <StaffOrderComposer
                        tables={tables}
                        menu={menu}
                        initial={{
                          orderId: order.id,
                          tableId: order.tableId,
                          personName: order.personName,
                          note: order.note,
                          lines: order.items.map((line) => ({
                            menuItemId: line.menuItemId,
                            quantity: line.quantity,
                          })),
                        }}
                      />
                    </div>
                  </details>
                )}

                {order.status === "new" && canCancel && cancelTarget !== order.id && (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelTarget(order.id);
                      setReason("");
                    }}
                    className="mt-2 min-h-11 rounded-lg border border-stone-300 px-3 text-xs font-semibold text-stone-600 hover:bg-stone-100"
                  >
                    Annuler avec un motif
                  </button>
                )}

                {cancelTarget === order.id && (
                  <CancelReason
                    reason={reason}
                    onReason={setReason}
                    pending={isPending}
                    onConfirm={() => confirmCancel(order)}
                    onClose={() => {
                      setCancelTarget(null);
                      setReason("");
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <SoldOutPanel categories={availability} />
        <TableActivePanel tables={tables} />
      </div>

      <FloorTables tables={todayFloor} waitWarnMinutes={waitWarnMinutes} waitLateMinutes={waitLateMinutes} />

      {canTakeOrders && tables.length > 0 && menu.length > 0 && (
        <details className="rounded-2xl border border-brand-200 bg-white p-4 shadow-sm">
          <summary className="cursor-pointer font-bold text-brand-800">
            Prendre la commande d&apos;une table
          </summary>
          <p className="mt-1 text-xs text-stone-500">
            Pour un client qui préfère commander avec vous. Les prix sont calculés par la caisse.
          </p>
          <div className="mt-3">
            <StaffOrderComposer tables={tables} menu={menu} />
          </div>
        </details>
      )}
    </div>
  );
}

/** D — per-table view of everything ordered today, served dishes included. */
function FloorTables({
  tables,
  waitWarnMinutes,
  waitLateMinutes,
}: {
  tables: FloorTableView[];
  waitWarnMinutes: number;
  waitLateMinutes: number;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  if (tables.length === 0) return null;

  return (
    <details className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <summary className="cursor-pointer font-bold">Vue par table (aujourd&apos;hui)</summary>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {tables.map((table) => (
          <section key={table.tableNumber} className="rounded-xl border border-stone-200 p-3">
            <h3 className="font-bold">
              Table {table.tableNumber}{" "}
              <span className="text-xs font-normal text-stone-500">
                {table.orders.length} commande{table.orders.length > 1 ? "s" : ""} ·{" "}
                {table.servedCount} servie{table.servedCount > 1 ? "s" : ""}
              </span>
            </h3>
            <ul className="mt-2 space-y-2 text-sm">
              {table.orders.map((order) => (
                <li key={order.id} className="rounded-lg bg-stone-50 p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{order.personName}</span>
                    <span className="flex items-center gap-2 text-[11px]">
                      <span className="rounded bg-white px-1.5 py-0.5">{STATUS_LABEL[order.status] ?? order.status}</span>
                      {order.status !== "served" && (
                        <span
                          className={waitTone(
                            waitMinutes(order.createdAt, now),
                            waitWarnMinutes,
                            waitLateMinutes,
                          )}
                        >
                          {waitingLabel(order.createdAt, now)}
                        </span>
                      )}
                    </span>
                  </div>
                  <ul className="mt-1 text-xs text-stone-600">
                    {order.items.map((item, index) => (
                      <li key={`${order.id}-${index}`}>
                        {item.quantity}× {item.name}{" "}
                        {item.ready ? (
                          <span className="text-emerald-700">✓ prêt</span>
                        ) : (
                          <span className="text-stone-400">en cuisine</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </details>
  );
}

/** Reason is mandatory (and audited in order_events), so no window.confirm. */
function CancelReason({
  reason,
  onReason,
  pending,
  onConfirm,
  onClose,
}: {
  reason: string;
  onReason: (value: string) => void;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div className="mt-2 rounded-lg border border-stone-300 bg-stone-50 p-3">
      <label className="block text-xs font-semibold text-stone-700">
        Motif d&apos;annulation (obligatoire, conservé au journal)
        <input
          value={reason}
          onChange={(event) => onReason(event.target.value)}
          maxLength={200}
          placeholder="Ex. client parti, plat en rupture…"
          className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm"
        />
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onConfirm}
          disabled={pending || reason.trim().length < 3}
          className="min-h-11 rounded-lg bg-red-700 px-3 text-xs font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Annulation…" : "Confirmer l'annulation"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 rounded-lg border border-stone-300 px-3 text-xs font-semibold text-stone-600"
        >
          Retour
        </button>
      </div>
    </div>
  );
}
