import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { MENU_IMAGE_WIDTHS, MAX_IMAGE_BYTES, uploadMenuImage } from "@/lib/services/upload";

const RESTAURANT_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

/** Nothing reaches storage in these abuse cases, so an empty client is enough. */
const client = {} as unknown as SupabaseClient<Database>;

function file(bytes: number[], type: string): File {
  return new File([new Uint8Array(bytes)], "photo", { type });
}

describe("uploadMenuImage", () => {
  it("publishes three sizes, never upscaling", () => {
    expect(MENU_IMAGE_WIDTHS).toEqual({ thumb: 320, card: 640, full: 1280 });
  });

  it("rejects a MIME type outside JPEG/PNG/WebP", async () => {
    await expect(
      uploadMenuImage(client, RESTAURANT_ID, file([0xff, 0xd8, 0xff, 0x00], "image/gif")),
    ).rejects.toMatchObject({ code: "UNSUPPORTED_FILE_TYPE", status: 415 });
  });

  it("rejects a file larger than 2 MB before reading it", async () => {
    const oversized = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], "big.jpg", {
      type: "image/jpeg",
    });

    await expect(uploadMenuImage(client, RESTAURANT_ID, oversized)).rejects.toMatchObject({
      code: "FILE_TOO_LARGE",
      status: 413,
    });
  });

  it("rejects a renamed file whose bytes are not an image", async () => {
    await expect(
      uploadMenuImage(client, RESTAURANT_ID, file([0x3c, 0x68, 0x74, 0x6d, 0x6c], "image/jpeg")),
    ).rejects.toMatchObject({ code: "UNSUPPORTED_FILE_TYPE", status: 415 });
  });

  it("rejects a JPEG header with no readable dimensions", async () => {
    await expect(
      uploadMenuImage(client, RESTAURANT_ID, file([0xff, 0xd8, 0xff, 0x00], "image/jpeg")),
    ).rejects.toMatchObject({ code: "UNSUPPORTED_FILE_TYPE" });
  });

  it("rejects an empty file", async () => {
    await expect(
      uploadMenuImage(client, RESTAURANT_ID, file([], "image/png")),
    ).rejects.toMatchObject({ code: "FILE_TOO_LARGE" });
  });
});
