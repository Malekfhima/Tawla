import type { SupabaseClient } from "@supabase/supabase-js";
import sharp from "sharp";
import type { Database } from "@/types/database";
import type { MenuImageVariants } from "@/types/app";
import { AppError } from "@/lib/errors/app-error";
import { logServerError, logServerWarning } from "@/lib/logger";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MENU_IMAGES_BUCKET = "menu-images";

/** Widths served to phones: thumb list, card 4:3, retina detail. */
export const MENU_IMAGE_WIDTHS = { thumb: 320, card: 640, full: 1280 } as const;

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

type ImageType = { contentType: string };

/** Magic-byte check: never trust the browser-provided MIME type alone. */
function sniffImageType(bytes: Uint8Array): ImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { contentType: "image/jpeg" };
  }

  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && pngSignature.every((byte, index) => bytes[index] === byte)) {
    return { contentType: "image/png" };
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  ) {
    return { contentType: "image/webp" };
  }

  return null;
}

export interface UploadedMenuImage {
  /** 640px WebP, kept in menu_items.image_url for compatibility. */
  url: string;
  variants: MenuImageVariants;
  /** Tiny inline WebP used as a blurred placeholder while the photo loads. */
  blur: string;
}

function publicUrl(supabase: SupabaseClient<Database>, path: string): string {
  const { data } = supabase.storage.from(MENU_IMAGES_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Server-side processing: every upload becomes three WebP sizes (320 / 640 /
 * 1280 px wide, never upscaled) plus a 24px inline placeholder. Cutting the
 * original in three keeps a slow 3G phone away from the full-size file.
 */
export async function uploadMenuImage(
  supabase: SupabaseClient<Database>,
  restaurantId: string,
  file: File,
): Promise<UploadedMenuImage> {
  if (!ALLOWED_MIME.has(file.type)) {
    throw new AppError("UNSUPPORTED_FILE_TYPE", {
      internalMessage: `Rejected MIME type: ${file.type}`,
    });
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new AppError("FILE_TOO_LARGE", {
      internalMessage: `Rejected file size: ${file.size}`,
    });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!sniffImageType(bytes)) {
    throw new AppError("UNSUPPORTED_FILE_TYPE", {
      internalMessage: "File content does not match a supported image format",
    });
  }

  const pipeline = sharp(bytes, { failOn: "error" }).rotate();
  const metadata = await pipeline.metadata().catch(() => null);

  if (!metadata?.width || !metadata?.height) {
    throw new AppError("UNSUPPORTED_FILE_TYPE", {
      internalMessage: "Image dimensions could not be read",
    });
  }

  const base = `${restaurantId}/${crypto.randomUUID()}`;
  const variants = {} as MenuImageVariants;

  try {
    for (const [key, width] of Object.entries(MENU_IMAGE_WIDTHS) as Array<
      [keyof MenuImageVariants, number]
    >) {
      const processed = await pipeline
        .clone()
        .resize({ width, withoutEnlargement: true, fit: "inside" })
        .webp({ quality: 78, effort: 4 })
        .toBuffer();

      const path = `${base}-${key}.webp`;
      const { error } = await supabase.storage
        .from(MENU_IMAGES_BUCKET)
        .upload(path, processed, {
          contentType: "image/webp",
          cacheControl: "31536000",
          upsert: false,
        });

      if (error) {
        logServerError("upload.menuImage", error, { path });
        throw new AppError("UPLOAD_FAILED", { internalMessage: error.message });
      }

      variants[key] = publicUrl(supabase, path);
    }

    const placeholder = await pipeline
      .clone()
      .resize({ width: 24, withoutEnlargement: true })
      .webp({ quality: 40 })
      .toBuffer();

    return {
      url: variants.card,
      variants,
      blur: `data:image/webp;base64,${placeholder.toString("base64")}`,
    };
  } catch (error) {
    // Never leave half-uploaded sizes behind.
    await deleteMenuImageSet(supabase, Object.values(variants));
    if (error instanceof AppError) throw error;
    logServerError("upload.menuImage.process", error);
    throw new AppError("UPLOAD_FAILED", {
      internalMessage: error instanceof Error ? error.message : String(error),
    });
  }
}

/** Storage path of a public bucket URL, or null when the URL is foreign. */
function storagePath(url: string): string | null {
  const marker = `/object/public/${MENU_IMAGES_BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;
  const path = url.slice(index + marker.length).split("?")[0] ?? "";
  return path.length > 0 ? decodeURIComponent(path) : null;
}

/** Best-effort deletion: a missing file must not block saving the menu item. */
export async function deleteMenuImage(
  supabase: SupabaseClient<Database>,
  url: string,
): Promise<void> {
  const path = storagePath(url);
  if (!path) return;

  const { error } = await supabase.storage.from(MENU_IMAGES_BUCKET).remove([path]);
  if (error) {
    logServerWarning("upload.deleteMenuImage", "Menu image removal failed", {
      path,
      message: error.message,
    });
  }
}

/** Removes the three generated sizes of one upload (blur is inline). */
export async function deleteMenuImageSet(
  supabase: SupabaseClient<Database>,
  urls: readonly string[],
): Promise<void> {
  const paths = urls
    .map(storagePath)
    .filter((path): path is string => path !== null);

  if (paths.length === 0) return;

  const { error } = await supabase.storage.from(MENU_IMAGES_BUCKET).remove(paths);
  if (error) {
    logServerWarning("upload.deleteMenuImageSet", "Menu image set removal failed", {
      count: paths.length,
      message: error.message,
    });
  }
}
