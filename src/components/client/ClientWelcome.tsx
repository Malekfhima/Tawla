import React from 'react';
import { useTawla } from '../../context/TawlaContext';
import { UI_TEXT } from '../../i18n';
import { TAWLA_LOGO_URL } from '../../data/initialData';
import { SafeImage } from '../SafeImage';
import { Language } from '../../types';

export const ClientWelcome: React.FC = () => {
  const {
    language,
    setLanguage,
    tableNumber,
    setTableNumber,
    tables,
    guestName,
    setGuestName,
    setClientScreen,
    isRestaurantOpen,
  } = useTawla();

  const t = UI_TEXT[language];
  const currentTable = tables.find((tb) => tb.number === tableNumber) || tables[3];
  const isRtl = language === 'ar';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-[calc(100vh-64px)] flex flex-col justify-between px-4 py-6 gap-6"
    >
      {/* En-tête : Table badge + sélecteur de langue */}
      <header className="flex items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant cursor-pointer">
          <span className="material-symbols-outlined text-light-primary text-[18px]" aria-hidden="true">
            table_restaurant
          </span>
          <select
            aria-label={t.chooseTable}
            value={tableNumber}
            onChange={(e) => setTableNumber(Number(e.target.value))}
            className="bg-transparent border-none p-0 pr-5 font-mono text-mono-md text-light-on-surface tabular-nums focus:ring-0 cursor-pointer"
          >
            {tables.map((tb) => (
              <option key={tb.number} value={tb.number}>
                {t.tableLabel} {tb.number}
              </option>
            ))}
          </select>
        </label>

        <nav
          aria-label="Choix de la langue"
          className="inline-flex p-1 rounded-full bg-light-surface-container border border-light-outline-variant gap-1"
        >
          {(['fr', 'ar', 'en'] as Language[]).map((lang) => {
            const active = language === lang;
            const label = lang === 'fr' ? 'FR' : lang === 'ar' ? 'عربي' : 'EN';
            return (
              <button
                key={lang}
                type="button"
                aria-pressed={active}
                onClick={() => setLanguage(lang)}
                className={`min-h-[36px] px-3 rounded-full font-body text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Contenu central : identité & saisie du prénom */}
      <main className="flex flex-col items-center text-center gap-6 my-auto">
        <div className="flex flex-col items-center gap-3">
          <SafeImage
            src={TAWLA_LOGO_URL}
            alt="Logo Tawla Café-Restaurant"
            className="w-20 h-20 rounded-lg object-cover border border-light-outline-variant shadow-sm"
            fallbackIcon="coffee"
          />
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-display-lg-mobile text-light-on-surface text-balance">
              {t.brand}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">{t.subtitle}</p>
          </div>
        </div>

        {!isRestaurantOpen && (
          <div className="w-full bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex items-center gap-3 text-start">
            <span className="material-symbols-outlined text-light-secondary text-[24px] shrink-0" aria-hidden="true">
              schedule
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="font-body text-label-lg text-light-on-surface">{t.kitchenClosedTitle}</span>
              <span className="font-body text-body-md text-light-on-surface-variant">{t.kitchenClosedDesc}</span>
            </div>
          </div>
        )}

        <div className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4 text-start shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
            <div className="flex flex-col">
              <span className="font-body text-label-sm text-light-on-surface-variant">
                {t.orderingAt}
              </span>
              <span className="font-headline text-headline-md text-light-primary tabular-nums">
                {t.tableLabel} {currentTable.number} · {currentTable.zone}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-body text-label-sm shrink-0">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                wifi
              </span>
              {t.directKitchen}
            </span>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-lg text-light-on-surface">{t.yourName}</span>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder={t.namePlaceholder}
              aria-describedby="prenom-hint"
              className="w-full min-h-[48px] px-4 py-3 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant/70 font-body text-body-lg focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            />
            <span id="prenom-hint" className="font-body text-body-md text-light-on-surface-variant">
              {t.nameHint}
            </span>
          </label>
        </div>
      </main>

      {/* Action principale en bas pour usage à une main */}
      <footer className="flex flex-col gap-3 pt-2">
        <button
          type="button"
          onClick={() => setClientScreen('menu')}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3.5 rounded-md bg-light-primary text-light-on-primary hover:bg-light-primary-container active:scale-[0.98] transition-all cursor-pointer shadow-sm"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            restaurant_menu
          </span>
          <span className="font-body text-label-lg">{t.viewMenu}</span>
        </button>

        <p className="text-center font-body text-label-sm text-light-on-surface-variant">
          {t.welcomeFooter}
        </p>
      </footer>
    </div>
  );
};
