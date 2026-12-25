"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Tableau de bord", exact: true },
  { href: "/admin/menu", label: "Carte" },
  { href: "/admin/tables", label: "Tables" },
  { href: "/admin/qr", label: "QR codes" },
  { href: "/admin/avis", label: "Avis" },
  { href: "/admin/annulations", label: "Annulations" },
  { href: "/admin/personnel", label: "Personnel" },
  { href: "/admin/reglages", label: "Réglages" },
];

const SPACES = [
  { href: "/staff/cuisine", label: "Cuisine" },
  { href: "/staff/serveur", label: "Service" },
  { href: "/staff/serveur/addition", label: "Caisse" },
];

export function AdminNav() {
  const pathname = usePathname();

  function desktopClass(href: string, exact?: boolean): string {
    const active = exact ? pathname === href : pathname.startsWith(href);
    return `rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
      active ? "bg-brand-700 text-white shadow-sm" : "text-ink-soft hover:bg-cream-100"
    }`;
  }

  function mobileClass(href: string, exact?: boolean): string {
    const active = exact ? pathname === href : pathname.startsWith(href);
    return `shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
      active
        ? "bg-brand-700 text-white"
        : "border border-cream-200 bg-white text-ink-soft"
    }`;
  }

  return (
    <>
      <nav aria-label="Navigation administrateur" className="hidden flex-wrap gap-1 lg:flex">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={pathname === link.href ? "page" : undefined}
            className={desktopClass(link.href, link.exact)}
          >
            {link.label}
          </Link>
        ))}
        <span aria-hidden="true" className="mx-1 h-6 w-px self-center bg-cream-200" />
        {SPACES.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={pathname.startsWith(link.href) ? "page" : undefined}
            className={desktopClass(link.href)}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <nav
        aria-label="Navigation administrateur"
        className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden"
      >
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={pathname === link.href ? "page" : undefined}
            className={mobileClass(link.href, link.exact)}
          >
            {link.label}
          </Link>
        ))}
        {SPACES.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={pathname.startsWith(link.href) ? "page" : undefined}
            className={mobileClass(link.href)}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
