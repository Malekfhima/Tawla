import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getDailyStats } from "@/lib/services/stats";
import { listRecentRatings } from "@/lib/services/ratings";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import type { RatingView } from "@/lib/services/ratings";

export const dynamic = "force-dynamic";

function StatCard({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`tawla-card p-5 ${
        accent ? "border-transparent bg-brand-700 text-white" : ""
      }`}
    >
      <p
        className={`text-xs font-semibold uppercase tracking-wider ${
          accent ? "text-brand-100" : "text-ink-soft"
        }`}
      >
        {label}
      </p>
      <p className={`mt-2 text-3xl font-bold tracking-tight ${accent ? "text-white" : ""}`}>
        {value}
      </p>
      {hint && (
        <p className={`mt-1 text-xs ${accent ? "text-brand-100" : "text-ink-soft"}`}>{hint}</p>
      )}
    </div>
  );
}

const QUICK_LINKS = [
  { href: "/staff/serveur/addition", label: "Caisse & paiements", hint: "Encaisser les tables (espèces ou carte)" },
  { href: "/admin/menu", label: "Gérer la carte", hint: "Plats, prix, photos, allergènes" },
  { href: "/admin/tables", label: "Tables & QR", hint: "Créer une table, régénérer un jeton" },
  { href: "/admin/qr", label: "Imprimer les chevalets", hint: "Format A6 prêt à découper" },
  { href: "/admin/avis", label: "Avis clients", hint: "Notes et commentaires" },
  { href: "/admin/annulations", label: "Annulations", hint: "Journal et motifs" },
  { href: "/admin/reglages", label: "Réglages", hint: "Attente, fidélité, rétention" },
];

export default async function AdminDashboardPage() {
  let stats = null;
  let ratings: RatingView[] = [];
  let error: string | null = null;

  try {
    const supabase = await createClient();
    stats = await getDailyStats(supabase);
    // Ratings are optional: a failing query never hides the sales figures.
    ratings = await listRecentRatings(supabase, 100).catch(() => []);
  } catch (caught) {
    logServerError("page.admin.dashboard", caught);
    error = isAppError(caught) ? caught.messages.fr : "Impossible de charger les statistiques.";
  }

  const averageBasket =
    stats && stats.orderCount > 0 ? stats.salesTotal / stats.orderCount : null;
  const ratingsAverage =
    ratings.length > 0
      ? ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length
      : null;
  const maxDishQuantity = stats?.topDishes[0]?.quantity ?? 0;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="tawla-eyebrow">Administration</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Tableau de bord</h1>
          <p className="text-sm text-ink-soft">
            {stats ? `Aujourd'hui · ${stats.dayLabel}` : "Ventes du jour"}
          </p>
        </div>
        <Link href="/admin/qr" className="tawla-btn tawla-btn-secondary">
          Imprimer les QR codes
        </Link>
      </div>

      {error || !stats ? (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error ?? "Statistiques indisponibles."}
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              accent
              label="Ventes du jour"
              value={`${stats.salesTotal.toFixed(2)} ${stats.currency}`}
              hint={`${stats.orderCount} commande${stats.orderCount > 1 ? "s" : ""} hors annulations`}
            />
            <StatCard
              label="Panier moyen"
              value={
                averageBasket === null
                  ? "—"
                  : `${averageBasket.toFixed(2)} ${stats.currency}`
              }
              hint="Ventes du jour ÷ commandes"
            />
            <StatCard
              label="Temps moyen de préparation"
              value={
                stats.averagePreparationMinutes === null
                  ? "—"
                  : `${stats.averagePreparationMinutes.toFixed(1)} min`
              }
              hint="De l'envoi au statut « prête »"
            />
            <StatCard
              label="Annulations du jour"
              value={String(stats.cancellations.count)}
              hint={stats.cancellations.topReason ?? "Aucun motif enregistré"}
            />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <StatCard
              label="Note moyenne des clients"
              value={ratingsAverage === null ? "—" : `${ratingsAverage.toFixed(1)} / 5`}
              hint={
                ratings.length === 0
                  ? "Aucune évaluation pour le moment"
                  : `Sur les ${ratings.length} dernier${ratings.length > 1 ? "s" : ""} avis`
              }
            />
            <StatCard
              label="Plat le plus commandé"
              value={stats.topDishes[0]?.name ?? "—"}
              hint={
                stats.topDishes[0]
                  ? `${stats.topDishes[0].quantity} unité${stats.topDishes[0].quantity > 1 ? "s" : ""} aujourd'hui`
                  : "Aucune vente aujourd'hui"
              }
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <section className="tawla-card p-5 lg:col-span-2">
              <h2 className="font-bold">Plats les plus commandés aujourd&apos;hui</h2>
              {stats.topDishes.length === 0 ? (
                <p className="mt-3 text-sm text-ink-soft">Aucune donnée pour le moment.</p>
              ) : (
                <ol className="mt-4 space-y-3">
                  {stats.topDishes.map((dish, index) => {
                    const width =
                      maxDishQuantity > 0
                        ? Math.max(6, Math.round((dish.quantity / maxDishQuantity) * 100))
                        : 0;
                    return (
                      <li key={dish.name}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate">
                            <span className="me-2 font-bold text-brand-500">{index + 1}</span>
                            {dish.name}
                          </span>
                          <span className="shrink-0 font-semibold">{dish.quantity}</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream-100">
                          <div
                            className="h-full rounded-full bg-brand-500"
                            style={{ width: `${width}%` }}
                            aria-hidden="true"
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            <section className="tawla-card p-5">
              <h2 className="font-bold">Accès rapides</h2>
              <ul className="mt-3 space-y-2">
                {QUICK_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="block rounded-xl border border-cream-200 px-3 py-2.5 transition hover:border-brand-300 hover:bg-brand-50"
                    >
                      <span className="block text-sm font-semibold">{link.label}</span>
                      <span className="block text-xs text-ink-soft">{link.hint}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
