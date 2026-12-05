import React, { useState } from 'react';
import { useTawla } from '../../context/TawlaContext';
import { DISH_IMAGES, formatPrice } from '../../data/initialData';
import { SafeImage } from '../SafeImage';
import { Dish, DishCategory } from '../../types';

const CATEGORY_LABELS: Record<DishCategory, string> = {
  entrees: 'Entrées',
  plats: 'Plats',
  cafes: 'Cafés & Thés',
  desserts: 'Desserts',
};

export const AdminMenuManager: React.FC = () => {
  const { dishes, setDishAvailability, moveDishOrder, addDish, updateDish } = useTawla();

  const [filterCat, setFilterCat] = useState<'all' | DishCategory>('all');
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [formFr, setFormFr] = useState('');
  const [formAr, setFormAr] = useState('');
  const [formEn, setFormEn] = useState('');
  const [formDescFr, setFormDescFr] = useState('');
  const [formPrice, setFormPrice] = useState('12.000');
  const [formCat, setFormCat] = useState<DishCategory>('plats');
  const [formImg, setFormImg] = useState<string>(DISH_IMAGES.ojja);

  const openAddModal = () => {
    setEditingDish(null);
    setFormFr('');
    setFormAr('');
    setFormEn('');
    setFormDescFr('');
    setFormPrice('12.000');
    setFormCat('plats');
    setFormImg(DISH_IMAGES.ojja);
    setIsAdding(true);
  };

  const openEditModal = (dish: Dish) => {
    setIsAdding(false);
    setEditingDish(dish);
    setFormFr(dish.name.fr);
    setFormAr(dish.name.ar);
    setFormEn(dish.name.en);
    setFormDescFr(dish.description.fr);
    setFormPrice(dish.price.toFixed(3));
    setFormCat(dish.category);
    setFormImg(dish.image);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(0.5, parseFloat(formPrice.replace(',', '.')) || 10);
    if (isAdding) {
      addDish({
        category: formCat,
        name: {
          fr: formFr.trim() || 'Nouveau plat',
          ar: formAr.trim() || formFr.trim() || 'طبق جديد',
          en: formEn.trim() || formFr.trim() || 'New dish',
        },
        description: {
          fr: formDescFr.trim() || 'Préparation maison Tawla.',
          ar: formDescFr.trim() || 'تحضير منزلي طاولة.',
          en: formDescFr.trim() || 'House-made Tawla specialty.',
        },
        price: numericPrice,
        image: formImg,
        availability: 'available',
      });
      setIsAdding(false);
    } else if (editingDish) {
      updateDish(editingDish.id, {
        category: formCat,
        name: {
          fr: formFr.trim() || editingDish.name.fr,
          ar: formAr.trim() || editingDish.name.ar,
          en: formEn.trim() || editingDish.name.en,
        },
        description: {
          ...editingDish.description,
          fr: formDescFr.trim() || editingDish.description.fr,
        },
        price: numericPrice,
        image: formImg,
      });
      setEditingDish(null);
    }
  };

  const filteredDishes = dishes.filter(
    (d) => filterCat === 'all' || d.category === filterCat
  );

  const countByCat = (cat: 'all' | DishCategory) =>
    cat === 'all' ? dishes.length : dishes.filter((d) => d.category === cat).length;

  return (
    <main className="flex-1 p-6 lg:p-8 max-w-[1040px] flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Gestion du menu
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Réordonnez les lignes · Modifications visibles en direct sur les tables
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          Ajouter un plat
        </button>
      </header>

      {/* Filtres catégories */}
      <div className="flex items-center justify-between gap-4 overflow-x-auto pb-1">
        <div role="tablist" className="flex items-center gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={filterCat === 'all'}
            onClick={() => setFilterCat('all')}
            className={`min-h-[44px] px-4 py-2 rounded-full font-body text-label-lg shrink-0 cursor-pointer ${
              filterCat === 'all'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface'
            }`}
          >
            Tous ({countByCat('all')})
          </button>
          {(['entrees', 'plats', 'cafes', 'desserts'] as DishCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={filterCat === cat}
              onClick={() => setFilterCat(cat)}
              className={`min-h-[44px] px-4 py-2 rounded-full font-body text-label-lg shrink-0 cursor-pointer ${
                filterCat === cat
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface'
              }`}
            >
              {CATEGORY_LABELS[cat]} ({countByCat(cat)})
            </button>
          ))}
        </div>
      </div>

      {/* Tableau de gestion des plats */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-x-auto shadow-sm">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              <th className="py-3.5 px-4 font-body text-label-lg text-light-on-surface-variant w-20">
                Ordre
              </th>
              <th className="py-3.5 px-4 font-body text-label-lg text-light-on-surface-variant">
                Plat (FR / AR)
              </th>
              <th className="py-3.5 px-4 font-body text-label-lg text-light-on-surface-variant">
                Prix
              </th>
              <th className="py-3.5 px-4 font-body text-label-lg text-light-on-surface-variant">
                Disponibilité
              </th>
              <th className="py-3.5 px-4 font-body text-label-lg text-light-on-surface-variant text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {filteredDishes.map((dish) => {
              const isOut = dish.availability === 'out_of_stock';
              const isHidden = dish.availability === 'hidden';
              return (
                <tr
                  key={dish.id}
                  className={isOut || isHidden ? 'bg-light-surface-container-low/60' : ''}
                >
                  <td className="py-3.5 px-4 text-light-on-surface-variant">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveDishOrder(dish.id, 'up')}
                        aria-label={`Monter ${dish.name.fr}`}
                        className="w-7 h-7 rounded hover:bg-light-surface-container flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          arrow_upward
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => moveDishOrder(dish.id, 'down')}
                        aria-label={`Descendre ${dish.name.fr}`}
                        className="w-7 h-7 rounded hover:bg-light-surface-container flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          arrow_downward
                        </span>
                      </button>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div
                      className={`flex items-center gap-3 ${
                        isOut || isHidden ? 'opacity-75' : ''
                      }`}
                    >
                      <SafeImage
                        src={dish.image}
                        alt={dish.name.fr}
                        className={`w-14 aspect-[4/3] rounded-sm object-cover bg-light-surface-container shrink-0 ${
                          isOut || isHidden ? 'grayscale' : ''
                        }`}
                      />
                      <div>
                        <p className="font-body text-title-md text-light-on-surface">
                          {dish.name.fr}
                        </p>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {dish.name.ar} · {CATEGORY_LABELS[dish.category]}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-mono-md text-light-on-surface tabular-nums whitespace-nowrap">
                    {formatPrice(dish.price, 'fr')}
                  </td>
                  <td className="py-3.5 px-4">
                    {dish.availability === 'available' && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-body text-label-sm whitespace-nowrap">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          check_circle
                        </span>
                        Disponible
                      </span>
                    )}
                    {dish.availability === 'out_of_stock' && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container font-body text-label-sm whitespace-nowrap">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          block
                        </span>
                        En rupture
                      </span>
                    )}
                    {dish.availability === 'hidden' && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant font-body text-label-sm whitespace-nowrap">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          visibility_off
                        </span>
                        Masqué
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      {dish.availability === 'available' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(dish)}
                            className="min-h-[36px] px-3 rounded-sm border border-light-outline-variant text-light-on-surface font-body text-label-sm cursor-pointer hover:bg-light-surface-container"
                          >
                            Modifier
                          </button>
                          <button
                            type="button"
                            onClick={() => setDishAvailability(dish.id, 'out_of_stock')}
                            className="min-h-[36px] px-3 rounded-sm bg-light-error-container text-light-on-error-container font-body text-label-sm cursor-pointer hover:opacity-90"
                          >
                            Rupture
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setDishAvailability(
                                dish.id,
                                dish.availability === 'hidden' ? 'out_of_stock' : 'hidden'
                              )
                            }
                            className="min-h-[36px] px-3 rounded-sm border border-light-outline-variant text-light-on-surface font-body text-label-sm cursor-pointer hover:bg-light-surface-container"
                          >
                            {dish.availability === 'hidden' ? 'Afficher' : 'Masquer'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDishAvailability(dish.id, 'available')}
                            className="min-h-[36px] px-3 rounded-sm bg-success text-on-success font-body text-label-sm cursor-pointer hover:opacity-90"
                          >
                            Réactiver
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Modal Ajouter / Modifier un plat */}
      {(isAdding || editingDish) && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveModal}
            className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4 shadow-lg"
          >
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                {isAdding ? 'Ajouter un plat' : `Modifier · ${editingDish?.name.fr}`}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingDish(null);
                }}
                aria-label="Fermer"
                className="w-9 h-9 rounded-full hover:bg-light-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-body text-label-sm text-light-on-surface">Nom (FR)</span>
                <input
                  required
                  type="text"
                  value={formFr}
                  onChange={(e) => setFormFr(e.target.value)}
                  placeholder="Ex. Couscous Poulpe"
                  className="min-h-[42px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-body text-label-sm text-light-on-surface">Nom (AR)</span>
                <input
                  dir="rtl"
                  type="text"
                  value={formAr}
                  onChange={(e) => setFormAr(e.target.value)}
                  placeholder="مثال: كسكسي بالقرنيط"
                  className="min-h-[42px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-body text-label-sm text-light-on-surface">Catégorie</span>
                <select
                  value={formCat}
                  onChange={(e) => setFormCat(e.target.value as DishCategory)}
                  className="min-h-[42px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md"
                >
                  <option value="entrees">Entrées</option>
                  <option value="plats">Plats</option>
                  <option value="cafes">Cafés &amp; Thés</option>
                  <option value="desserts">Desserts</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-body text-label-sm text-light-on-surface">Prix (DT)</span>
                <input
                  required
                  type="text"
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value)}
                  className="min-h-[42px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md tabular-nums"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-body text-label-sm text-light-on-surface">
                Description courte
              </span>
              <textarea
                rows={2}
                value={formDescFr}
                onChange={(e) => setFormDescFr(e.target.value)}
                className="px-3 py-2 rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-body text-label-sm text-light-on-surface">Photo</span>
              <select
                value={formImg}
                onChange={(e) => setFormImg(e.target.value)}
                className="min-h-[42px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md"
              >
                <option value={DISH_IMAGES.brik}>Brik à l&apos;œuf</option>
                <option value={DISH_IMAGES.mechouia}>Salade Méchouia</option>
                <option value={DISH_IMAGES.couscous}>Couscous Royal</option>
                <option value={DISH_IMAGES.ojja}>Ojja Merguez</option>
                <option value={DISH_IMAGES.cafe}>Café Turc</option>
                <option value={DISH_IMAGES.makroudh}>Makroudh</option>
              </select>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingDish(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-md border border-light-outline-variant font-body text-label-lg cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-md bg-light-primary text-light-on-primary font-body text-label-lg cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};
