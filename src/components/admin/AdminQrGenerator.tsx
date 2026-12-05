import React, { useState } from 'react';
import { useTawla } from '../../context/TawlaContext';
import { TAWLA_LOGO_URL } from '../../data/initialData';
import { SafeImage } from '../SafeImage';
import { TableInfo } from '../../types';

// Deterministic clean QR pattern SVG based on table number
const QrCodeSvg: React.FC<{ tableNumber: number; size?: number }> = ({
  tableNumber,
  size = 160,
}) => {
  const cells: { x: number; y: number; w: number; h: number }[] = [];
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 7; col++) {
      // Skip 3 finder corner zones
      if ((row < 3 && col < 3) || (row < 3 && col > 3) || (row > 3 && col < 3)) continue;
      if (row === 3 && col === 3) continue;
      const hash = (tableNumber * 17 + row * 13 + col * 7) % 5;
      if (hash < 3) {
        cells.push({
          x: 12 + col * 20,
          y: 12 + row * 20,
          w: 12,
          h: 12,
        });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      aria-label={`QR Code Table ${tableNumber}`}
      className="text-light-on-surface"
    >
      <rect x="8" y="8" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="6" />
      <rect x="20" y="20" width="16" height="16" fill="currentColor" />
      <rect x="112" y="8" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="6" />
      <rect x="124" y="20" width="16" height="16" fill="currentColor" />
      <rect x="8" y="112" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="6" />
      <rect x="20" y="124" width="16" height="16" fill="currentColor" />
      <rect x="64" y="64" width="32" height="32" fill="#904800" rx="4" />
      {cells.map((c, idx) => (
        <rect key={idx} x={c.x} y={c.y} width={c.w} height={c.h} fill="currentColor" />
      ))}
    </svg>
  );
};

