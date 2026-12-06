import type { MenuImageVariants } from "@/types/app";

interface DishImageProps {
  /** Already translated dish name, used as alt text. */
  alt: string;
  variants: MenuImageVariants | null;
  /** 24px inline WebP: painted immediately while the real photo downloads. */
  blur: string | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

/**
 * 4:3 dish photo with a blurred placeholder and a graceful fallback when the
 * item has no picture. Plain <img> + srcset on purpose: three pre-generated
 * WebP sizes are cheaper than an on-demand optimizer in a slow network, and the
 * markup works without JavaScript.
 */
export function DishImage({
  alt,
  variants,
  blur,
  className = "",
  sizes = "(max-width: 640px) 35vw, 160px",
  priority = false,
}: DishImageProps) {
  if (!variants) {
    return (
      <div
        aria-hidden="true"
        className={`flex aspect-[4/3] shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-stone-100 to-stone-200 ${className}`}
      >
        <span className="text-lg font-bold text-stone-400">{alt.slice(0, 1).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[4/3] shrink-0 overflow-hidden rounded-lg bg-stone-200 bg-cover bg-center ${className}`}
      style={blur ? { backgroundImage: `url("${blur}")` } : undefined}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={variants.thumb}
        srcSet={`${variants.thumb} 320w, ${variants.card} 640w, ${variants.full} 1280w`}
        sizes={sizes}
        alt={alt}
        width={640}
        height={480}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
