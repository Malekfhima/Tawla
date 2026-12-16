import Link from "next/link";

export default function HomePage() {
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-8 px-6 py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 end-[-4rem] h-72 w-72 rounded-full bg-brand-100 blur-3xl"
      />
      <div className="relative">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-xl font-bold text-white shadow-card"
          >
            T
          </span>
          <p className="tawla-eyebrow">Tawla</p>
        </div>
        <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-ink">
          Commande à table par QR code
        </h1>
        <p className="mt-4 text-base leading-7 text-ink-soft">
          Scannez le QR code de votre table pour commander. La cuisine et le service reçoivent
          votre commande en temps réel. Le personnel se connecte à son espace de travail.
        </p>
      </div>
      <div className="relative flex flex-col gap-3 sm:flex-row">
        <Link href="/staff/login" className="tawla-btn tawla-btn-primary min-h-12 px-6 text-base">
          Espace personnel
        </Link>
        <span className="tawla-btn tawla-btn-secondary min-h-12 cursor-default px-6 text-sm text-ink-soft">
          Client : ouvrez /t/&lt;jeton&gt; depuis le QR code
        </span>
      </div>
    </main>
  );
}
