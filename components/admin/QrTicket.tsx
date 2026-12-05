"use client";

import { useEffect, useRef } from "react";

type Props = {
  restaurantName: string;
  number: number;
  qrPath: string;
};

const PRINT_CLASS = "print-single-ticket";
const TARGET_CLASS = "is-print-target";

export function QrTicket({ restaurantName, number, qrPath }: Props) {
  const articleRef = useRef<HTMLElement>(null);

  useEffect(() => {
    return () => {
      document.body.classList.remove(PRINT_CLASS);
    };
  }, []);

  function printTicket() {
    const article = articleRef.current;
    if (!article) return;

    const cleanup = () => {
      article.classList.remove(TARGET_CLASS);
      document.body.classList.remove(PRINT_CLASS);
      window.removeEventListener("afterprint", cleanup);
    };

    document.body.classList.add(PRINT_CLASS);
    article.classList.add(TARGET_CLASS);
    window.addEventListener("afterprint", cleanup);

    window.print();

    // some browsers print asynchronously or never fire afterprint
    window.setTimeout(cleanup, 2000);
  }

  return (
    <article
      ref={articleRef}
      data-qr-ticket
      className="flex w-full max-w-[105mm] flex-col items-center justify-center rounded-2xl border border-stone-300 bg-white p-6 text-center print:break-inside-avoid print:rounded-none print:border-stone-400"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
        {restaurantName}
      </p>
      <h2 className="mt-1 text-4xl font-black">Table {number}</h2>
      <p className="mt-1 text-sm text-stone-600">Scannez pour commander</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qrPath}
        alt={`QR code de la table ${number}`}
        width={260}
        height={260}
        className="mt-4 h-auto w-[65mm]"
      />
      <p className="mt-3 text-[10px] uppercase tracking-widest text-stone-400">
        Commander · Suivre · Sans application
      </p>
      <button
        type="button"
        onClick={printTicket}
        className="no-print mt-4 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
      >
        Imprimer cette table
      </button>
    </article>
  );
}
