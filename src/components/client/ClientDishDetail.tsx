import React, { useState } from 'react';
import { useTawla } from '../../context/TawlaContext';
import { UI_TEXT } from '../../i18n';
import { formatPrice } from '../../data/initialData';
import { SafeImage } from '../SafeImage';
import { SpiceLevel } from '../../types';

export const ClientDishDetail: React.FC = () => {
  const {
    language,
    dishes,
    selectedDishId,
    setClientScreen,
    addToCart,
    mobileFrameMode,
  } = useTawla();

  const dish = dishes.find((d) => d.id === selectedDishId) || dishes[0];
  const t = UI_TEXT[language];
  const isRtl = language === 'ar';

  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>('moyen');
  const [selectedSupIds, setSelectedSupIds] = useState<string[]>(
    dish.id === 'ojja-merguez' ? ['sup-fromage-ojja'] : []
  );
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  const toggleSupplement = (id: string) => {
    setSelectedSupIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const supPrice = (dish.supplements || [])
    .filter((s) => selectedSupIds.includes(s.id))
    .reduce((sum, s) => sum + s.price, 0);

  const totalLinePrice = (dish.price + supPrice) * quantity;

  const handleAdd = () => {
    addToCart(
      dish.id,
      quantity,
      dish.hasSpiceOption ? spiceLevel : undefined,
      selectedSupIds,
      note
    );
    setClientScreen('menu');
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-[calc(100vh-64px)] flex flex-col pb-28">
      {/* Grande photo 4:3 + bouton retour */}
      <header className="relative">
        <SafeImage
          src={dish.image}
          alt={dish.name[language]}
          className="w-full aspect-[4/3] object-cover bg-light-surface-container"
        />
        <button
          type="button"
          onClick={() => setClientScreen('menu')}
          aria-label={t.backToMenu}
          className={`absolute top-4 w-11 h-11 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant flex items-center justify-center shadow-sm cursor-pointer ${
            isRtl ? 'right-4' : 'left-4'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            {isRtl ? 'arrow_forward' : 'arrow_back'}
          </span>
        </button>
      </header>

      <main className="px-4 py-5 flex flex-col gap-6">
        {/* Titre, prix et allergènes */}
        <section className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              {dish.name[language]}
            </h1>
            <span className="font-mono text-mono-lg text-light-primary tabular-nums shrink-0">
              {formatPrice(dish.price, language)}
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            {dish.description[language]}
          </p>

          {(dish.badge || dish.allergens) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {dish.badge === 'spicy' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-body text-label-sm">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    local_fire_department
                  </span>
                  {t.badges.spicy}
                </span>
              )}
              {dish.allergens && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant font-body text-label-sm">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    info
                  </span>
                  {t.allergensLabel} {dish.allergens[language]}
                </span>
              )}
            </div>
          )}
        </section>

        {/* Options : Niveau d'épice */}
        {dish.hasSpiceOption && (
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-body text-title-md text-light-on-surface">{t.spiceLevelLabel}</h2>
              <span className="px-2 py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant font-body text-label-sm">
                {t.required}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['doux', 'moyen', 'fort'] as SpiceLevel[]).map((lvl) => {
                const selected = spiceLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSpiceLevel(lvl)}
                    className={`min-h-[44px] px-3 py-2 rounded-md font-body text-label-lg cursor-pointer transition-colors ${
                      selected
                        ? 'border-2 border-light-primary bg-light-surface-variant text-light-on-surface'
                        : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface'
                    }`}
                  >
                    {t.spiceOptions[lvl]}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Suppléments */}
        {dish.supplements && dish.supplements.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <h2 className="font-body text-title-md text-light-on-surface">
              {t.supplementsOptional}
            </h2>
            <div className="flex flex-col gap-2">
              {dish.supplements.map((sup) => {
                const checked = selectedSupIds.includes(sup.id);
                return (
                  <label
                    key={sup.id}
                    className="flex items-center justify-between min-h-[48px] px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSupplement(sup.id)}
                        className="w-5 h-5 rounded text-light-primary border-light-outline focus:ring-light-primary accent-light-primary"
                      />
                      <span className="font-body text-body-lg text-light-on-surface">
                        {sup.name[language]}
                      </span>
                    </div>
                    <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                      {sup.price > 0 ? `+${formatPrice(sup.price, language)}` : t.included}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        )}

        {/* Note pour la cuisine */}
        <section className="flex flex-col gap-1.5">
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-lg text-light-on-surface">{t.kitchenNote}</span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.kitchenNotePlaceholder}
              className="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-on-surface-variant/70 font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
            />
          </label>
        </section>
      </main>

      {/* Barre d'action fixe en bas : Sélecteur de quantité + Ajouter */}
      <footer
        className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full p-4 bg-light-surface border-t border-light-outline-variant flex items-center gap-3 z-30 ${
          mobileFrameMode ? 'max-w-[390px]' : 'max-w-3xl'
        }`}
      >
        <div className="inline-flex items-center gap-1 bg-light-surface-container border border-light-outline-variant rounded-md p-1">
          <button
            type="button"
            aria-label="Diminuer la quantité"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="w-10 h-10 rounded-sm bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              remove
            </span>
          </button>
          <span className="font-mono text-mono-md text-light-on-surface px-3 tabular-nums">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Augmenter la quantité"
            onClick={() => setQuantity((q) => q + 1)}
            className="w-10 h-10 rounded-sm bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="flex-1 min-h-[52px] px-4 py-3 rounded-md bg-light-primary text-light-on-primary flex items-center justify-between hover:bg-light-primary-container transition-colors cursor-pointer"
        >
          <span className="font-body text-label-lg">{t.add}</span>
          <span className="font-mono text-mono-md tabular-nums">
            {formatPrice(totalLinePrice, language)}
          </span>
        </button>
      </footer>
    </div>
  );
};
