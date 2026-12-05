import { createClient } from "@/lib/supabase/server";
import { listTables } from "@/lib/services/tables";
import { getPrimaryRestaurant } from "@/lib/services/restaurant";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import { PrintButton } from "@/components/admin/PrintButton";

export const dynamic = "force-dynamic";

export default async function AdminQrPage() {
  let tables = null;
  let restaurantName = "Tawla";
  let error: string | null = null;

  try {
    const supabase = await createClient();
    const [tableRows, restaurant] = await Promise.all([
      listTables(supabase),
      getPrimaryRestaurant(supabase),
    ]);
    tables = tableRows;
    restaurantName = restaurant.name;
  } catch (caught) {
    logServerError("page.admin.qr", caught);
    error = isAppError(caught) ? caught.messages.fr : "Impossible de générer les QR codes.";
  }

  return (
    <div>
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Chevalets QR à imprimer</h1>
          <p className="text-sm text-stone-500">
            Format A6. Vérifiez que NEXT_PUBLIC_SITE_URL pointe vers le domaine public.
          </p>
        </div>
        <PrintButton />
      </div>

      {error || !tables ? (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error ?? "QR codes indisponibles."}
        </p>
      ) : tables.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">
          Aucune table. Créez des tables dans l&apos;onglet « Tables ».
        </p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 print:gap-0">
          {tables.map((table) => (
            <article
              key={table.id}
              className="flex w-full max-w-[105mm] flex-col items-center justify-center rounded-2xl border border-stone-300 bg-white p-6 text-center print:break-inside-avoid print:rounded-none print:border-stone-400"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
                {restaurantName}
              </p>
              <h2 className="mt-1 text-4xl font-black">Table {table.number}</h2>
              <p className="mt-1 text-sm text-stone-600">Scannez pour commander</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={table.qrPath}
                alt={`QR code de la table ${table.number}`}
                width={260}
                height={260}
                className="mt-4 h-auto w-[65mm]"
              />
              <p className="mt-3 text-[10px] uppercase tracking-widest text-stone-400">
                Commander · Suivre · Sans application
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
