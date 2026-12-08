import { createClient } from "@/lib/supabase/server";
import {
  listAdminMenu,
  type AdminCategory,
  type AdminMenuItem,
  type DietaryTagRow,
  type MenuItemRow,
} from "@/lib/services/admin-menu";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import { ActionForm } from "@/components/admin/ActionForm";
import {
  createCategoryAction,
  createMenuItemAction,
  deleteMenuItemImageAction,
  moveCategoryAction,
  moveMenuItemAction,
  setMenuItemAvailableAction,
  updateCategoryAction,
  updateMenuItemAction,
} from "@/app/admin/actions";
import { formatMoney } from "@/lib/orders/group";

export const dynamic = "force-dynamic";

const inputClass = "mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm";
const labelClass = "block text-xs font-semibold text-stone-600";
const smallButton =
  "rounded-md border border-stone-300 px-2 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-50";

/** Admin list shows a 320px thumbnail, falling back to the legacy full URL. */
function thumbnailUrl(item: MenuItemRow): string | null {
  const variants = item.image_variants;
  if (variants && typeof variants === "object" && !Array.isArray(variants)) {
    const thumb = (variants as Record<string, unknown>).thumb;
    if (typeof thumb === "string") return thumb;
  }
  return item.image_url;
}

function TranslationFields({
  defaults,
}: {
  defaults?: { fr: string; ar: string; en: string };
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      <label className={labelClass}>
        Nom FR
        <input name="name_fr" required maxLength={80} defaultValue={defaults?.fr} className={inputClass} />
      </label>
      <label className={labelClass}>
        Nom AR
        <input
          name="name_ar"
          required
          maxLength={80}
          dir="rtl"
          defaultValue={defaults?.ar}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Nom EN
        <input name="name_en" required maxLength={80} defaultValue={defaults?.en} className={inputClass} />
      </label>
    </div>
  );
}

