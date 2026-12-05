import React, { useState } from 'react';
import { useTawla } from '../../context/TawlaContext';
import { UI_TEXT } from '../../i18n';
import { formatPrice } from '../../data/initialData';

export const ClientTableView: React.FC = () => {
  const {
    language,
    tableNumber,
    tables,
    guestName,
    orders,
    setClientScreen,
    callWaiter,
    mobileFrameMode,
  } = useTawla();

  const [waiterJustCalled, setWaiterJustCalled] = useState(false);

  const t = UI_TEXT[language];
  const isRtl = language === 'ar';
  const currentTable = tables.find((tb) => tb.number === tableNumber) || tables[3];

  const tableOrders = orders.filter((o) => o.tableNumber === tableNumber);
  const totalAmount = tableOrders.reduce((s, o) => s + o.total, 0);
  const totalItems = tableOrders.reduce(
    (s, o) => s + o.items.reduce((is, it) => is + it.quantity, 0),
    0
  );

  const handleCallWaiter = () => {
    callWaiter();
    setWaiterJustCalled(true);
    setTimeout(() => setWaiterJustCalled(false), 3500);
  };

  const avatarTone = (idx: number) => {
    if (idx === 0) return 'bg-light-primary text-light-on-primary';
    if (idx === 1) return 'bg-light-secondary text-light-on-secondary';
    return 'bg-light-surface-variant text-light-on-surface-variant';
  };

  const statusTone = (status: string) => {
    if (status === 'served' || status === 'ready') return 'text-success';
    if (status === 'new') return 'text-warning';
    return 'text-light-on-surface-variant';
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-[calc(100vh-64px)] flex flex-col pb-28">
      <header className="sticky top-14 z-20 bg-light-surface border-b border-light-outline-variant px-4 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setClientScreen('menu')}
            aria-label={t.backToMenu}
            className="w-11 h-11 rounded-full bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {isRtl ? 'arrow_forward' : 'arrow_back'}
            </span>
          </button>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-md text-light-on-surface leading-tight">
              {t.tableLabel} {currentTable.number} · {currentTable.zone}
            </h1>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              {t.guestsConnected(tableOrders.length)}
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-body text-label-sm shrink-0">
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            sync
          </span>
          {t.liveLabel}
        </span>
      </header>

      <main className="px-4 py-5 flex flex-col gap-4">
        {waiterJustCalled && (
          <div className="bg-success-container border border-success rounded-lg px-4 py-3 flex items-center gap-2 text-on-success-container">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              notifications_active
            </span>
            <span className="font-body text-label-lg">{t.waiterCalled}</span>
          </div>
        )}

        {tableOrders.length === 0 ? (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 text-center flex flex-col items-center gap-2">
            <p className="font-body text-body-md text-light-on-surface-variant">
              {t.emptyCartDesc}
            </p>
          </section>
        ) : (
          tableOrders.map((ord, idx) => {
            const isMe =
              ord.guestName.toLowerCase() === (guestName || 'Amira').trim().toLowerCase();
            return (
              <section
                key={ord.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 flex flex-col gap-3 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-8 h-8 rounded-full font-body text-label-lg flex items-center justify-center ${avatarTone(
                        idx
                      )}`}
                    >
                      {ord.guestName.charAt(0).toUpperCase()}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-body text-title-md text-light-on-surface">
                        {ord.guestName} {isMe ? t.youLabel : ''}
                      </span>
                      <span className={`font-body text-label-sm ${statusTone(ord.status)}`}>
                        {t.statusNames[ord.status]}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {formatPrice(ord.total, language)}
                  </span>
                </div>
                <ul className="flex flex-col gap-1.5 font-body text-body-md text-light-on-surface-variant">
                  {ord.items.map((item, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span>
                        {item.quantity}× {item.name[language]}
                        {item.supplementsText ? ` (${item.supplementsText[language]})` : ''}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {formatPrice(item.unitPrice * item.quantity, language)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        )}

        {/* Total général de la table */}
        <section className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="font-body text-title-md text-light-on-surface">
              {t.tableTotal(tableNumber)}
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              {t.guestsSummary(totalItems, tableOrders.length)}
            </span>
          </div>
          <span className="font-mono text-mono-lg text-light-primary tabular-nums">
            {formatPrice(totalAmount, language)}
          </span>
        </section>
      </main>

      <footer
        className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full p-4 bg-light-surface border-t border-light-outline-variant flex gap-3 z-30 ${
          mobileFrameMode ? 'max-w-[390px]' : 'max-w-3xl'
        }`}
      >
        <button
          type="button"
          onClick={handleCallWaiter}
          className="flex-1 min-h-[48px] px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-label-lg flex items-center justify-center gap-2 cursor-pointer hover:bg-light-surface-container transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            notifications_active
          </span>
          {waiterJustCalled ? t.waiterCalled : t.callWaiter}
        </button>
        <button
          type="button"
          onClick={() => setClientScreen('menu')}
          className="flex-1 min-h-[48px] px-4 py-3 rounded-md bg-light-primary text-light-on-primary font-body text-label-lg flex items-center justify-center gap-2 cursor-pointer hover:bg-light-primary-container transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          {t.add}
        </button>
      </footer>
    </div>
  );
};
