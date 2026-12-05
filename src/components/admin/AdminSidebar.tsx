import React from 'react';
import { useTawla } from '../../context/TawlaContext';
import { TAWLA_LOGO_URL } from '../../data/initialData';
import { SafeImage } from '../SafeImage';
import { AdminTab } from '../../types';

export const AdminSidebar: React.FC = () => {
  const { adminTab, setAdminTab, isRestaurantOpen, setIsRestaurantOpen, tables } = useTawla();

  const navItems: { id: AdminTab; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: 'dashboard' },
    { id: 'menu', label: 'Gestion du menu', icon: 'restaurant_menu' },
    { id: 'qr', label: 'QR Codes & Tables', icon: 'qr_code_2' },
  ];

  return (
    <>
      {/* Barre latérale Desktop */}
      <aside className="hidden lg:flex w-60 shrink-0 min-h-[calc(100vh-56px)] bg-light-surface-container-low border-r border-light-outline-variant p-5 flex-col justify-between no-print">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <SafeImage
              src={TAWLA_LOGO_URL}
              alt="Tawla"
              className="w-10 h-10 rounded-md object-cover border border-light-outline-variant"
              fallbackIcon="coffee"
            />
            <div>
              <span className="font-headline text-title-lg text-light-on-surface block leading-tight">
                Tawla
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Admin · M&apos;saken
              </span>
            </div>
          </div>

          <nav aria-label="Navigation administration" className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const active = adminTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setAdminTab(item.id)}
                  className={`flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-md font-body text-label-lg cursor-pointer transition-colors text-left ${
                    active
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {item.icon}
                  </span>
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setIsRestaurantOpen(!isRestaurantOpen)}
          title="Cliquer pour ouvrir ou fermer la salle"
          className="p-3.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex items-center gap-2.5 cursor-pointer hover:border-light-primary transition-colors text-left"
        >
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isRestaurantOpen ? 'bg-success' : 'bg-light-error'
            }`}
          />
          <span className="font-body text-label-sm text-light-on-surface">
            {isRestaurantOpen
              ? `Salle ouverte · ${tables.length} tables`
              : 'Cuisine fermée'}
          </span>
        </button>
      </aside>

      {/* Navigation mobile/tablette (<lg) */}
      <div className="lg:hidden w-full bg-light-surface-container-low border-b border-light-outline-variant px-4 py-2.5 flex items-center gap-2 overflow-x-auto no-print">
        {navItems.map((item) => {
          const active = adminTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setAdminTab(item.id)}
              className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-full font-body text-label-sm shrink-0 cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {item.icon}
              </span>
              {item.label}
            </button>
          );
        })}
      </div>
    </>
  );
};
