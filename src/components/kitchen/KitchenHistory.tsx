import React, { useState } from 'react';
import { useTawla } from '../../context/TawlaContext';
import { formatPrice } from '../../data/initialData';

export const KitchenHistory: React.FC = () => {
  const { orders, tables, setKitchenView, reopenOrder } = useTawla();
  const [tableFilter, setTableFilter] = useState<'all' | number>('all');
  const [reprintNotice, setReprintNotice] = useState<string | null>(null);

  const servedOrders = orders.filter(
    (o) =>
      o.status === 'served' &&
      (tableFilter === 'all' || o.tableNumber === tableFilter)
  );

  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    servedOrders[0]?.id || '#T4-05'
  );

  const selectedOrder =
    servedOrders.find((o) => o.id === selectedOrderId) || servedOrders[0] || null;

  const handleReprint = (orderId: string) => {
    setReprintNotice(`Ticket ${orderId} envoyé à l'imprimante thermique cuisine.`);
    setTimeout(() => setReprintNotice(null), 3500);
  };

  return (
    <div className="min-h-[calc(100vh-56px)] flex flex-col bg-light-surface">
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setKitchenView('board')}
            className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-label-lg cursor-pointer hover:bg-light-surface-container transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
            Retour au tableau
          </button>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Historique &amp; Détail
          </h1>
        </div>

        <div className="flex items-center gap-3">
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
        </div>
      </header>

      {reprintNotice && (
        <div className="mx-6 mt-4 px-4 py-3 rounded-md bg-success-container text-on-success-container border border-success font-body text-label-lg flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            print
          </span>
          {reprintNotice}
        </div>
      )}

      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Liste historique (5 colonnes) */}
        <section
          aria-label="Commandes récentes"
          className="col-span-1 lg:col-span-5 bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-3"
        >
          <h2 className="font-body text-title-lg text-light-on-surface">
            Commandes servies (soirée)
          </h2>

          {servedOrders.length === 0 ? (
            <p className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
              Aucune commande servie pour cette sélection.
            </p>
          ) : (
            servedOrders.map((order) => {
              const active = selectedOrder?.id === order.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedOrderId(order.id)}
                  className={`text-left bg-light-surface-container-lowest rounded-lg p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    active
                      ? 'border-2 border-light-primary'
                      : 'border border-light-outline-variant hover:border-light-primary/60'
                  }`}
                >
                  <div>
                    <p className="font-body text-title-md text-light-on-surface">
                      Table {order.tableNumber} · {order.guestName} ({order.id})
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                      Servie à {order.servedTimeLabel || '19:30'} · Durée{' '}
                      {order.durationMinutes || 8} min
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-body text-label-sm shrink-0">
                    Servie
                  </span>
                </button>
              );
            })
          )}
        </section>

        {/* Détail de la commande sélectionnée (7 colonnes) */}
        <section
          aria-label="Détail commande"
          className="col-span-1 lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-5 shadow-sm"
        >
          {!selectedOrder ? (
            <p className="py-12 text-center font-body text-body-md text-light-on-surface-variant">
              Sélectionnez une commande dans la liste pour afficher son détail.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-light-outline-variant">
                <div>
                  <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                    {selectedOrder.id}
                  </span>
                  <h2 className="font-headline text-headline-lg text-light-on-surface">
                    Table {selectedOrder.tableNumber} — {selectedOrder.guestName}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                    Reçue à {selectedOrder.receivedTimeLabel} · Prête à{' '}
                    {selectedOrder.readyTimeLabel || selectedOrder.receivedTimeLabel} · Servie à{' '}
                    {selectedOrder.servedTimeLabel || selectedOrder.receivedTimeLabel}
                  </p>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-success-container text-on-success-container font-body text-label-lg tabular-nums">
                  Servie ({selectedOrder.durationMinutes || 8} min)
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="font-body text-title-md text-light-on-surface">
                  Articles préparés
                </h3>
                {selectedOrder.items.map((item, idx) => {
                  const notes: string[] = [];
                  if (item.spiceLevel) notes.push(`Épice : ${item.spiceLevel}`);
                  if (item.supplementsText) notes.push(`Supplément : ${item.supplementsText.fr}`);
                  if (item.note) notes.push(item.note);

                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-body text-title-md text-light-on-surface">
                          {item.quantity}× {item.name.fr}
                        </p>
                        {notes.length > 0 && (
                          <p className="font-body text-body-md text-light-on-surface-variant">
                            {notes.join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums shrink-0">
                        {formatPrice(item.unitPrice * item.quantity, 'fr')}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-light-outline-variant">
                <span className="font-body text-title-md text-light-on-surface">
                  Total commande
                </span>
                <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                  {formatPrice(selectedOrder.total, 'fr')}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    reopenOrder(selectedOrder.id);
                    setKitchenView('board');
                  }}
                  className="flex-1 min-w-[200px] min-h-[56px] px-5 py-3 rounded-md bg-light-surface-container border border-light-outline-variant text-light-on-surface font-body text-title-md cursor-pointer hover:bg-light-surface-container-high transition-colors"
                >
                  Remettre en préparation
                </button>
                <button
                  type="button"
                  onClick={() => handleReprint(selectedOrder.id)}
                  className="flex-1 min-w-[200px] min-h-[56px] px-5 py-3 rounded-md bg-light-primary text-light-on-primary font-body text-title-md cursor-pointer hover:bg-light-primary-container transition-colors"
                >
                  Réimprimer ticket
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
};