export const AdminQrGenerator: React.FC = () => {
  const { tables, setTableNumber, setWorkspace, setClientScreen } = useTawla();

  const [selectedTableNum, setSelectedTableNum] = useState<number>(4);
  const [zoneOverride, setZoneOverride] = useState<TableInfo['zone']>('Terrasse');
  const [showBatchModal, setShowBatchModal] = useState(false);

  const handleSelectTable = (num: number) => {
    setSelectedTableNum(num);
    const found = tables.find((t) => t.number === num);
    if (found) setZoneOverride(found.zone);
  };

  const encodedUrl = `https://tawla.tn/msaken/t/${selectedTableNum}`;

  const handleSimulateScan = () => {
    setTableNumber(selectedTableNum);
    setClientScreen('welcome');
    setWorkspace('client');
  };

  return (
    <main className="flex-1 p-6 lg:p-8 max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Configuration (5 colonnes) */}
      <section className="col-span-1 lg:col-span-5 flex flex-col gap-6 no-print">
        <header>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Générateur QR
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Créez et imprimez les chevalets A6 pour chaque table.
          </p>
        </header>

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4 shadow-sm">
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-lg text-light-on-surface">
              Numéro de table
            </span>
            <select
              value={selectedTableNum}
              onChange={(e) => handleSelectTable(Number(e.target.value))}
              className="min-h-[44px] px-3.5 py-2 rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-lg cursor-pointer"
            >
              {tables.map((tb) => (
                <option key={tb.number} value={tb.number}>
                  Table {tb.number}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-lg text-light-on-surface">
              Zone / Emplacement
            </span>
            <select
              value={zoneOverride}
              onChange={(e) => setZoneOverride(e.target.value as TableInfo['zone'])}
              className="min-h-[44px] px-3.5 py-2 rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-lg cursor-pointer"
            >
              <option value="Terrasse">Terrasse</option>
              <option value="Salle intérieure">Salle intérieure</option>
              <option value="Mezzanine">Mezzanine</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-lg text-light-on-surface">
              URL encodée
            </span>
            <input
              type="text"
              readOnly
              value={encodedUrl}
              className="min-h-[44px] px-3.5 py-2 rounded-md bg-light-surface-container border border-light-outline-variant font-mono text-mono-md text-light-on-surface-variant"
            />
          </label>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-body text-label-lg flex items-center justify-center gap-2 cursor-pointer hover:bg-light-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                print
              </span>
              Imprimer chevalet A6 (PDF)
            </button>
            <button
              type="button"
              onClick={() => setShowBatchModal(true)}
              className="w-full min-h-[44px] px-4 py-2 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-label-lg cursor-pointer hover:bg-light-surface-container transition-colors"
            >
              Tout exporter (Tables 1 à 12)
            </button>
            <button
              type="button"
              onClick={handleSimulateScan}
              className="w-full min-h-[44px] px-4 py-2 rounded-md bg-light-secondary text-light-on-secondary font-body text-label-lg flex items-center justify-center gap-2 cursor-pointer hover:opacity-95 transition-opacity"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                qr_code_scanner
              </span>
              Simuler le scan (Table {selectedTableNum})
            </button>
          </div>
        </div>
      </section>

      {/* Aperçu imprimable Chevalet A6 (7 colonnes) */}
      <section className="col-span-1 lg:col-span-7 flex flex-col items-center gap-4">
        <span className="font-body text-label-sm text-light-on-surface-variant no-print">
          Aperçu format A6 (105 × 148 mm)
        </span>

        <article className="w-[340px] bg-light-surface-container-lowest border-2 border-light-outline-variant rounded-lg p-7 flex flex-col items-center text-center gap-5 shadow-sm">
          <div className="flex flex-col items-center gap-2">
            <SafeImage
              src={TAWLA_LOGO_URL}
              alt="Logo Tawla"
              className="w-14 h-14 rounded-md object-cover border border-light-outline-variant"
              fallbackIcon="coffee"
            />
            <h2 className="font-headline text-headline-lg text-light-on-surface">Tawla</h2>
            <p className="font-body text-label-sm text-light-on-surface-variant">
              CAFÉ-RESTAURANT · M&apos;SAKEN
            </p>
          </div>

          <div className="px-5 py-1.5 rounded-full bg-light-primary text-light-on-primary font-mono text-mono-md tabular-nums uppercase">
            TABLE {selectedTableNum} · {zoneOverride}
          </div>

          {/* QR Code SVG vectoriel net */}
          <div className="p-4 rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
            <QrCodeSvg tableNumber={selectedTableNum} size={160} />
          </div>

          <div className="flex flex-col gap-1">
            <p className="font-body text-title-md text-light-on-surface">
              Scannez pour commander
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant" dir="rtl">
              امسح الرمز للطلب من طاولتك
            </p>
            <p className="font-body text-label-sm text-light-on-surface-variant">
              Sans application · FR / عربي / EN
            </p>
          </div>
        </article>
      </section>

      {/* Modal Aperçu Batch Tables 1 à 12 */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-4xl max-h-[85vh] bg-light-surface border border-light-outline-variant rounded-lg flex flex-col overflow-hidden shadow-xl">
            <header className="px-6 py-4 bg-light-surface-container-lowest border-b border-light-outline-variant flex items-center justify-between gap-4">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Planche A6 — Tables 1 à 12
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Prêt pour impression ou export PDF multi-tables
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[40px] px-4 py-2 rounded-md bg-light-primary text-light-on-primary font-body text-label-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    print
                  </span>
                  Imprimer tout
                </button>
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  aria-label="Fermer"
                  className="w-10 h-10 rounded-full hover:bg-light-surface-container flex items-center justify-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            </header>

            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {tables.map((tb) => (
                <article
                  key={tb.number}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 flex flex-col items-center text-center gap-3"
                >
                  <span className="px-3 py-1 rounded-full bg-light-primary text-light-on-primary font-mono text-label-sm tabular-nums uppercase">
                    TABLE {tb.number} · {tb.zone}
                  </span>
                  <QrCodeSvg tableNumber={tb.number} size={110} />
                  <p className="font-mono text-label-sm text-light-on-surface-variant">
                    tawla.tn/msaken/t/{tb.number}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
