import { describe, expect, it } from "vitest";
import { CLIENT_COPY, getClientCopy } from "@/lib/i18n/client";
import { LANGUAGES } from "@/types/app";

describe("client translations", () => {
  it("provides every language", () => {
    for (const language of LANGUAGES) {
      expect(CLIENT_COPY[language]).toBeDefined();
    }
  });

  it("keeps the same keys in every language", () => {
    const reference = Object.keys(CLIENT_COPY.fr).sort();
    for (const language of LANGUAGES) {
      expect(Object.keys(CLIENT_COPY[language]).sort()).toEqual(reference);
    }
  });

  it("uses non-empty strings for every plain text field", () => {
    for (const language of LANGUAGES) {
      const copy = CLIENT_COPY[language];
      for (const [key, value] of Object.entries(copy)) {
        if (typeof value === "string") {
          expect(value.trim().length, `${language}.${key}`).toBeGreaterThan(0);
        }
        if (typeof value === "function" && key === "items") {
          expect(String(value(2)).trim().length, `${language}.${key}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("translates every order status", () => {
    const statuses = ["new", "preparing", "ready", "served", "cancelled"] as const;
    for (const language of LANGUAGES) {
      for (const status of statuses) {
        expect(CLIENT_COPY[language].status[status].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("has three non-empty guide steps", () => {
    for (const language of LANGUAGES) {
      const steps = CLIENT_COPY[language].guideSteps;
      expect(steps).toHaveLength(3);
      for (const step of steps) expect(step.trim().length).toBeGreaterThan(0);
    }
  });

  it("falls back to French for an unknown language", () => {
    expect(getClientCopy("de" as never)).toBe(CLIENT_COPY.fr);
  });
});
