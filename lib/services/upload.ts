import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { AppError } from "@/lib/errors/app-error";
import { logServerError } from "@/lib/logger";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MENU_IMAGES_BUCKET = "menu-images";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

type ImageType = { extension: "jpg" | "png" | "webp"; contentType: string };

/** Magic-byte check: never trust the browser-provided MIME type alone. */
function sniffImageType(bytes: Uint8Array): ImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { extension: "jpg", contentType: "image/jpeg" };
  }

  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && pngSignature.every((byte, index) => bytes[index] === byte)) {
    return { extension: "png", contentType: "image/png" };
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
    return { extension: "webp", contentType: "image/webp" };
  }

  return null;
}

/**
 * Uploads a validated image to the public `menu-images` bucket and returns
 * its public URL. The storage policies require an admin JWT.
 */
export async function uploadMenuImage(
  supabase: SupabaseClient<Database>,
  restaurantId: string,
  file: File,
): Promise<string> {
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
  const imageType = sniffImageType(bytes);

  if (!imageType) {
    throw new AppError("UNSUPPORTED_FILE_TYPE", {
      internalMessage: "File content does not match a supported image format",
    });
  }

  const path = `${restaurantId}/${crypto.randomUUID()}.${imageType.extension}`;

  const { error } = await supabase.storage.from(MENU_IMAGES_BUCKET).upload(path, bytes, {
    contentType: imageType.contentType,
    cacheControl: "31536000",
    upsert: false,
  });

  if (error) {
    logServerError("upload.menuImage", error, { path });
    throw new AppError("UPLOAD_FAILED", { internalMessage: error.message });
  }

  const { data } = supabase.storage.from(MENU_IMAGES_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
