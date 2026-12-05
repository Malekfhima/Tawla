import React, { useState } from 'react';
import { useTawla } from '../../context/TawlaContext';
import { UI_TEXT } from '../../i18n';
import { DISH_IMAGES } from '../../data/initialData';
import { SafeImage } from '../SafeImage';

export const ClientSpecialStates: React.FC = () => {
  const {
    language,
    isOffline,
    setIsOffline,
    simulateSendError,
    setSimulateSendError,
    isRestaurantOpen,
    setIsRestaurantOpen,
    tables,
    tableNumber,
    setTableNumber,
    setClientScreen,
    callWaiter,
  } = useTawla();

  const [showTablePicker, setShowTablePicker] = useState(false);
  const t = UI_TEXT[language];
  const isRtl = language === 'ar';

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="px-4 py-6 flex flex-col gap-5">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            {t.specialStatesTitle}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {t.specialStatesDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setClientScreen('menu')}
          className="min-h-[40px] px-3 rounded-full bg-light-surface-container-low border border-light-outline-variant font-body text-label-sm shrink-0 cursor-pointer"
        >
          {t.backToMenu}
        </button>
      </header>

      {/* Simulateur interactif d'états */}
      <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-3.5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setIsOffline(!isOffline)}
          className={`min-h-[36px] px-3 py-1.5 rounded-full font-body text-label-sm cursor-pointer transition-colors ${
            isOffline
              ? 'bg-warning text-on-warning'
              : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
          }`}
        >
          Mode hors connexion : {isOffline ? 'ACTIF' : 'Inactif'}
        </button>
        <button
          type="button"
          onClick={() => setSimulateSendError(!simulateSendError)}
          className={`min-h-[36px] px-3 py-1.5 rounded-full font-body text-label-sm cursor-pointer transition-colors ${
            simulateSendError
              ? 'bg-light-error text-light-on-error'
              : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
          }`}
        >
          Simuler erreur d&apos;envoi : {simulateSendError ? 'ACTIF' : 'Inactif'}
        </button>
        <button
          type="button"
          onClick={() => setIsRestaurantOpen(!isRestaurantOpen)}
          className={`min-h-[36px] px-3 py-1.5 rounded-full font-body text-label-sm cursor-pointer transition-colors ${
            !isRestaurantOpen
              ? 'bg-light-secondary text-light-on-secondary'
              : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
          }`}
        >
          Cuisine : {isRestaurantOpen ? 'Ouverte' : 'Fermée'}
        </button>
      </div>

      {/* 1. Plat en rupture */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 flex gap-3 items-stretch opacity-75">
        <div className="relative w-24 aspect-[4/3] rounded-md overflow-hidden shrink-0 bg-light-surface-container">
          <SafeImage
            src={DISH_IMAGES.brik}
            alt="Brik à l'œuf"
            className="w-full h-full object-cover grayscale"
          />
        </div>
        <div className="flex-1 flex flex-col justify-between gap-2 min-w-0">
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-1 self-start px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-body text-label-sm">
              <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                block
              </span>
              {t.outOfStockBadge}
            </span>
            <h2 className="font-body text-title-md text-light-on-surface">
              Brik à l&apos;œuf &amp; thon
            </h2>
          </div>
          <span className="font-body text-label-sm text-light-on-surface-variant">
            {t.unavailableTonight}
          </span>
        </div>
      </section>

      {/* 2. Hors connexion */}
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
              setClientScreen('cart');
            }}
            className="self-start min-h-[44px] px-4 py-2 rounded-md bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg cursor-pointer"
          >
            {t.retry}
          </button>
        </div>
      </section>

      {/* 3. Erreur d'envoi */}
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
                setClientScreen('cart');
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

      {/* 4. QR invalide */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col items-center text-center gap-3">
        <span className="material-symbols-outlined text-light-primary text-[32px]" aria-hidden="true">
          qr_code_2
        </span>
        <h2 className="font-headline text-headline-md text-light-on-surface">
          {t.invalidQrTitle}
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">{t.invalidQrDesc}</p>
        <button
          type="button"
          onClick={() => setShowTablePicker((v) => !v)}
          className="min-h-[44px] px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-body text-label-lg cursor-pointer"
        >
          {t.chooseTable}
        </button>

        {showTablePicker && (
          <div className="w-full pt-3 grid grid-cols-4 gap-2">
            {tables.map((tb) => (
              <button
                key={tb.number}
                type="button"
                onClick={() => {
                  setTableNumber(tb.number);
                  setShowTablePicker(false);
                  setClientScreen('welcome');
                }}
                className={`min-h-[40px] rounded-md font-mono text-mono-md tabular-nums cursor-pointer ${
                  tb.number === tableNumber
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container border border-light-outline-variant text-light-on-surface'
                }`}
              >
                T{tb.number}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 5. Restaurant fermé */}
      <section className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-5 flex flex-col items-center text-center gap-3">
        <span className="material-symbols-outlined text-light-secondary text-[32px]" aria-hidden="true">
          schedule
        </span>
        <h2 className="font-headline text-headline-md text-light-on-surface">
          {t.kitchenClosedTitle}
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          {t.kitchenClosedDesc}
        </p>
      </section>
    </div>
  );
};
