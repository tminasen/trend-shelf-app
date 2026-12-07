import { describe, expect, test } from "vitest";
import { isTodayDigest, parseDigestDate } from "../date";

const TODAY_ISO = "2026-12-04";

describe("digest date utilities", () => {
  describe("parseDigestDate", () => {
    // T1
    test("should parse valid path into date fields and Japanese labels when filename is 2026-12-04.md", () => {
      // Given
      const filename = "/content/digests/2026-12-04.md";

      // When
      const result = parseDigestDate(filename);

      // Then
      expect(result).toEqual({
        iso: "2026-12-04",
        year: 2026,
        month: 12,
        day: 4,
        dayPadded: "04",
        weekdayJa: "金",
        monthKey: "2026-12",
        monthLabel: "2026年12月",
        shortDateLabel: "12月 · 金",
        mobileDateLabel: "12月4日（金）",
        fullDateLabel: "2026年12月4日（金）",
      });
    });

    // T2
    test("should return null when filename does not match YYYY-MM-DD.md", () => {
      // Given
      const filename = "/content/digests/README.md";

      // When
      const result = parseDigestDate(filename);

      // Then
      expect(result).toBeNull();
    });

    // T3
    test("should return null when filename has non-existent calendar date", () => {
      // Given
      const filename = "/content/digests/2026-02-30.md";

      // When
      const result = parseDigestDate(filename);

      // Then
      expect(result).toBeNull();
    });
  });

  describe("isTodayDigest", () => {
    // T4
    test("should return true when isoDate matches todayIso and false otherwise", () => {
      // Given
      const todayIso = TODAY_ISO;

      // When
      const matchResult = isTodayDigest("2026-12-04", todayIso);
      const mismatchResult = isTodayDigest("2026-12-03", todayIso);

      // Then
      expect(matchResult).toBe(true);
      expect(mismatchResult).toBe(false);
    });
  });

  describe("invariants", () => {
    // P1
    test.each([
      "/content/digests/2026-12-04.md",
      "/content/digests/2024-02-29.md",
      "/content/digests/2025-02-29.md",
      "/content/digests/2026-04-31.md",
      "/content/digests/2026-00-01.md",
      "/content/digests/2026-13-01.md",
      "/content/digests/2026-01-00.md",
      "/content/digests/2026-01-32.md",
      "/content/digests/0000-01-01.md",
      "/content/digests/0050-05-05.md",
      "2026-01-01.md",
      "invalid.md",
      "",
      "2026-12-04.txt",
      "2026-12-04",
      ...Array.from({ length: 50 }, (_, index) => {
        const year = 2020 + (index % 10);
        const month = String((index % 15)).padStart(2, "0");
        const day = String((index % 35)).padStart(2, "0");
        return `/content/digests/${year}-${month}-${day}.md`;
      }),
    ])("P1: should never allow date rollover when parsing %s", (input) => {
      // Given
      const filename = input;

      // When
      const parsed = parseDigestDate(filename);

      // Then
      if (parsed !== null) {
        expect(parsed.iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        const check = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
        expect(check.getUTCFullYear()).toBe(parsed.year);
        expect(check.getUTCMonth() + 1).toBe(parsed.month);
        expect(check.getUTCDate()).toBe(parsed.day);
      }
    });
  });
});
