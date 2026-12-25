import Link from "next/link";
import { LogoMark } from "@/components/LogoMark";

const STEPS = [
  { title: "Scannez", body: "Le QR code posé sur la table ouvre la carte. Rien à installer." },
  { title: "Choisissez", body: "La carte en français, en arabe ou en anglais, avec les allergènes." },
  { title: "Suivez", body: "La commande part en cuisine et vous voyez où elle en est." },
] as const;

/** Decorative QR-like grid: three finder squares and a few modules. */
function QrMark() {
  const modules = [
    [9, 1], [11, 1], [10, 3], [9, 5], [12, 5], [1, 9], [3, 9], [6, 9], [9, 9], [11, 9], [14, 9],
    [17, 9], [19, 9], [2, 11], [5, 11], [8, 11], [12, 11], [15, 11], [18, 11], [9, 13], [13, 13],
    [16, 13], [19, 13], [10, 15], [14, 15], [17, 15], [9, 17], [12, 17], [15, 17], [19, 17],
    [10, 19], [13, 19], [16, 19], [18, 19],
  ] as const;
  const finders = [[1, 1], [14, 1], [1, 14]] as const;

  return (
    <svg aria-hidden="true" viewBox="0 0 22 22" className="h-full w-full" shapeRendering="crispEdges">
      {finders.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="7" height="7" className="fill-ink" />
          <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
          <rect x={x + 2} y={y + 2} width="3" height="3" className="fill-brand-600" />
        </g>
      ))}
      {modules.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1.6" height="1.6" className="fill-ink" />
      ))}
    </svg>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-dvh">
      <section className="tawla-hero px-6 pb-24 pt-8">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center justify-between gap-4">
            <p className="flex items-center gap-3 text-2xl font-bold tracking-tight text-white">
              <LogoMark inverted className="h-11 w-11" />
              Tawla
            </p>
            <Link
              href="/staff/login"
              className="tawla-btn bg-white/15 text-white hover:bg-white/25"
            >
              Espace personnel
            </Link>
          </div>

          <div className="mt-14 grid items-center gap-12 md:grid-cols-[1.4fr_1fr]">
            <div>
              <h1 className="max-w-xl text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl">
                La commande part de la table, directement en cuisine.
              </h1>
              <p className="mt-5 max-w-lg text-lg leading-8 text-brand-100">
                Vos clients scannent, choisissent et suivent leur commande. Votre équipe la reçoit
                en temps réel, sans papier et sans aller-retour.
              </p>
            </div>
            <div className="mx-auto w-52 rotate-3 rounded-3xl bg-white p-5 shadow-lift">
              <QrMark />
              <p className="mt-3 text-center text-sm font-bold">Scannez pour commander</p>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Comment ça marche" className="mx-auto -mt-10 max-w-5xl px-6 pb-16">
        <ol className="tawla-card grid divide-y divide-cream-200 md:grid-cols-3 md:divide-x md:divide-y-0">
          {STEPS.map((step, index) => (
            <li key={step.title} className="p-6">
              <span className="text-2xl font-bold text-brand-600">{index + 1}</span>
              <h2 className="mt-1 text-lg font-bold">{step.title}</h2>
              <p className="mt-1 text-sm leading-6 text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-center text-sm text-ink-soft">
          Vous êtes au restaurant ? Scannez simplement le QR code posé sur votre table.
        </p>
      </section>
    </main>
  );
}
