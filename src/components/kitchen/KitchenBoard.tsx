import React, { useEffect, useState } from 'react';
import { useTawla } from '../../context/TawlaContext';
import { TAWLA_LOGO_URL } from '../../data/initialData';
import { SafeImage } from '../SafeImage';

function formatElapsed(createdAt: number, nowMs: number): { label: string; minutes: number } {
  const diffSec = Math.max(0, Math.floor((nowMs - createdAt) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return {
    label: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
    minutes: mins,
  };
}

export const KitchenBoard: React.FC = () => {
  const {
    orders,
    tables,
    advanceOrderStatus,
    soundEnabled,
    setSoundEnabled,
    newOrderAlert,
    dismissNewOrderAlert,
    setKitchenView,
    waiterCalls,
    resolveWaiterCall,
  } = useTawla();

  const [tableFilter, setTableFilter] = useState<'all' | number>('all');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const currentClock = new Date(nowMs).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const filteredOrders = orders.filter(
    (o) => tableFilter === 'all' || o.tableNumber === tableFilter
  );

  const newOrders = filteredOrders.filter((o) => o.status === 'new');
  const preparingOrders = filteredOrders.filter((o) => o.status === 'preparing');
  const readyOrders = filteredOrders.filter((o) => o.status === 'ready');
  const activeWaiterCalls = waiterCalls.filter((w) => !w.resolved);

  return (
    <div className="min-h-[calc(100vh-56px)] flex flex-col bg-light-surface">
      {/* Barre supérieure cuisine (haute lisibilité) */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2.5">
            <SafeImage
              src={TAWLA_LOGO_URL}
              alt="Tawla"
              className="w-10 h-10 rounded-md object-cover border border-light-outline-variant"
              fallbackIcon="skillet"
            />
            <div>
              <h1 className="font-headline text-headline-md text-light-on-surface leading-tight">
                Cuisine · Tawla
              </h1>
              <p className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
                Service du soir · {currentClock}
              </p>
            </div>
          </div>

          {newOrderAlert && (
            <button
              type="button"
              onClick={dismissNewOrderAlert}
              role="status"
              title="Cliquer pour masquer l'alerte"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-primary text-light-on-primary cursor-pointer hover:bg-light-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications_active
              </span>
              <span className="font-body text-label-lg">
                Nouvelle commande : Table {newOrderAlert.tableNumber}
              </span>
            </button>
          )}

          {activeWaiterCalls.map((call) => (
            <button
              key={call.id}
              type="button"
              onClick={() => resolveWaiterCall(call.id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-warning-container text-on-warning-container border border-warning cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                room_service
              </span>
              <span className="font-body text-label-sm">
                Appel serveur : Table {call.tableNumber} ({call.guestName}) · OK
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Filtre par table */}
          <select
            aria-label="Filtrer par table"
            value={tableFilter === 'all' ? 'all' : String(tableFilter)}
            onChange={(e) =>
              setTableFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="min-h-[48px] px-4 py-2 rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-label-lg text-light-on-surface cursor-pointer"
          >
            <option value="all">Toutes les tables</option>
            {tables.map((tb) => (
              <option key={tb.number} value={tb.number}>
                Table {tb.number}
              </option>
            ))}
          </select>

          {/* Bouton son */}
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`inline-flex items-center gap-2 min-h-[48px] px-4 py-2 rounded-md font-body text-label-lg cursor-pointer transition-colors ${
              soundEnabled
                ? 'bg-success-container text-on-success-container'
                : 'bg-light-surface-container border border-light-outline-variant text-light-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {soundEnabled ? 'volume_up' : 'volume_off'}
            </span>
            {soundEnabled ? 'Son actif' : 'Son coupé'}
          </button>

          <button
            type="button"
            onClick={() => setKitchenView('history')}
            className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2 rounded-md bg-light-surface-container border border-light-outline-variant text-light-on-surface font-body text-label-lg cursor-pointer hover:bg-light-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              history
            </span>
            Historique
          </button>
        </div>
      </header>

      {/* Tableau 3 colonnes : Nouveau / En préparation / Prêt */}
      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Colonne 1 : NOUVEAU */}
        <section
          aria-label="Nouvelles commandes"
          className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-light-primary" />
              <h2 className="font-body text-title-lg text-light-on-surface">Nouveau</h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-light-primary text-light-on-primary font-mono text-mono-md tabular-nums">
              {newOrders.length}
            </span>
          </div>

          {newOrders.length === 0 && (
            <p className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
              Aucune nouvelle commande en attente.
            </p>
          )}

          {newOrders.map((order) => {
            const elapsed = formatElapsed(order.createdAt, nowMs);
            const isUrgent = elapsed.minutes >= 10;
            return (
              <article
                key={order.id}
                className={`bg-light-surface-container-lowest rounded-lg p-4 flex flex-col gap-4 shadow-sm ${
                  isUrgent
                    ? 'border-2 border-light-error'
                    : 'border border-light-outline-variant'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-headline text-headline-md text-light-on-surface">
                      Table {order.tableNumber}
                    </span>
                    <p className="font-body text-label-lg text-light-on-surface-variant">
                      {order.guestName} · {order.id}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-mono text-mono-md tabular-nums ${
                      isUrgent
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-success-container text-on-success-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      timer
                    </span>
                    {elapsed.label}
                  </span>
                </div>

                <ul className="flex flex-col gap-2 font-body text-body-lg text-light-on-surface">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="flex flex-col gap-0.5">
                      <div className="flex justify-between gap-2">
                        <strong>
                          {item.quantity}× {item.name.fr}
                        </strong>
                        {item.spiceLevel && (
                          <span className="text-warning font-body text-label-sm capitalize">
                            {item.spiceLevel}
                          </span>
                        )}
                      </div>
                      {item.supplementsText && (
                        <span className="text-body-md text-light-on-surface-variant">
                          + {item.supplementsText.fr}
                        </span>
                      )}
                      {item.note && (
                        <span className="p-2 rounded-sm bg-warning-container text-on-warning-container font-body text-body-md">
                          Note : « {item.note} »
                        </span>
                      )}
                    </li>
                  ))}
                  {order.generalNote && (
                    <li className="p-2 rounded-sm bg-warning-container text-on-warning-container font-body text-body-md">
                      Note : « {order.generalNote} »
                    </li>
                  )}
                </ul>

                <button
                  type="button"
                  onClick={() => advanceOrderStatus(order.id)}
                  className="w-full min-h-[56px] px-4 py-3 rounded-md bg-light-primary text-light-on-primary font-body text-title-md hover:bg-light-primary-container transition-colors cursor-pointer"
                >
                  Commencer la préparation
                </button>
              </article>
            );
          })}
        </section>

        {/* Colonne 2 : EN PRÉPARATION */}
        <section
          aria-label="En préparation"
          className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-warning" />
              <h2 className="font-body text-title-lg text-light-on-surface">En préparation</h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-mono text-mono-md tabular-nums">
              {preparingOrders.length}
            </span>
          </div>

          {preparingOrders.length === 0 && (
            <p className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
              Aucune commande en cours de préparation.
            </p>
          )}

          {preparingOrders.map((order) => {
            const elapsed = formatElapsed(order.createdAt, nowMs);
            return (
              <article
                key={order.id}
                className="bg-light-surface-container-lowest border-2 border-warning rounded-lg p-4 flex flex-col gap-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-headline text-headline-md text-light-on-surface">
                      Table {order.tableNumber}
                    </span>
                    <p className="font-body text-label-lg text-light-on-surface-variant">
                      {order.guestName} · {order.id}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-mono text-mono-md tabular-nums">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      timer
                    </span>
                    {elapsed.label}
                  </span>
                </div>

                <ul className="flex flex-col gap-2 font-body text-body-lg text-light-on-surface">
                  {order.items.map((item, idx) => (
                    <li key={idx}>
                      <strong>
                        {item.quantity}× {item.name.fr}
                      </strong>
                      {item.supplementsText && (
                        <span className="block text-body-md text-light-on-surface-variant">
                          + {item.supplementsText.fr}
                        </span>
                      )}
                    </li>
                  ))}
                  {order.generalNote && (
                    <li className="p-2 rounded-sm bg-warning-container text-on-warning-container font-body text-body-md">
                      Note : « {order.generalNote} »
                    </li>
                  )}
                </ul>

                <button
                  type="button"
                  onClick={() => advanceOrderStatus(order.id)}
                  className="w-full min-h-[56px] px-4 py-3 rounded-md bg-success text-on-success font-body text-title-md hover:opacity-95 transition-opacity cursor-pointer"
                >
                  Marquer prêt à servir
                </button>
              </article>
            );
          })}
        </section>

        {/* Colonne 3 : PRÊT */}
        <section
          aria-label="Commandes prêtes"
          className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-success" />
              <h2 className="font-body text-title-lg text-light-on-surface">Prêt</h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-mono text-mono-md tabular-nums">
              {readyOrders.length}
            </span>
          </div>

          {readyOrders.length === 0 && (
            <p className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
              Aucune assiette en attente de service.
            </p>
          )}

          {readyOrders.map((order) => (
            <article
              key={order.id}
              className="bg-light-surface-container-lowest border border-success rounded-lg p-4 flex flex-col gap-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-headline text-headline-md text-light-on-surface">
                    Table {order.tableNumber}
                  </span>
                  <p className="font-body text-label-lg text-light-on-surface-variant">
                    {order.guestName} · {order.id}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-container text-on-success-container font-body text-label-lg">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    check_circle
                  </span>
                  Prêt
                </span>
              </div>

              <ul className="flex flex-col gap-2 font-body text-body-lg text-light-on-surface">
                {order.items.map((item, idx) => (
                  <li key={idx}>
                    <strong>
                      {item.quantity}× {item.name.fr}
                      {item.supplementsText ? ` (${item.supplementsText.fr})` : ''}
                    </strong>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => advanceOrderStatus(order.id)}
                className="w-full min-h-[56px] px-4 py-3 rounded-md bg-light-surface-container border border-light-outline-variant text-light-on-surface font-body text-title-md hover:bg-light-surface-container-high transition-colors cursor-pointer"
              >
                Confirmer remise en salle
              </button>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
};
