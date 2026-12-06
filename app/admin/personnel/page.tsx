import { requireAdminPage } from "@/lib/auth/session";
import { listStaffMembers, type StaffMemberView } from "@/lib/services/staff";
import { isServiceClientConfigured } from "@/lib/supabase/service";
import { isAppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";
import { ActionForm } from "@/components/admin/ActionForm";
import {
  createStaffMemberAction,
  deleteStaffMemberAction,
  updateStaffRoleAction,
} from "@/app/admin/personnel/actions";
import type { StaffRole } from "@/types/app";

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<StaffRole, string> = {
  admin: "Administrateur",
  kitchen: "Cuisine",
  waiter: "Serveur",
};

const ROLE_OPTIONS: StaffRole[] = ["kitchen", "waiter", "admin"];

const INPUT = "mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-normal";
const COMPACT_SUBMIT =
  "rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50";

function lastSeen(member: StaffMemberView): string {
  if (!member.lastSignInAt) return "jamais connecté";
  return `vu le ${new Date(member.lastSignInAt).toLocaleDateString("fr-FR")}`;
}

export default async function AdminStaffPage() {
  const session = await requireAdminPage("/admin/personnel");
  const configured = isServiceClientConfigured();

  let members: StaffMemberView[] = [];
  let loadError: string | null = null;

  if (configured) {
    try {
      members = await listStaffMembers();
    } catch (error) {
      logServerError("page.admin.staff", error);
      loadError = isAppError(error) ? error.messages.fr : "Impossible de charger le personnel.";
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Personnel</h1>
        <p className="text-sm text-stone-500">
          Chaque compte ouvre un seul espace : la cuisine voit les commandes, le serveur voit
          les appels des tables et les plats à porter.
        </p>
      </div>

      {!configured && (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          La création de comptes est désactivée : ajoutez la variable serveur
          <code className="mx-1 rounded bg-white px-1 py-0.5 text-xs">SUPABASE_SECRET_KEY</code>
          (clé secrète du projet Supabase), puis redéployez. Elle ne doit jamais être préfixée
          par <code className="mx-1 rounded bg-white px-1 py-0.5 text-xs">NEXT_PUBLIC_</code>.
        </p>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="font-bold">Nouveau compte</h2>
        <p className="mt-1 text-sm text-stone-500">
          Créez le compte puis transmettez l&apos;email et le mot de passe à la personne :
          elle se connecte sur <span className="font-mono text-xs">/staff/login</span>.
        </p>
        <ActionForm
          action={createStaffMemberAction}
          submitLabel="Créer le compte"
          successMessage="Compte créé."
          className="mt-4 grid gap-3 sm:grid-cols-2"
        >
          <label className="block text-xs font-semibold text-stone-600">
            Email
            <input name="email" type="email" required autoComplete="off" className={INPUT} />
          </label>
          <label className="block text-xs font-semibold text-stone-600">
            Mot de passe provisoire
            <input
              name="password"
              type="text"
              required
              minLength={8}
              autoComplete="off"
              className={INPUT}
            />
          </label>
          <label className="block text-xs font-semibold text-stone-600">
            Espace
            <select name="role" required defaultValue="kitchen" className={INPUT}>
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABEL[role]}
                </option>
              ))}
            </select>
          </label>
        </ActionForm>
      </section>

      {loadError ? (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {loadError}
        </p>
      ) : configured && members.length === 0 ? (
        <p className="text-sm text-stone-500">Aucun compte pour le moment.</p>
      ) : configured ? (
        <section className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-left text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Espace</th>
                <th className="px-4 py-3">Dernière connexion</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {members.map((member) => {
                const isSelf = member.userId === session.user.id;

                return (
                  <tr key={member.userId} className="align-top">
                    <td className="px-4 py-3">
                      <span className="font-semibold">{member.email}</span>
                      {isSelf && (
                        <span className="ms-2 rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-semibold text-stone-600">
                          vous
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isSelf ? (
                        <span className="font-semibold">{ROLE_LABEL[member.role]}</span>
                      ) : (
                        <ActionForm
                          action={updateStaffRoleAction}
                          submitLabel="Mettre à jour"
                          successMessage="Rôle mis à jour."
                          className="flex items-center gap-2"
                          submitClassName={COMPACT_SUBMIT}
                        >
                          <input type="hidden" name="userId" value={member.userId} />
                          <select
                            name="role"
                            defaultValue={member.role}
                            aria-label={`Rôle de ${member.email}`}
                            className="rounded-lg border border-stone-300 px-2 py-1.5 text-sm"
                          >
                            {ROLE_OPTIONS.map((role) => (
                              <option key={role} value={role}>
                                {ROLE_LABEL[role]}
                              </option>
                            ))}
                          </select>
                        </ActionForm>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-500">{lastSeen(member)}</td>
                    <td className="px-4 py-3">
                      {isSelf ? (
                        <span className="text-xs text-stone-400">—</span>
                      ) : (
                        <ActionForm
                          action={deleteStaffMemberAction}
                          submitLabel="Supprimer"
                          successMessage="Compte supprimé."
                          confirmMessage={`Supprimer définitivement le compte ${member.email} ?`}
                          submitClassName="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          <input type="hidden" name="userId" value={member.userId} />
                        </ActionForm>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}