function ItemFormFields({
  categories,
  tags,
  item,
  lockedCategoryId,
}: {
  categories: AdminCategory[];
  tags: DietaryTagRow[];
  item?: AdminMenuItem;
  lockedCategoryId?: string;
}) {
  const selectedTags = new Set(item?.tagIds ?? []);
  const allergens = tags.filter((tag) => tag.kind === "allergen");
  const diets = tags.filter((tag) => tag.kind === "diet");
  return (
    <div className="space-y-2">
      <TranslationFields
        defaults={item ? { fr: item.name_fr, ar: item.name_ar, en: item.name_en } : undefined}
      />
      <div className="grid gap-2 sm:grid-cols-3">
        {lockedCategoryId ? (
          <label className={labelClass}>
            Catégorie
            <input type="hidden" name="category_id" value={lockedCategoryId} />
            <span className="mt-2 block text-sm text-stone-700">
              {categories.find((category) => category.id === lockedCategoryId)?.name_fr}
            </span>
          </label>
        ) : (
          <label className={labelClass}>
            Catégorie
            <select name="category_id" required defaultValue={item?.category_id ?? ""} className={inputClass}>
              <option value="" disabled>
                Choisir…
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name_fr}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={labelClass}>
          Prix (TND)
          <input
            name="price"
            type="number"
            required
            min={0}
            max={10000}
            step="0.001"
            defaultValue={item?.price ?? ""}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          {item?.image_url ? "Remplacer la photo" : "Photo"} (JPEG/PNG/WebP, 2 Mo max)
          <input
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="mt-1 block min-h-11 w-full text-xs"
          />
          <span className="mt-1 block text-[11px] font-normal text-stone-500">
            Convertie en WebP, tailles 320 / 640 / 1280 px.
          </span>
        </label>
      </div>
      <label className={labelClass}>
        Description FR
        <textarea
          name="description_fr"
          maxLength={500}
          rows={2}
          defaultValue={item?.description_fr ?? ""}
          className={inputClass}
        />
      </label>

      <fieldset className="rounded-lg border border-stone-200 p-2">
        <legend className="px-1 text-xs font-semibold text-stone-600">
          Contient (allergènes)
        </legend>
        <div className="flex flex-wrap gap-3">
          {allergens.map((tag) => (
            <label key={tag.id} className="flex min-h-9 items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                name="tag_ids"
                value={tag.id}
                defaultChecked={selectedTags.has(tag.id)}
                className="h-4 w-4 rounded border-stone-300"
              />
              {tag.name_fr}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="rounded-lg border border-stone-200 p-2">
        <legend className="px-1 text-xs font-semibold text-stone-600">Convient à (régimes)</legend>
        <div className="flex flex-wrap gap-3">
          {diets.map((tag) => (
            <label key={tag.id} className="flex min-h-9 items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                name="tag_ids"
                value={tag.id}
                defaultChecked={selectedTags.has(tag.id)}
                className="h-4 w-4 rounded border-stone-300"
              />
              {tag.name_fr}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export default async function AdminMenuPage() {
  let menu = null;
  let error: string | null = null;

  try {
    const supabase = await createClient();
    menu = await listAdminMenu(supabase);
  } catch (caught) {
    logServerError("page.admin.menu", caught);
    error = isAppError(caught) ? caught.messages.fr : "Impossible de charger la carte.";
  }

  if (error || !menu) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
        {error ?? "Carte indisponible."}
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Gestion de la carte</h1>
        <p className="text-sm text-stone-500">
          Masquer un plat ou le marquer en rupture revient à le rendre indisponible pour les
          clients.
        </p>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-bold">Nouvelle catégorie</h2>
        <ActionForm
          action={createCategoryAction}
          submitLabel="Créer la catégorie"
          successMessage="Catégorie créée."
          className="mt-3 space-y-3"
        >
          <TranslationFields />
        </ActionForm>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-bold">Nouveau plat</h2>
        {menu.categories.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">Créez d&apos;abord une catégorie.</p>
        ) : (
          <ActionForm
            action={createMenuItemAction}
            submitLabel="Créer le plat"
            successMessage="Plat créé."
            className="mt-3 space-y-3"
          >
            <ItemFormFields categories={menu.categories} tags={menu.tags} />
          </ActionForm>
        )}
      </section>

      {menu.categories.map((category) => (
        <section key={category.id} className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">{category.name_fr}</h2>
              <p className="text-xs text-stone-500">
                {category.name_ar} · {category.name_en} · {category.items.length} plat
                {category.items.length > 1 ? "s" : ""}
              </p>
            </div>
            <div className="flex gap-1">
              <ActionForm
                action={moveCategoryAction}
                submitLabel="↑"
                submitClassName={smallButton}
                className="inline-block"
                successMessage="Ordre mis à jour."
              >
                <input type="hidden" name="id" value={category.id} />
                <input type="hidden" name="direction" value="up" />
              </ActionForm>
              <ActionForm
                action={moveCategoryAction}
                submitLabel="↓"
                submitClassName={smallButton}
                className="inline-block"
                successMessage="Ordre mis à jour."
              >
                <input type="hidden" name="id" value={category.id} />
                <input type="hidden" name="direction" value="down" />
              </ActionForm>
            </div>
          </div>

          <details className="mt-3 rounded-lg bg-stone-50 p-3">
            <summary className="cursor-pointer text-sm font-semibold">Modifier la catégorie</summary>
            <ActionForm
              action={updateCategoryAction}
              submitLabel="Enregistrer"
              successMessage="Catégorie mise à jour."
              className="mt-3 space-y-3"
            >
              <input type="hidden" name="id" value={category.id} />
              <TranslationFields
                defaults={{
                  fr: category.name_fr,
                  ar: category.name_ar,
                  en: category.name_en,
                }}
              />
            </ActionForm>
          </details>

          <div className="mt-4 space-y-2">
            {category.items.length === 0 && (
              <p className="text-sm text-stone-500">Aucun plat dans cette catégorie.</p>
            )}

            {category.items.map((item) => (
              <article key={item.id} className="rounded-xl border border-stone-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {thumbnailUrl(item) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumbnailUrl(item) ?? undefined}
                        alt={`Photo de ${item.name_fr}`}
                        width={320}
                        height={240}
                        loading="lazy"
                        className="aspect-[4/3] h-14 w-auto rounded object-cover"
                      />
                    )}
                    <div>
                      <p className="text-sm font-semibold">{item.name_fr}</p>
                      <p className="text-xs text-stone-500">
                        {formatMoney(Number(item.price), menu.restaurant.currency)} ·{" "}
                        {item.available ? "Disponible" : "Indisponible"}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {item.image_url && (
                      <ActionForm
                        action={deleteMenuItemImageAction}
                        submitLabel="Supprimer la photo"
                        submitClassName={smallButton}
                        className="inline-block"
                        successMessage="Photo supprimée."
                        confirmMessage="Supprimer la photo de ce plat ?"
                      >
                        <input type="hidden" name="id" value={item.id} />
                      </ActionForm>
                    )}
                    <ActionForm
                      action={setMenuItemAvailableAction}
                      submitLabel={item.available ? "Masquer / rupture" : "Rendre disponible"}
                      submitClassName={smallButton}
                      className="inline-block"
                      successMessage="Disponibilité mise à jour."
                    >
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="available" value={item.available ? "false" : "true"} />
                    </ActionForm>
                    <ActionForm
                      action={moveMenuItemAction}
                      submitLabel="↑"
                      submitClassName={smallButton}
                      className="inline-block"
                      successMessage="Ordre mis à jour."
                    >
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="direction" value="up" />
                    </ActionForm>
                    <ActionForm
                      action={moveMenuItemAction}
                      submitLabel="↓"
                      submitClassName={smallButton}
                      className="inline-block"
                      successMessage="Ordre mis à jour."
                    >
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="direction" value="down" />
                    </ActionForm>
                  </div>
                </div>

                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-semibold text-stone-600">
                    Modifier le plat
                  </summary>
                  <ActionForm
                    action={updateMenuItemAction}
                    submitLabel="Enregistrer le plat"
                    successMessage="Plat mis à jour."
                    className="mt-3 space-y-3"
                  >
                    <input type="hidden" name="id" value={item.id} />
                    <ItemFormFields categories={menu.categories} tags={menu.tags} item={item} />
                  </ActionForm>
                </details>
              </article>
            ))}
          </div>

          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold text-brand-700">
              + Ajouter un plat dans « {category.name_fr} »
            </summary>
            <ActionForm
              action={createMenuItemAction}
              submitLabel="Créer le plat"
              successMessage="Plat créé."
              className="mt-3 space-y-3"
            >
              <ItemFormFields
                categories={menu.categories}
                tags={menu.tags}
                lockedCategoryId={category.id}
              />
            </ActionForm>
          </details>
        </section>
      ))}
    </div>
  );
}
