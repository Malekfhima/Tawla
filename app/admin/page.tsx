import { createClient } from "@/lib/supabase/server";
import { getDailyStats } from "@/lib/services/stats";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

export const dynamic = "force-dynamic";

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export default async function AdminDashboardPage() {
  let stats = null;
  let error: string | null = null;

  try {
    const supabase = await createClient();
    stats = await getDailyStats(supabase);
  } catch (caught) {
    logServerError("page.admin.dashboard", caught);
    error = isAppError(caught)
      ? caught.messages.fr
      : "Impossible de charger les statistiques.";
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Tableau de bord</h1>
      <p className="text-sm text-stone-500">
        {stats ? `Aujourd'hui · ${stats.dayLabel}` : "Ventes du jour"}
      </p>

      {error || !stats ? (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error ?? "Statistiques indisponibles."}
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Ventes du jour"
              value={`${stats.salesTotal.toFixed(2)} ${stats.currency}`}
              hint={`${stats.orderCount} commande${stats.orderCount > 1 ? "s" : ""} hors annulations`}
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
              label="Plat le plus commandé"
              value={stats.topDishes[0]?.name ?? "—"}
              hint={
                stats.topDishes[0]
                  ? `${stats.topDishes[0].quantity} unités aujourd'hui`
                  : "Aucune vente aujourd'hui"
              }
            />
            <StatCard
              label="Annulations du jour"
              value={String(stats.cancellations.count)}
              hint={stats.cancellations.topReason ?? "Aucun motif enregistré"}
            />
          </div>

          <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="font-bold">Plats les plus commandés aujourd&apos;hui</h2>
            {stats.topDishes.length === 0 ? (
              <p className="mt-3 text-sm text-stone-500">Aucune donnée pour le moment.</p>
            ) : (
              <ol className="mt-4 space-y-2">
                {stats.topDishes.map((dish, index) => (
                  <li
                    key={dish.name}
                    className="flex items-center justify-between gap-3 rounded-lg bg-stone-50 px-3 py-2 text-sm"
                  >
                    <span>
                      <span className="me-2 font-bold text-stone-400">{index + 1}</span>
                      {dish.name}
                    </span>
                    <span className="font-semibold">{dish.quantity}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </div>
  );
}
