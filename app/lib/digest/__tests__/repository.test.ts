import { describe, expect, test } from "vitest";
import {
  findDigestWithNeighbors,
  groupDigestsByMonth,
  loadDigestsFromModules,
} from "../repository";

const SAMPLE_MD_2026_12_04 = `# 概要

今朝の目玉はNext.js 16.5のリリースです。\`use cache: remote\` が便利です。

# トレンドワードまとめ

## 1. Next.js 16.5

### 概要
12月2日に出たNext.jsのマイナーリリースです。

### 用途
- \`'use cache: remote'\` を再利用できる
- [Next.js公式](https://nextjs.org)

## 2. Storybook 11（エージェント対応）

### 概要
コーディングエージェント対応のメジャーアップデートです。`;

const SAMPLE_MD_SINGLE_TOPIC = `# 概要

単一トピックの要約です。

# トレンドワードまとめ

## 1. Vite 7

### 概要
Viteのメジャーリリースです。`;

const SAMPLE_MODULES: Record<string, string> = {
  "/content/digests/2026-11-30.md": SAMPLE_MD_SINGLE_TOPIC,
  "/content/digests/2026-12-03.md": SAMPLE_MD_SINGLE_TOPIC,
  "/content/digests/2026-12-04.md": SAMPLE_MD_2026_12_04,
};

describe("digest repository", () => {
  describe("loadDigestsFromModules", () => {
    // T9
    test("should load modules sorted by date descending", () => {
      // Given
      const modules = SAMPLE_MODULES;

      // When
      const result = loadDigestsFromModules(modules);

      // Then
      expect(result.map((item) => item.date.iso)).toEqual([
        "2026-12-04",
        "2026-12-03",
        "2026-11-30",
      ]);
    });

    // T10
    test("should ignore invalid filenames and non-existent dates", () => {
      // Given
      const modules: Record<string, string> = {
        "/content/digests/2026-12-04.md": SAMPLE_MD_2026_12_04,
        "/content/digests/notes.md": "x",
        "/content/digests/2026-02-30.md": "y",
      };

      // When
      const result = loadDigestsFromModules(modules);

      // Then
      expect(result).toHaveLength(1);
      expect(result[0]?.date.iso).toBe("2026-12-04");
    });
  });

  describe("groupDigestsByMonth", () => {
    // T11
    test("should group sorted digests by month with counts", () => {
      // Given
      const digests = loadDigestsFromModules(SAMPLE_MODULES);

      // When
      const groups = groupDigestsByMonth(digests);

      // Then
      expect(groups).toHaveLength(2);
      expect(groups[0]?.monthKey).toBe("2026-12");
      expect(groups[0]?.monthLabel).toBe("2026年12月");
      expect(groups[0]?.count).toBe(2);
      expect(groups[0]?.items.map((item) => item.date.iso)).toEqual([
        "2026-12-04",
        "2026-12-03",
      ]);
      expect(groups[1]?.monthKey).toBe("2026-11");
      expect(groups[1]?.monthLabel).toBe("2026年11月");
      expect(groups[1]?.count).toBe(1);
      expect(groups[1]?.items.map((item) => item.date.iso)).toEqual([
        "2026-11-30",
      ]);
    });
  });

  describe("findDigestWithNeighbors", () => {
    // T12
    test("should return digest with prev (older) and next (newer) when target is in middle", () => {
      // Given
      const modules = SAMPLE_MODULES;

      // When
      const result = findDigestWithNeighbors(modules, "2026-12-03");

      // Then
      expect(result).not.toBeNull();
      expect(result?.digest.date.iso).toBe("2026-12-03");
      expect(result?.prev?.date.iso).toBe("2026-11-30");
      expect(result?.next?.date.iso).toBe("2026-12-04");
    });

    // T13
    test("should handle newest, oldest, and non-existent dates properly", () => {
      // Given
      const modules = SAMPLE_MODULES;

      // When
      const newest = findDigestWithNeighbors(modules, "2026-12-04");
      const oldest = findDigestWithNeighbors(modules, "2026-11-30");
      const missing = findDigestWithNeighbors(modules, "2026-01-01");

      // Then
      expect(newest?.next).toBeNull();
      expect(newest?.prev?.date.iso).toBe("2026-12-03");
      expect(oldest?.prev).toBeNull();
      expect(oldest?.next?.date.iso).toBe("2026-12-03");
      expect(missing).toBeNull();
    });
  });

  describe("invariants", () => {
    // P2
    test.each([0, 1, 5, 15, 30])(
      "P2: should preserve strict descending order and total count conservation for %i entries",
      (entryCount) => {
        // Given
        const modules: Record<string, string> = {};
        for (let i = 0; i < entryCount; i++) {
          if (i % 5 === 4) {
            modules[`/content/digests/invalid-${i}.md`] = "ignored";
          } else if (i % 7 === 6) {
            modules[`/content/digests/2026-02-30-${i}.md`] = "ignored";
          } else {
            const month = String((i % 12) + 1).padStart(2, "0");
            const day = String((i % 28) + 1).padStart(2, "0");
            modules[`/content/digests/2026-${month}-${day}.md`] =
              SAMPLE_MD_SINGLE_TOPIC;
          }
        }

        // When
        const digests = loadDigestsFromModules(modules);
        const groups = groupDigestsByMonth(digests);

        // Then
        for (let i = 1; i < digests.length; i++) {
          expect(digests[i - 1]!.date.iso > digests[i]!.date.iso).toBe(true);
        }
        const totalGroupedCount = groups.reduce(
          (sum, group) => sum + group.count,
          0,
        );
        expect(totalGroupedCount).toBe(digests.length);
      },
    );
  });
});
