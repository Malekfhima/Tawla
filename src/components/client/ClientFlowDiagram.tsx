import React from 'react';
import { useTawla } from '../../context/TawlaContext';

export const ClientFlowDiagram: React.FC = () => {
  const { setClientScreen } = useTawla();

  return (
    <div className="p-6">
      <section className="max-w-[920px] mx-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-6 shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-light-outline-variant">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Flux client complet — Moins de 60 s et 4 écrans
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Parcours optimisé à une main depuis le scan du QR code sur la table jusqu&apos;à l&apos;envoi en cuisine.
            </p>
          </div>
          <span className="px-3.5 py-1.5 rounded-full bg-success-container text-on-success-container font-mono text-label-sm tabular-nums">
            &lt; 60 sec
          </span>
        </header>

        {/* 4 étapes principales cliquables */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          <button
            type="button"
            onClick={() => setClientScreen('welcome')}
            className="text-left bg-light-surface-container-low hover:border-light-primary border border-light-outline-variant rounded-md p-4 flex flex-col gap-2 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between w-full">
              <span className="px-2.5 py-0.5 rounded-full bg-light-primary text-light-on-primary font-mono text-label-sm tabular-nums">
                1 · 8s
              </span>
              <span className="material-symbols-outlined text-light-primary text-[22px]" aria-hidden="true">
                qr_code_scanner
              </span>
            </div>
            <h2 className="font-body text-title-md text-light-on-surface">Scan &amp; Accueil</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Table N détectée, choix FR/AR/EN, saisie prénom, bouton « Voir le menu ».
            </p>
          </button>

          <button
            type="button"
            onClick={() => setClientScreen('menu')}
            className="text-left bg-light-surface-container-low hover:border-light-primary border border-light-outline-variant rounded-md p-4 flex flex-col gap-2 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between w-full">
              <span className="px-2.5 py-0.5 rounded-full bg-light-primary text-light-on-primary font-mono text-label-sm tabular-nums">
                2 · 25s
              </span>
              <span className="material-symbols-outlined text-light-primary text-[22px]" aria-hidden="true">
                restaurant_menu
              </span>
            </div>
            <h2 className="font-body text-title-md text-light-on-surface">Menu &amp; Ajout « + »</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Catégories collantes, recherche, ajout direct au pouce ou fiche détail plat.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setClientScreen('cart')}
            className="text-left bg-light-surface-container-low hover:border-light-primary border border-light-outline-variant rounded-md p-4 flex flex-col gap-2 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between w-full">
              <span className="px-2.5 py-0.5 rounded-full bg-light-primary text-light-on-primary font-mono text-label-sm tabular-nums">
                3 · 12s
              </span>
              <span className="material-symbols-outlined text-light-primary text-[22px]" aria-hidden="true">
                shopping_bag
              </span>
            </div>
            <h2 className="font-body text-title-md text-light-on-surface">Panier &amp; Envoi</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Vérification des lignes, note optionnelle, bouton « Envoyer la commande ».
            </p>
          </button>

          <button
            type="button"
            onClick={() => setClientScreen('tracking')}
            className="text-left bg-success-container border border-success rounded-md p-4 flex flex-col gap-2 cursor-pointer hover:opacity-95 transition-opacity"
          >
            <div className="flex items-center justify-between w-full">
              <span className="px-2.5 py-0.5 rounded-full bg-success text-on-success font-mono text-label-sm tabular-nums">
                4 · Direct
              </span>
              <span className="material-symbols-outlined text-on-success-container text-[22px]" aria-hidden="true">
                task_alt
              </span>
            </div>
            <h2 className="font-body text-title-md text-on-success-container">
              Suivi &amp; Ma Table
            </h2>
            <p className="font-body text-body-md text-on-success-container">
              Statut en direct (Reçue → En préparation → Servie) + vue partagée de la table.
            </p>
          </button>
        </div>

        {/* Branches & états spéciaux */}
        <footer className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-light-secondary text-[20px]" aria-hidden="true">
              alt_route
            </span>
            <span className="font-body text-label-lg text-light-on-surface">
              Branches gérées :
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              'Plat en rupture',
              'Hors connexion (panier local)',
              "Erreur d'envoi + relance",
              'QR invalide / Fermé',
            ].map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => setClientScreen('specials')}
                className="px-3 py-1 rounded-full bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-sm text-light-on-surface hover:border-light-primary cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
        </footer>
      </section>
    </div>
  );
};
