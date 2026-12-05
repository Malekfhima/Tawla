import React from 'react';
import { TawlaProvider, useTawla } from './context/TawlaContext';
import { ClientWelcome } from './components/client/ClientWelcome';
import { ClientMenu } from './components/client/ClientMenu';
import { ClientDishDetail } from './components/client/ClientDishDetail';
import { ClientCart } from './components/client/ClientCart';
import { ClientTracking } from './components/client/ClientTracking';
import { ClientTableView } from './components/client/ClientTableView';
import { ClientSpecialStates } from './components/client/ClientSpecialStates';
import { ClientFlowDiagram } from './components/client/ClientFlowDiagram';
import { KitchenBoard } from './components/kitchen/KitchenBoard';
import { KitchenHistory } from './components/kitchen/KitchenHistory';
import { AdminSidebar } from './components/admin/AdminSidebar';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminMenuManager } from './components/admin/AdminMenuManager';
import { AdminQrGenerator } from './components/admin/AdminQrGenerator';
import { ClientScreen, Workspace } from './types';

const CLIENT_TABS: { id: ClientScreen; label: string }[] = [
  { id: 'welcome', label: '1. Accueil' },
  { id: 'menu', label: '2. Menu' },
  { id: 'detail', label: '3. Plat' },
  { id: 'cart', label: '4. Panier' },
  { id: 'tracking', label: '5. Suivi' },
  { id: 'table', label: '6. Ma Table' },
  { id: 'specials', label: '7. États' },
  { id: 'flow', label: 'Flux 60s' },
];

const TawlaShell: React.FC = () => {
  const {
    workspace,
    setWorkspace,
    clientScreen,
    setClientScreen,
    kitchenView,
    adminTab,
    orders,
    cartCount,
    mobileFrameMode,
    setMobileFrameMode,
  } = useTawla();

  const activeKitchenCount = orders.filter(
    (o) => o.status === 'new' || o.status === 'preparing'
  ).length;

  const renderClientView = () => {
    if (clientScreen === 'flow') {
      return <ClientFlowDiagram />;
    }

    return (
      <div
        className={`mx-auto bg-light-surface min-h-[calc(100vh-56px)] ${
          mobileFrameMode
            ? 'max-w-[390px] sm:border-x sm:border-light-outline-variant/60 sm:shadow-sm'
            : 'max-w-3xl sm:border-x sm:border-light-outline-variant/60'
        }`}
      >
        {clientScreen === 'welcome' && <ClientWelcome />}
        {clientScreen === 'menu' && <ClientMenu />}
        {clientScreen === 'detail' && <ClientDishDetail />}
        {clientScreen === 'cart' && <ClientCart />}
        {clientScreen === 'tracking' && <ClientTracking />}
        {clientScreen === 'table' && <ClientTableView />}
        {clientScreen === 'specials' && <ClientSpecialStates />}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body">
      {/* Barre supérieure unifiée pour basculer entre Client, Cuisine KDS et Admin */}
      <header className="sticky top-0 z-40 bg-light-inverse-surface text-light-inverse-on-surface border-b border-light-outline-variant/40 px-4 h-14 flex items-center justify-between gap-4 no-print">
        <button
          type="button"
          onClick={() => {
            setWorkspace('client');
            setClientScreen('welcome');
          }}
          className="font-headline text-title-lg text-light-inverse-on-surface whitespace-nowrap shrink-0 cursor-pointer"
        >
          Tawla
        </button>

        <nav aria-label="Espaces Tawla" className="flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'client', label: 'Client QR', badge: cartCount > 0 ? cartCount : null },
              {
                id: 'kitchen',
                label: 'Cuisine KDS',
                badge: activeKitchenCount > 0 ? activeKitchenCount : null,
              },
              { id: 'admin', label: 'Admin', badge: null },
            ] as { id: Workspace; label: string; badge: number | null }[]
          ).map((ws) => {
            const active = workspace === ws.id;
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => setWorkspace(ws.id)}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full font-body text-label-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-inverse-on-surface/80 hover:text-light-inverse-on-surface hover:bg-white/10'
                }`}
              >
                <span>{ws.label}</span>
                {ws.badge !== null && (
                  <span className="px-1.5 py-0.2 rounded-full bg-light-surface-container-lowest text-light-on-surface font-mono text-[11px] tabular-nums">
                    {ws.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2 shrink-0">
          {workspace === 'client' && clientScreen !== 'flow' && (
            <button
              type="button"
              onClick={() => setMobileFrameMode(!mobileFrameMode)}
              className="min-h-[34px] px-3 rounded-md border border-white/20 text-light-inverse-on-surface font-body text-label-sm whitespace-nowrap cursor-pointer hover:bg-white/10"
            >
              {mobileFrameMode ? 'Vue 390px' : 'Vue Large'}
            </button>
          )}
        </div>
      </header>

      {/* Sous-navigation rapide pour explorer les 8 écrans Client */}
      {workspace === 'client' && (
        <div className="bg-light-surface-container-low border-b border-light-outline-variant px-4 py-2 flex items-center justify-center gap-1.5 overflow-x-auto no-print">
          {CLIENT_TABS.map((tab) => {
            const active = clientScreen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setClientScreen(tab.id)}
                className={`min-h-[32px] px-3 py-1 rounded-full font-body text-label-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Contenu principal selon l'espace actif */}
      {workspace === 'client' && (
        <div className="bg-light-surface-container-low/50 min-h-[calc(100vh-56px)]">
          {renderClientView()}
        </div>
      )}

      {workspace === 'kitchen' &&
        (kitchenView === 'board' ? <KitchenBoard /> : <KitchenHistory />)}

      {workspace === 'admin' && (
        <div className="min-h-[calc(100vh-56px)] flex flex-col lg:flex-row">
          <AdminSidebar />
          {adminTab === 'dashboard' && <AdminDashboard />}
          {adminTab === 'menu' && <AdminMenuManager />}
          {adminTab === 'qr' && <AdminQrGenerator />}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <TawlaProvider>
      <TawlaShell />
    </TawlaProvider>
  );
}
