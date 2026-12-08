import { createClient } from "@/lib/supabase/server";
import { getRestaurantSettings, type RestaurantSettingsRow } from "@/lib/services/settings";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  let settings: RestaurantSettingsRow | null = null;
  let error: string | null = null;

  try {
    const supabase = await createClient();
    settings = await getRestaurantSettings(supabase);
  } catch (caught) {
    logServerError("page.admin.settings", caught);
    error = isAppError(caught) ? caught.messages.fr : "Impossible de charger les réglages.";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Réglages</h1>
        <p className="text-sm text-stone-500">
          Fidélité, durée de conservation et demande de suppression des données.
        </p>
      </div>

      {error || !settings ? (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error ?? "Réglages indisponibles."}
        </p>
      ) : (
        <SettingsPanel settings={settings} />
      )}
    </div>
  );
}
