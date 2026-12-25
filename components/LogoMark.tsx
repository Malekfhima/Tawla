/** Tawla mark: a T that is also a table with two stools, drawn in QR-like blocks. */
export function LogoMark({
  className = "h-9 w-9",
  inverted = false,
}: {
  className?: string;
  /** White tile for terracotta backgrounds. */
  inverted?: boolean;
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={`shrink-0 ${className}`}>
      <rect width="64" height="64" rx="15" className={inverted ? "fill-white" : "fill-brand-700"} />
      <path
        className={inverted ? "fill-brand-700" : "fill-white"}
        d="M15 16h34a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H37v19a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V26H15a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3Z"
      />
      <path
        className={inverted ? "fill-brand-400" : "fill-brand-200"}
        d="M14.5 38h5a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-5a2.5 2.5 0 0 1-2.5-2.5v-5a2.5 2.5 0 0 1 2.5-2.5ZM44.5 38h5a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-5a2.5 2.5 0 0 1-2.5-2.5v-5a2.5 2.5 0 0 1 2.5-2.5Z"
      />
    </svg>
  );
}
