import Link from "next/link";
import { logoutAction } from "@/app/staff/login/actions";
import {
  SPACE_LABEL,
  canAccessSpace,
  canHandlePayments,
  type StaffSpace,
} from "@/lib/auth/permissions";
import type { StaffRole } from "@/types/app";
import { StaffAlerts } from "@/components/staff/StaffAlerts";

const NAV_BASE =
  "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold border";
const NAV_ACTIVE = "border-brand-700 bg-brand-50 text-brand-900";
const NAV_IDLE = "border-stone-300 text-stone-700 hover:bg-stone-100";

interface StaffHeaderProps {
  title: string;
  role: StaffRole;
  email: string | null;
  currentSpace: StaffSpace;
  currentPath?: string;
}

/** Shared header for the operational spaces (kitchen, service). */
export function StaffHeader({
  title,
  role,
  email,
  currentSpace,
  currentPath,
}: StaffHeaderProps) {
  const spaces: Array<{ space: StaffSpace; href: string }> = [
    { space: "kitchen", href: "/staff/cuisine" },
    { space: "service", href: "/staff/serveur" },
  ];

  return (
    <header className="mb-6 border-b border-stone-200 pb-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">
            Tawla · {SPACE_LABEL[currentSpace]}
          </p>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-0.5 text-sm text-stone-500">
            <span className="font-semibold uppercase tracking-wide text-stone-600">{role}</span>
            {" · "}
            {email ?? "personnel"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StaffAlerts />
          <Link href="/" className={`${NAV_BASE} ${NAV_IDLE}`}>
            Accueil
          </Link>
          <form action={logoutAction}>
            <button type="submit" className={`${NAV_BASE} ${NAV_IDLE}`}>
              Déconnexion
            </button>
          </form>
        </div>
      </div>

      <nav aria-label="Espaces de travail" className="mt-3 flex flex-wrap gap-2">
        {spaces.map(({ space, href }) =>
          canAccessSpace(role, space) ? (
            <Link
              key={space}
              href={href}
              aria-current={space === currentSpace ? "page" : undefined}
              className={`${NAV_BASE} ${space === currentSpace ? NAV_ACTIVE : NAV_IDLE}`}
            >
              {SPACE_LABEL[space]}
            </Link>
          ) : null,
        )}
        {canHandlePayments(role) && (
          <Link
            href="/staff/serveur/addition"
            aria-current={
              currentPath === "/staff/serveur/addition" ? "page" : undefined
            }
            className={`${NAV_BASE} ${
              currentPath === "/staff/serveur/addition" ? NAV_ACTIVE : NAV_IDLE
            }`}
          >
            Caisse
          </Link>
        )}
        {role === "admin" && (
          <Link href="/admin" className={`${NAV_BASE} ${NAV_IDLE}`}>
            Administration
          </Link>
        )}
      </nav>
    </header>
  );
}
