import React, { useState } from 'react';
import { useTawla } from '../../context/TawlaContext';
import { formatPrice } from '../../data/initialData';

const HOURLY_BARS = [
  { hour: '10h', heightCls: 'h-12', orders: 6, amount: 142.0, active: false },
  { hour: '12h', heightCls: 'h-32', orders: 14, amount: 348.5, active: true },
  { hour: '14h', heightCls: 'h-40', orders: 18, amount: 421.0, active: true },
  { hour: '16h', heightCls: 'h-20', orders: 9, amount: 185.0, active: false },
  { hour: '18h', heightCls: 'h-36', orders: 16, amount: 386.0, active: true },
  { hour: '20h', heightCls: 'h-44', orders: 21, amount: 512.0, active: true },
];

export const AdminDashboard: React.FC = () => {
  const { orders, dishes } = useTawla();
  const [hoveredHour, setHoveredHour] = useState<string | null>(null);

  // Baseline daily revenue (1 311,300 DT) + live orders in store
  const ordersSum = orders.reduce((s, o) => s + o.total, 0);
  const dailySales = 1311.3 + ordersSum;
  const totalOrdersCount = 56 + orders.length;

  const avgBasket = orders.length > 0 ? (dailySales / totalOrdersCount) * 1.98 : 46.3;

  const topDishes = [...dishes]
    .sort((a, b) => b.orderCount - a.orderCount)
    .slice(0, 4);

  return (
    <main className="flex-1 p-6 lg:p-8 max-w-[1040px] flex flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Tableau de bord
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Activité en direct — Aujourd&apos;hui
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant font-body text-label-sm text-light-on-surface-variant">
          Mise à jour temps réel
        </span>
      </header>

      {/* 3 cartes métriques clés */}
      <section
        aria-label="Indicateurs du jour"
        className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch"
      >
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-body text-label-lg text-light-on-surface-variant">
              Ventes du jour
            </span>
            <span className="material-symbols-outlined text-light-primary text-[22px]" aria-hidden="true">
              payments
            </span>
          </div>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {formatPrice(dailySales, 'fr').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}
          </p>
          <p className="font-body text-body-md text-success tabular-nums">
            +14% vs hier · {totalOrdersCount} commandes
          </p>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-body text-label-lg text-light-on-surface-variant">
              Temps moyen cuisine
            </span>
            <span className="material-symbols-outlined text-light-secondary text-[22px]" aria-hidden="true">
              timer
            </span>
          </div>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            11 min 20 s
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Objectif : &lt; 15 min
          </p>
        </article>

        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-body text-label-lg text-light-on-surface-variant">
              Panier moyen / table
            </span>
            <span className="material-symbols-outlined text-light-primary text-[22px]" aria-hidden="true">
              table_restaurant
            </span>
          </div>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {formatPrice(avgBasket, 'fr')}
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant">
            3,2 articles en moyenne
          </p>
        </article>
      </section>

      {/* Graphique simple + Top plats */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Ventes par tranche horaire */}
        <article className="col-span-1 lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col justify-between gap-6 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Commandes par heure
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Pics entre 13h et 20h
              </p>
            </div>
            {hoveredHour && (
              <span className="font-mono text-label-sm text-light-primary tabular-nums">
                {hoveredHour}
              </span>
            )}
          </div>
          <div className="grid grid-cols-6 gap-4 items-end h-44 pt-4">
            {HOURLY_BARS.map((bar) => (
              <button
                key={bar.hour}
                type="button"
                onMouseEnter={() =>
                  setHoveredHour(`${bar.hour} · ${bar.orders} cmd · ${formatPrice(bar.amount, 'fr')}`)
                }
                onMouseLeave={() => setHoveredHour(null)}
                onFocus={() =>
                  setHoveredHour(`${bar.hour} · ${bar.orders} cmd · ${formatPrice(bar.amount, 'fr')}`)
                }
                className="flex flex-col items-center gap-2 cursor-pointer group"
              >
                <div
                  className={`w-full rounded-t-md transition-opacity group-hover:opacity-85 ${
                    bar.heightCls
                  } ${bar.active ? 'bg-light-primary' : 'bg-light-surface-variant'}`}
                />
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  {bar.hour}
                </span>
              </button>
            ))}
          </div>
        </article>

        {/* Plats les plus commandés */}
        <article className="col-span-1 lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4 shadow-sm">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Plats les plus commandés
          </h2>
          <ol className="flex flex-col gap-3">
            {topDishes.map((dish, idx) => (
              <li
                key={dish.id}
                className={`flex items-center justify-between gap-2 ${
                  idx < topDishes.length - 1 ? 'pb-2.5 border-b border-light-outline-variant' : ''
                }`}
              >
                <span className="font-body text-body-lg text-light-on-surface truncate">
                  {idx + 1}. {dish.name.fr}
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">
                  {dish.orderCount}
                </span>
              </li>
            ))}
          </ol>
        </article>
      </section>
    </main>
  );
};
