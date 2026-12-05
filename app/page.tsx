import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-6 py-16">
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">
          Tawla
        </p>
        <h1 className="mt-2 text-3xl font-bold">Commande à table par QR code</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">
          Scannez le QR code de votre table pour commander. Le personnel se connecte
          à l&apos;espace cuisine ou administration.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/staff/login"
          className="rounded-lg bg-brand-700 px-5 py-3 text-center font-semibold text-white hover:bg-brand-900"
        >
          Espace personnel
        </Link>
        <span className="rounded-lg border border-stone-300 px-5 py-3 text-center text-sm text-stone-500">
          Client : ouvrez /t/&lt;jeton&gt; depuis le QR code
        </span>
      </div>
    </main>
  );
}
