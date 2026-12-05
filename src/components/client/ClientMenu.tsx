import React, { useMemo, useState } from 'react';
import { useTawla } from '../../context/TawlaContext';
import { UI_TEXT } from '../../i18n';
import { TAWLA_LOGO_URL, formatPrice } from '../../data/initialData';
import { SafeImage } from '../SafeImage';
import { DishCategory } from '../../types';

const CATEGORIES: DishCategory[] = ['entrees', 'plats', 'cafes', 'desserts'];

export const ClientMenu: React.FC = () => {
  const {
    language,
    setLanguage,
    tableNumber,
    guestName,
    dishes,
    cart,
    cartCount,
    cartTotal,
    addToCart,
    quickDecrementDish,
    setSelectedDishId,
    setClientScreen,
    isOffline,
    isRestaurantOpen,
    mobileFrameMode,
  } = useTawla();

  const [selectedCategory, setSelectedCategory] = useState<'all' | DishCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const t = UI_TEXT[language];
  const isRtl = language === 'ar';

  const visibleDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dishes.filter((d) => {
      if (d.availability === 'hidden') return false;
      if (selectedCategory !== 'all' && d.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        d.name.fr.toLowerCase().includes(q) ||
        d.name.ar.toLowerCase().includes(q) ||
        d.name.en.toLowerCase().includes(q) ||
        d.description[language].toLowerCase().includes(q)
      );
    });
  }, [dishes, selectedCategory, searchQuery, language]);

  const dishCountInCart = (dishId: string) =>
    cart.filter((c) => c.dishId === dishId).reduce((sum, c) => sum + c.quantity, 0);

  const activeSections = CATEGORIES.filter((cat) =>
    visibleDishes.some((d) => d.category === cat)
  );

  const badgeStyle = (badge?: 'popular' | 'gluten_free' | 'spicy' | 'vegetarian') => {
    switch (badge) {
      case 'popular':
        return {
          cls: 'bg-light-secondary-container text-light-on-secondary-container',
          icon: 'fiber_new',
          label: t.badges.popular,
        };
      case 'gluten_free':
        return {
          cls: 'bg-success-container text-on-success-container',
          icon: 'eco',
          label: t.badges.gluten_free,
        };
      case 'spicy':
        return {
          cls: 'bg-warning-container text-on-warning-container',
          icon: 'local_fire_department',
          label: t.badges.spicy,
        };
      case 'vegetarian':
        return {
          cls: 'bg-success-container text-on-success-container',
          icon: 'eco',
          label: t.badges.vegetarian,
        };
      default:
        return null;
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-[calc(100vh-64px)] flex flex-col pb-28 relative"
    >
      {/* En-tête collant : Table + Recherche + Catégories */}
      <header className="sticky top-14 z-20 bg-light-surface border-b border-light-outline-variant px-4 pt-4 pb-3 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setClientScreen('welcome')}
            className="flex items-center gap-2.5 text-start cursor-pointer"
          >
            <SafeImage
              src={TAWLA_LOGO_URL}
              alt="Tawla"
              className="w-9 h-9 rounded-md object-cover border border-light-outline-variant shrink-0"
              fallbackIcon="coffee"
            />
            <div className="flex flex-col">
              <span className="font-headline text-title-lg text-light-on-surface leading-tight">
                {language === 'ar' ? t.subtitle : t.brand}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
                {t.tableLabel} {tableNumber} · {guestName || 'Client'}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLanguage(language === 'fr' ? 'ar' : language === 'ar' ? 'en' : 'fr')}
              className="min-h-[40px] px-2.5 rounded-full bg-light-surface-container border border-light-outline-variant text-light-on-surface font-body text-label-sm cursor-pointer"
              title="Changer de langue"
            >
              {language === 'fr' ? 'FR' : language === 'ar' ? 'عربي' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setClientScreen('table')}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-label-sm cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                group
              </span>
              {t.myTable}
            </button>
          </div>
        </div>

        {/* Bannière hors connexion ou fermé si active */}
        {isOffline && (
          <div className="bg-warning-container border border-warning rounded-md px-3 py-2 flex items-center gap-2 text-on-warning-container">
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              wifi_off
            </span>
            <span className="font-body text-label-sm">{t.offlineTitle} — {t.offlineDesc}</span>
          </div>
        )}

        {!isRestaurantOpen && (
          <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md px-3 py-2 flex items-center gap-2 text-light-on-surface-variant">
            <span className="material-symbols-outlined text-[18px] text-light-secondary shrink-0" aria-hidden="true">
              schedule
            </span>
            <span className="font-body text-label-sm">{t.kitchenClosedTitle}</span>
          </div>
        )}

        {/* Recherche */}
        <div className="relative flex items-center">
          <span
            className={`material-symbols-outlined text-light-on-surface-variant text-[20px] absolute pointer-events-none ${
              isRtl ? 'right-3.5' : 'left-3.5'
            }`}
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={t.searchPlaceholder}
            placeholder={t.searchPlaceholder}
            className={`w-full min-h-[44px] py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant/70 font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none ${
              isRtl ? 'pr-11 pl-4' : 'pl-11 pr-4'
            }`}
          />
        </div>

        {/* Barre de catégories collante */}
        <div
          role="tablist"
          aria-label="Catégories du menu"
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[44px] px-4 py-2 rounded-full font-body text-label-lg shrink-0 transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low text-light-on-surface border border-light-outline-variant'
            }`}
          >
            {t.all}
          </button>
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[44px] px-4 py-2 rounded-full font-body text-label-lg shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface border border-light-outline-variant'
                }`}
              >
                {t.categories[cat]}
              </button>
            );
          })}
        </div>
      </header>

      {/* Liste des plats */}
      <main className="px-4 py-4 flex flex-col gap-6">
        {activeSections.length === 0 && (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[32px] text-light-on-surface-variant" aria-hidden="true">
              search_off
            </span>
            <p className="font-body text-body-md text-light-on-surface-variant">{t.noResults}</p>
          </div>
        )}

        {activeSections.map((cat) => {
          const sectionDishes = visibleDishes.filter((d) => d.category === cat);
          return (
            <section key={cat} className="flex flex-col gap-3">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                {t.sectionTitles[cat]}
              </h2>

              <div
                className={`grid gap-3 ${
                  mobileFrameMode ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
                }`}
              >
                {sectionDishes.map((dish) => {
                  const qty = dishCountInCart(dish.id);
                  const isOut = dish.availability === 'out_of_stock';
                  const badge = badgeStyle(dish.badge);

                  return (
                    <article
                      key={dish.id}
                      onClick={() => {
                        if (isOut) return;
                        setSelectedDishId(dish.id);
                        setClientScreen('detail');
                      }}
                      className={`bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 flex gap-3 items-stretch shadow-sm transition-colors ${
                        isOut
                          ? 'opacity-75 cursor-not-allowed'
                          : 'cursor-pointer hover:border-light-primary/60'
                      }`}
                    >
                      <SafeImage
                        src={dish.image}
                        alt={dish.name[language]}
                        className={`w-28 aspect-[4/3] rounded-md object-cover shrink-0 bg-light-surface-container ${
                          isOut ? 'grayscale' : ''
                        }`}
                      />
                      <div className="flex-1 flex flex-col justify-between gap-2 min-w-0">
                        <div className="flex flex-col gap-1">
                          {isOut ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-body text-label-sm">
                                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                                  block
                                </span>
                                {t.outOfStockBadge}
                              </span>
                            </div>
                          ) : badge ? (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-body text-label-sm ${badge.cls}`}
                              >
                                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                                  {badge.icon}
                                </span>
                                {badge.label}
                              </span>
                            </div>
                          ) : null}

                          <h3 className="font-body text-title-md text-light-on-surface">
                            {dish.name[language]}
                          </h3>
                          <p className="font-body text-body-md text-light-on-surface-variant line-clamp-2">
                            {dish.description[language]}
                          </p>
                        </div>

                        <div
                          className="flex items-center justify-between gap-2 pt-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                            {formatPrice(dish.price, language)}
                          </span>

                          {isOut ? (
                            <span className="font-body text-label-sm text-light-on-surface-variant">
                              {t.unavailableTonight}
                            </span>
                          ) : qty > 0 ? (
                            <div className="inline-flex items-center gap-1 bg-light-surface-container rounded-full p-1">
                              <button
                                type="button"
                                aria-label={`Retirer ${dish.name[language]}`}
                                onClick={() => quickDecrementDish(dish.id)}
                                className="w-9 h-9 rounded-full bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                  remove
                                </span>
                              </button>
                              <span className="font-mono text-mono-md text-light-on-surface px-2 tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Ajouter ${dish.name[language]}`}
                                onClick={() => addToCart(dish.id, 1, dish.hasSpiceOption ? 'moyen' : undefined)}
                                className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                  add
                                </span>
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Ajouter ${dish.name[language]}`}
                              onClick={() => addToCart(dish.id, 1, dish.hasSpiceOption ? 'moyen' : undefined)}
                              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container active:scale-[0.96] transition-transform cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                                add
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>

      {/* Barre de panier fixe en bas */}
      {cartCount > 0 && (
        <div
          className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full p-4 bg-light-surface border-t border-light-outline-variant z-30 ${
            mobileFrameMode ? 'max-w-[390px]' : 'max-w-3xl'
          }`}
        >
          <button
            type="button"
            onClick={() => setClientScreen('cart')}
            className="w-full min-h-[52px] px-5 py-3 rounded-md bg-light-primary text-light-on-primary flex items-center justify-between shadow-sm hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-light-surface-container-lowest text-light-primary font-mono text-label-sm tabular-nums">
                {cartCount}
              </span>
              <span className="font-body text-label-lg">{t.viewCart}</span>
            </div>
            <span className="font-mono text-mono-md tabular-nums">
              {formatPrice(cartTotal, language)}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
