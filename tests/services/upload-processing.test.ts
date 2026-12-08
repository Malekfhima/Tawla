import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import sharp from "sharp";
import type { Database } from "@/types/database";
import { MENU_IMAGES_BUCKET, uploadMenuImage } from "@/lib/services/upload";

const RESTAURANT_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

interface StoredUpload {
  path: string;
  body: Buffer;
  contentType: string | undefined;
}

function fakeStorage(options: { failAtIndex?: number } = {}) {
  const uploads: StoredUpload[] = [];
  const removals: string[] = [];

  const client = {
    storage: {
      from: (bucket: string) => {
        if (bucket !== MENU_IMAGES_BUCKET) throw new Error(`unexpected bucket ${bucket}`);
        return {
          async upload(path: string, body: Buffer, opts: { contentType?: string }) {
            if (uploads.length === options.failAtIndex) {
              return { data: null, error: { message: "simulated storage failure" } };
            }
            uploads.push({ path, body, contentType: opts.contentType });
            return { data: { path }, error: null };
          },
          async remove(paths: string[]) {
            removals.push(...paths);
            return { data: paths, error: null };
          },
          getPublicUrl(path: string) {
            return {
              data: {
                publicUrl: `https://demo.supabase.co/storage/v1/object/public/${MENU_IMAGES_BUCKET}/${path}`,
              },
            };
          },
        };
      },
    },
  } as unknown as SupabaseClient<Database>;

  return { client, uploads, removals };
}

async function photoFile(width = 800, height = 600): Promise<File> {
  const png = await sharp({
    create: { width, height, channels: 3, background: { r: 180, g: 60, b: 40 } },
  })
    .png()
    .toBuffer();

  return new File([new Uint8Array(png)], "photo.png", { type: "image/png" });
}

describe("uploadMenuImage processing", () => {
  it("writes three WebP sizes and a blur placeholder", async () => {
    const { client, uploads } = fakeStorage();
    const result = await uploadMenuImage(client, RESTAURANT_ID, await photoFile());

    expect(uploads).toHaveLength(3);
    expect(uploads.every((upload) => upload.contentType === "image/webp")).toBe(true);

    const widths: number[] = [];
    for (const upload of uploads) {
      const metadata = await sharp(upload.body).metadata();
      expect(metadata.format).toBe("webp");
      widths.push(metadata.width ?? 0);
    }

    // 1280px is never upscaled: the 800px source stays 800px.
    expect(widths.sort((a, b) => a - b)).toEqual([320, 640, 800]);
    expect(uploads.map((upload) => upload.path).sort()).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/-card\.webp$/),
        expect.stringMatching(/-full\.webp$/),
        expect.stringMatching(/-thumb\.webp$/),
      ]),
    );

    expect(result.url).toContain("-card.webp");
    expect(result.variants.thumb).toContain("-thumb.webp");
    expect(result.blur.startsWith("data:image/webp;base64,")).toBe(true);
  });

  it("removes already written sizes when a later upload fails", async () => {
    const { client, uploads, removals } = fakeStorage({ failAtIndex: 1 });

    await expect(
      uploadMenuImage(client, RESTAURANT_ID, await photoFile()),
    ).rejects.toMatchObject({ code: "UPLOAD_FAILED" });

    expect(uploads).toHaveLength(1);
    expect(removals).toEqual([uploads[0]?.path]);
  });
});
