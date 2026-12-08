import { createClient } from "@/lib/supabase/server";
import { listCancellations } from "@/lib/services/journal";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

export const dynamic = "force-dynamic";

function reasonLabel(event: string): string {
  return event === "cancelled_by_staff" ? "Personnel" : "Client";
}

export default async function AdminCancellationsPage() {
  let cancellations = null;
  let error: string | null = null;

  try {
    const supabase = await createClient();
    cancellations = await listCancellations(supabase);
  } catch (caught) {
    logServerError("page.admin.cancellations", caught);
    error = isAppError(caught) ? caught.messages.fr : "Impossible de charger le journal.";
  }

  const byReason = new Map<string, number>();
  for (const cancellation of cancellations ?? []) {
    const key = cancellation.reason?.trim() || "Sans motif indiqué";
    byReason.set(key, (byReason.get(key) ?? 0) + 1);
  }
  const topReasons = [...byReason.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div>
      <h1 className="text-2xl font-bold">Journal des annulations</h1>
      <p className="text-sm text-stone-500">
        Chaque annulation est conservée avec son auteur et son motif, pour comprendre les pertes.
      </p>

      {error || !cancellations ? (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error ?? "Journal indisponible."}
        </p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Annulations récentes
              </p>
              <p className="mt-2 text-3xl font-bold">{cancellations.length}</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Motifs les plus fréquents
              </p>
              {topReasons.length === 0 ? (
                <p className="mt-2 text-sm text-stone-500">Aucune annulation.</p>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {topReasons.map(([reason, count]) => (
                    <li key={reason} className="flex justify-between gap-2">
                      <span className="truncate">{reason}</span>
                      <span className="font-semibold">{count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {cancellations.length === 0 ? (
            <p className="mt-8 rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">
              Aucune annulation enregistrée.
            </p>
          ) : (
            <div className="mt-6 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="px-4 py-2">Date</th>
                    <th className="px-4 py-2">Table</th>
                    <th className="px-4 py-2">Client</th>
                    <th className="px-4 py-2">Commande</th>
                    <th className="px-4 py-2">Auteur</th>
                    <th className="px-4 py-2">Motif</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {cancellations.map((cancellation) => (
                    <tr key={cancellation.id}>
                      <td className="px-4 py-2 text-xs text-stone-500">
                        {new Date(cancellation.createdAt).toLocaleString("fr-FR")}
                      </td>
                      <td className="px-4 py-2">{cancellation.tableNumber}</td>
                      <td className="px-4 py-2">{cancellation.personName}</td>
                      <td className="px-4 py-2">{cancellation.orderCode ?? "—"}</td>
                      <td className="px-4 py-2">{reasonLabel(cancellation.event)}</td>
                      <td className="px-4 py-2">
                        {cancellation.reason ?? (
                          <span className="text-stone-400">Non renseigné</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
