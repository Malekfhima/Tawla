import { createClient } from "@/lib/supabase/server";
import { listRecentRatings } from "@/lib/services/ratings";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

export const dynamic = "force-dynamic";

function stars(rating: number): string {
  return "★".repeat(rating) + "☆".repeat(5 - rating);
}

export default async function AdminRatingsPage() {
  let ratings = null;
  let error: string | null = null;

  try {
    const supabase = await createClient();
    ratings = await listRecentRatings(supabase);
  } catch (caught) {
    logServerError("page.admin.ratings", caught);
    error = isAppError(caught) ? caught.messages.fr : "Impossible de charger les avis.";
  }

  const low = ratings?.filter((rating) => rating.rating <= 3) ?? [];
  const average =
    ratings && ratings.length > 0
      ? Math.round((ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length) * 10) /
        10
      : null;

  return (
    <div>
      <h1 className="text-2xl font-bold">Avis des clients</h1>
      <p className="text-sm text-stone-500">
        Une note par commande. Les notes de 3 ou moins restent privées : elles servent au gérant et
        ne sont jamais publiées.
      </p>

      {error || !ratings ? (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error ?? "Avis indisponibles."}
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Note moyenne
              </p>
              <p className="mt-2 text-3xl font-bold">{average ?? "—"}</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Avis reçus
              </p>
              <p className="mt-2 text-3xl font-bold">{ratings.length}</p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                À traiter (≤ 3)
              </p>
              <p className="mt-2 text-3xl font-bold text-amber-900">{low.length}</p>
            </div>
          </div>

          {low.length > 0 && (
            <section className="mt-8">
              <h2 className="font-bold text-amber-900">Messages privés à traiter</h2>
              <ul className="mt-3 space-y-3">
                {low.map((rating) => (
                  <li
                    key={rating.id}
                    className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm"
                  >
                    <p className="font-semibold">
                      {stars(rating.rating)} · Table {rating.tableNumber} · {rating.personName}
                      {rating.orderCode ? ` · ${rating.orderCode}` : ""}
                    </p>
                    {rating.comment ? (
                      <p className="mt-1 whitespace-pre-line text-stone-800">{rating.comment}</p>
                    ) : (
                      <p className="mt-1 text-stone-500">Aucun commentaire.</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-8">
            <h2 className="font-bold">Tous les avis</h2>
            {ratings.length === 0 ? (
              <p className="mt-3 text-sm text-stone-500">Aucun avis pour le moment.</p>
            ) : (
              <ul className="mt-3 divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white">
                {ratings.map((rating) => (
                  <li key={rating.id} className="px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">
                        {stars(rating.rating)} · Table {rating.tableNumber} · {rating.personName}
                      </span>
                      <span className="text-xs text-stone-500">
                        {new Date(rating.createdAt).toLocaleString("fr-FR")}
                        {rating.orderCode ? ` · ${rating.orderCode}` : ""}
                      </span>
                    </div>
                    {rating.comment && <p className="mt-1 text-stone-700">{rating.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
