import Link from "next/link";
import { requireAdminPage } from "@/lib/auth/session";
import { logoutAction } from "@/app/staff/login/actions";
import { AdminNav } from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdminPage("/admin");

  return (
    <div className="min-h-dvh">
      <header className="no-print sticky top-0 z-30 border-b border-cream-200 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-3">
          <div className="mb-2 flex items-center gap-3">
            <Link href="/admin" className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-sm font-bold text-white shadow-sm"
              >
                T
              </span>
              <span className="text-base font-bold tracking-tight text-ink">
                Tawla <span className="font-medium text-brand-700">Admin</span>
              </span>
            </Link>

            <div className="ms-auto flex items-center gap-3 text-xs text-ink-soft">
              <span className="hidden sm:inline">{session.user.email}</span>
              <form action={logoutAction}>
                <button type="submit" className="tawla-btn tawla-btn-secondary min-h-9 px-3 text-xs">
                  Déconnexion
                </button>
              </form>
            </div>
          </div>
          <AdminNav />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
