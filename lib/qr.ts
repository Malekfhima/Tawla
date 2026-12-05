import QRCode from "qrcode";
import { AppError } from "@/lib/errors/app-error";

export function buildTableUrl(siteUrl: string, token: string): string {
  return `${siteUrl.replace(/\/+$/, "")}/t/${token}`;
}

/** PNG buffer for a table QR code, ready to stream or print. */
export async function generateQrPng(url: string): Promise<Buffer> {
  try {
    return await QRCode.toBuffer(url, {
      type: "png",
      width: 720,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#4c1010", light: "#ffffff" },
    });
  } catch (error) {
    throw new AppError("QR_GENERATION_FAILED", {
      internalMessage: error instanceof Error ? error.message : String(error),
      cause: error,
    });
  }
}
