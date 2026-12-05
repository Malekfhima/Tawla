import React, { useState } from 'react';
import { useTawla } from '../../context/TawlaContext';
import { UI_TEXT } from '../../i18n';
import { formatPrice } from '../../data/initialData';

export const ClientCart: React.FC = () => {
  const {
    language,
    tableNumber,
    guestName,
    dishes,
    cart,
    cartCount,
    cartTotal,
    cartGeneralNote,
    setCartGeneralNote,
    updateCartItemQty,
    removeCartItem,
    getCartItemUnitPrice,
    placeOrder,
    setClientScreen,
    isOffline,
    setIsOffline,
    simulateSendError,
    setSimulateSendError,
    callWaiter,
    mobileFrameMode,
  } = useTawla();

  const [sendFailed, setSendFailed] = useState(false);
  const t = UI_TEXT[language];
  const isRtl = language === 'ar';

  const handleSend = () => {
    const res = placeOrder();
    if (!res.ok) {
      setSendFailed(true);
    } else {
      setSendFailed(false);
      setClientScreen('tracking');
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-[calc(100vh-64px)] flex flex-col pb-32">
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
              {t.yourCart}
            </h1>
            <span className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
              {t.tableLabel} {tableNumber} · {guestName || 'Client'}
            </span>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant font-mono text-label-sm tabular-nums">
          {t.itemsCount(cartCount)}
        </span>
      </header>

      <main className="px-4 py-5 flex flex-col gap-5">
        {isOffline && (
          <section className="bg-warning-container border border-warning rounded-lg p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-on-warning-container text-[24px] shrink-0 mt-0.5" aria-hidden="true">
              wifi_off
            </span>
            <div className="flex-1 flex flex-col gap-2">
              <h2 className="font-body text-title-md text-on-warning-container">{t.offlineTitle}</h2>
              <p className="font-body text-body-md text-on-warning-container">{t.offlineDesc}</p>
              <button
                type="button"
                onClick={() => {
                  setIsOffline(false);
                  setSendFailed(false);
                }}
                className="self-start min-h-[44px] px-4 py-2 rounded-md bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg cursor-pointer"
              >
                {t.retry}
              </button>
            </div>
          </section>
        )}

        {(sendFailed || simulateSendError) && !isOffline && (
          <section className="bg-light-error-container border border-light-error rounded-lg p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-light-on-error-container text-[24px] shrink-0 mt-0.5" aria-hidden="true">
              error
            </span>
            <div className="flex-1 flex flex-col gap-2">
              <h2 className="font-body text-title-md text-light-on-error-container">
                {t.sendErrorTitle}
              </h2>
              <p className="font-body text-body-md text-light-on-error-container">
                {t.sendErrorDesc}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSimulateSendError(false);
                    setSendFailed(false);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-md bg-light-error text-light-on-error font-body text-label-lg cursor-pointer"
                >
                  {t.resend}
                </button>
                <button
                  type="button"
                  onClick={() => callWaiter()}
                  className="min-h-[44px] px-4 py-2 rounded-md bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg cursor-pointer"
                >
                  {t.callWaiter}
                </button>
              </div>
            </div>
          </section>
        )}

        {cart.length === 0 ? (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 flex flex-col items-center text-center gap-3">
            <span className="material-symbols-outlined text-light-primary text-[36px]" aria-hidden="true">
              shopping_bag
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {t.emptyCartTitle}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {t.emptyCartDesc}
            </p>
            <button
              type="button"
              onClick={() => setClientScreen('menu')}
              className="mt-2 min-h-[44px] px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-body text-label-lg cursor-pointer"
            >
              {t.backToMenu}
            </button>
          </section>
        ) : (
          <>
            {/* Lignes modifiables */}
            <section aria-label="Articles commandés" className="flex flex-col gap-3">
              {cart.map((item) => {
                const dish = dishes.find((d) => d.id === item.dishId);
                if (!dish) return null;
                const unitPrice = getCartItemUnitPrice(item);
                const sups = (dish.supplements || []).filter((s) =>
                  item.supplementIds.includes(s.id)
                );
                const optionParts: string[] = [];
                if (item.spiceLevel) optionParts.push(t.spiceOptions[item.spiceLevel]);
                if (sups.length > 0) optionParts.push(sups.map((s) => s.name[language]).join(', '));
                if (item.note) optionParts.push(`« ${item.note} »`);

                return (
                  <article
                    key={item.cartItemId}
                    className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3.5 flex flex-col gap-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <h2 className="font-body text-title-md text-light-on-surface">
                          {dish.name[language]}
                        </h2>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {optionParts.length > 0
                            ? optionParts.join(' · ')
                            : language === 'fr'
                            ? 'Portion standard'
                            : language === 'ar'
                            ? 'تقديم عادي'
                            : 'Standard serving'}
                        </p>
                      </div>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums shrink-0">
                        {formatPrice(unitPrice * item.quantity, language)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.cartItemId)}
                        className="inline-flex items-center gap-1 min-h-[44px] px-2 text-light-error font-body text-label-sm cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          delete
                        </span>
                        {t.remove}
                      </button>

                      <div className="inline-flex items-center gap-1 bg-light-surface-container rounded-full p-1">
                        <button
                          type="button"
                          aria-label="Diminuer"
                          onClick={() => updateCartItemQty(item.cartItemId, -1)}
                          className="w-9 h-9 rounded-full bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            remove
                          </span>
                        </button>
                        <span className="font-mono text-mono-md text-light-on-surface px-2.5 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Augmenter"
                          onClick={() => updateCartItemQty(item.cartItemId, 1)}
                          className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            add
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            {/* Remarque générale */}
            <section className="flex flex-col gap-1.5">
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-lg text-light-on-surface">{t.orderRemark}</span>
                <textarea
                  rows={2}
                  value={cartGeneralNote}
                  onChange={(e) => setCartGeneralNote(e.target.value)}
                  placeholder={t.orderRemarkPlaceholder}
                  className="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant/70 font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
                />
              </label>
            </section>

            {/* Récapitulatif total */}
            <section className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant">
                <span>
                  {t.subtotal} ({guestName || 'Client'})
                </span>
                <span className="font-mono tabular-nums">{formatPrice(cartTotal, language)}</span>
              </div>
              <div className="flex items-center justify-between font-body text-body-md text-light-on-surface-variant">
                <span>{t.tableService}</span>
                <span className="text-success font-body text-label-sm">{t.included}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                <span className="font-body text-title-md text-light-on-surface">{t.totalToPay}</span>
                <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                  {formatPrice(cartTotal, language)}
                </span>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Action principale en bas */}
      {cart.length > 0 && (
        <footer
          className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full p-4 bg-light-surface border-t border-light-outline-variant z-30 ${
            mobileFrameMode ? 'max-w-[390px]' : 'max-w-3xl'
          }`}
        >
          <button
            type="button"
            onClick={handleSend}
            className="w-full min-h-[52px] px-5 py-3 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center gap-2 hover:bg-light-primary-container active:scale-[0.98] transition-all cursor-pointer shadow-sm"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              send
            </span>
            <span className="font-body text-label-lg">
              {t.sendOrder} · {formatPrice(cartTotal, language)}
            </span>
          </button>
        </footer>
      )}
    </div>
  );
};
