import React from 'react';
import { useTawla } from '../../context/TawlaContext';
import { UI_TEXT } from '../../i18n';
import { formatPrice } from '../../data/initialData';

export const ClientTracking: React.FC = () => {
  const {
    language,
    orders,
    activeTrackingOrderId,
    tableNumber,
    guestName,
    setClientScreen,
  } = useTawla();

  const t = UI_TEXT[language];
  const isRtl = language === 'ar';

  const order =
    orders.find((o) => o.id === activeTrackingOrderId) ||
    orders.find((o) => o.tableNumber === tableNumber) ||
    orders[0];

  const isPreparingOrLater =
    order.status === 'preparing' || order.status === 'ready' || order.status === 'served';
  const isReadyOrServed = order.status === 'ready' || order.status === 'served';
  const isServed = order.status === 'served';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-[calc(100vh-64px)] flex flex-col justify-between px-4 py-6 gap-6"
    >
      <header className="flex items-center justify-between">
        <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
          {t.orderLabel} {order.id}
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-body text-label-sm">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            check_circle
          </span>
          {t.sentToKitchen}
        </span>
      </header>

      <main className="flex flex-col gap-6">
        {/* Confirmation visuelle */}
        <section className="flex flex-col items-center text-center gap-3 py-2">
          <div className="w-16 h-16 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
            <span className="material-symbols-outlined text-[34px]" aria-hidden="true">
              task_alt
            </span>
          </div>
          <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
            {t.thankYou(order.guestName || guestName || 'Client')}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            {t.trackingDescPrefix}{' '}
            <strong className="text-light-on-surface">
              {t.tableLabel} {order.tableNumber}
            </strong>{' '}
            {t.trackingDescMid}{' '}
            <strong className="font-mono tabular-nums text-light-on-surface">
              {t.estimatedTime}
            </strong>
            .
          </p>
        </section>

        {/* Statut en direct : Reçue -> En préparation -> Servie */}
        <section
          aria-label={t.liveStatus}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 flex flex-col gap-4 shadow-sm"
        >
          <h2 className="font-body text-title-md text-light-on-surface">{t.liveStatus}</h2>
          <ol className="flex flex-col gap-4">
            {/* Étape 1 : Reçue */}
            <li className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-success text-on-success flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  check
                </span>
              </span>
              <div className="flex-1 flex items-center justify-between">
                <span className="font-body text-label-lg text-light-on-surface">{t.step1}</span>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  {order.receivedTimeLabel}
                </span>
              </div>
            </li>

            {/* Étape 2 : En préparation */}
            <li className="flex items-center gap-3">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isReadyOrServed
                    ? 'bg-success text-on-success'
                    : isPreparingOrLater
                    ? 'bg-warning-container text-on-warning-container border-2 border-warning'
                    : 'bg-light-surface-container text-light-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isReadyOrServed ? 'check' : 'skillet'}
                </span>
              </span>
              <div className="flex-1 flex items-center justify-between">
                <span
                  className={`font-body text-label-lg ${
                    isPreparingOrLater ? 'text-light-primary' : 'text-light-on-surface-variant'
                  }`}
                >
                  {t.step2}
                </span>
                {isReadyOrServed ? (
                  <span className="font-mono text-label-sm text-success tabular-nums">
                    {order.readyTimeLabel || t.done}
                  </span>
                ) : isPreparingOrLater ? (
                  <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-body text-label-sm">
                    {t.inProgress}
                  </span>
                ) : (
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    {t.upcoming}
                  </span>
                )}
              </div>
            </li>

            {/* Étape 3 : Servie */}
            <li className="flex items-center gap-3">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isServed
                    ? 'bg-success text-on-success'
                    : order.status === 'ready'
                    ? 'bg-success-container text-on-success-container border-2 border-success'
                    : 'bg-light-surface-container text-light-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isServed ? 'check' : 'room_service'}
                </span>
              </span>
              <div className="flex-1 flex items-center justify-between">
                <span
                  className={`font-body ${
                    isReadyOrServed
                      ? 'text-label-lg text-light-on-surface'
                      : 'text-body-md text-light-on-surface-variant'
                  }`}
                >
                  {t.step3}
                </span>
                {isServed ? (
                  <span className="font-mono text-label-sm text-success tabular-nums">
                    {order.servedTimeLabel || t.done}
                  </span>
                ) : order.status === 'ready' ? (
                  <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-body text-label-sm">
                    {t.statusNames.ready}
                  </span>
                ) : (
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    {t.upcoming}
                  </span>
                )}
              </div>
            </li>
          </ol>
        </section>

        {/* Récapitulatif */}
        <section className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-2.5">
          <h2 className="font-body text-title-md text-light-on-surface">{t.yourOrder}</h2>
          {order.items.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between font-body text-body-md">
              <span className="text-light-on-surface">
                {item.quantity}× {item.name[language]}
              </span>
              <span className="font-mono tabular-nums text-light-on-surface-variant">
                {formatPrice(item.unitPrice * item.quantity, language)}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
            <span className="font-body text-label-lg text-light-on-surface">{t.total}</span>
            <span className="font-mono text-mono-md text-light-primary tabular-nums">
              {formatPrice(order.total, language)}
            </span>
          </div>
        </section>
      </main>

      <footer className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={() => setClientScreen('table')}
          className="w-full min-h-[48px] px-5 py-3 rounded-md bg-light-primary text-light-on-primary font-body text-label-lg flex items-center justify-center gap-2 cursor-pointer hover:bg-light-primary-container transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            group
          </span>
          {t.viewFullTable(order.tableNumber)}
        </button>
        <button
          type="button"
          onClick={() => setClientScreen('menu')}
          className="w-full min-h-[44px] px-5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-label-lg cursor-pointer hover:bg-light-surface-container transition-colors"
        >
          {t.orderMore}
        </button>
      </footer>
    </div>
  );
};
