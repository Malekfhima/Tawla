import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listTables } from "@/lib/services/tables";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import { ActionForm } from "@/components/admin/ActionForm";
import {
  createTableAction,
  regenerateTableTokenAction,
} from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminTablesPage() {
  let tables = null;
  let error: string | null = null;

  try {
    const supabase = await createClient();
    tables = await listTables(supabase);
  } catch (caught) {
    logServerError("page.admin.tables", caught);
    error = isAppError(caught) ? caught.messages.fr : "Impossible de charger les tables.";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Tables & QR codes</h1>
        <p className="text-sm text-stone-500">
          Régénérer un jeton invalide immédiatement l&apos;ancien QR code imprimé.
        </p>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-bold">Nouvelle table</h2>
        <ActionForm
          action={createTableAction}
          submitLabel="Créer la table"
          successMessage="Table créée."
          className="mt-3 flex flex-wrap items-end gap-3"
        >
          <label className="block text-xs font-semibold text-stone-600">
            Numéro
            <input
              name="number"
              type="number"
              required
              min={1}
              max={999}
              className="mt-1 block w-32 rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm"
            />
          </label>
        </ActionForm>
      </section>

      {error || !tables ? (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error ?? "Tables indisponibles."}
        </p>
      ) : (
        <section className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-left text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3">Table</th>
                <th className="px-4 py-3">Jeton (secret)</th>
                <th className="px-4 py-3">QR code</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tables.map((table) => (
                <tr key={table.id} className="border-b border-stone-100 last:border-0">
                  <td className="px-4 py-3 font-semibold">{table.number}</td>
                  <td className="px-4 py-3">
                    <code className="rounded bg-stone-100 px-2 py-1 text-xs">
                      {table.token.slice(0, 8)}…{table.token.slice(-4)}
                    </code>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/tables/${table.id}/qr`}
                      target="_blank"
                      className="text-xs font-semibold text-brand-700 underline"
                    >
                      Voir PNG
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <ActionForm
                      action={regenerateTableTokenAction}
                      submitLabel="Régénérer le jeton"
                      successMessage="Jeton régénéré : l'ancien QR code est invalide."
                      submitClassName="rounded-md border border-red-300 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      className="inline-block"
                      confirmMessage={`Régénérer le jeton de la table ${table.number} ? L'ancien QR code ne fonctionnera plus.`}
                    >
                      <input type="hidden" name="id" value={table.id} />
                    </ActionForm>
                  </td>
                </tr>
              ))}
              {tables.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-stone-500">
                    Aucune table. Créez la première ci-dessus.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}

      <p className="text-xs text-stone-500">
        Les QR codes sont générés à la volée depuis le jeton : aucun secret n&apos;est exposé
        dans la liste publique.
      </p>
    </div>
  );
}
