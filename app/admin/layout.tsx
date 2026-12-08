import Link from "next/link";
import { requireAdminPage } from "@/lib/auth/session";
import { logoutAction } from "@/app/staff/login/actions";

export const dynamic = "force-dynamic";

const LINKS = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/menu", label: "Carte" },
  { href: "/admin/tables", label: "Tables" },
  { href: "/admin/qr", label: "QR codes" },
  { href: "/admin/avis", label: "Avis" },
  { href: "/admin/annulations", label: "Annulations" },
  { href: "/admin/personnel", label: "Personnel" },
  { href: "/admin/reglages", label: "Réglages" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminPage("/admin");

  return (
    <div className="min-h-dvh">
      <header className="no-print border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/admin" className="text-lg font-bold text-brand-700">
            Tawla · Admin
          </Link>
          <nav className="flex flex-wrap gap-1 text-sm">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-1.5 text-stone-600 hover:bg-stone-100"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/staff/cuisine"
              className="rounded-md px-3 py-1.5 text-stone-600 hover:bg-stone-100"
            >
              Cuisine
            </Link>
            <Link
              href="/staff/serveur"
              className="rounded-md px-3 py-1.5 text-stone-600 hover:bg-stone-100"
            >
              Service
            </Link>
          </nav>
          <div className="ms-auto flex items-center gap-3 text-xs text-stone-500">
            <span className="hidden sm:inline">{session.user.email}</span>
            <form action={logoutAction}>
              <button type="submit" className="font-semibold text-stone-600 underline">
                Déconnexion
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
