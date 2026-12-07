import { describe, expect, test } from "vitest";
import { parseDigestDate } from "../date";
import { parseDigestMarkdown } from "../parser";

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

describe("parseDigestMarkdown", () => {
  // T5
  test("should extract title, excerpt, trendWords and topicCount when markdown has multiple topics", () => {
    // Given
    const date = parseDigestDate("2026-12-04.md")!;

    // When
    const result = parseDigestMarkdown(date, SAMPLE_MD_2026_12_04);

    // Then
    expect(result.title).toBe("Next.js 16.5 ほか1件");
    expect(result.excerpt).toBe(
      "今朝の目玉はNext.js 16.5のリリースです。use cache: remote が便利です。",
    );
    expect(result.trendWords).toEqual([
      "Next.js 16.5",
      "Storybook 11（エージェント対応）",
    ]);
    expect(result.topicCount).toBe(2);
    expect(result.date).toBe(date);
    expect(result).not.toHaveProperty("rawMarkdown");
  });

  // T6
  test("should omit suffix in title when markdown has only one topic", () => {
    // Given
    const date = parseDigestDate("2026-12-03.md")!;

    // When
    const result = parseDigestMarkdown(date, SAMPLE_MD_SINGLE_TOPIC);

    // Then
    expect(result.title).toBe("Vite 7");
    expect(result.trendWords).toEqual(["Vite 7"]);
    expect(result.topicCount).toBe(1);
  });

  // T7
  test("should return fallback values when markdown has no headings or overview", () => {
    // Given
    const date = parseDigestDate("2026-12-01.md")!;
    const raw = "本文のみのテキストです。";

    // When
    const result = parseDigestMarkdown(date, raw);

    // Then
    expect(result.title).toBe("2026年12月1日（火）");
    expect(result.excerpt).toBe("本文のみのテキストです。");
    expect(result.trendWords).toEqual([]);
    expect(result.topicCount).toBe(0);
  });

  // T8
  test("should calculate readingTimeMinutes as 1 for 500 chars and 2 for 501 chars", () => {
    // Given
    const date = parseDigestDate("2026-12-01.md")!;
    const raw500 = "あ".repeat(500);
    const raw501 = "あ".repeat(501);

    // When
    const result500 = parseDigestMarkdown(date, raw500);
    const result501 = parseDigestMarkdown(date, raw501);

    // Then
    expect(result500.readingTimeMinutes).toBe(1);
    expect(result501.readingTimeMinutes).toBe(2);
  });

  // T29
  test("should preserve underscores inside identifiers while stripping emphasis markers", () => {
    // Given
    const date = parseDigestDate("2026-12-04.md")!;
    const raw = `# 概要

snake_case_example と foo__bar__baz を維持しつつ、_italic_ と __bold__ と *em* と **strong** は除去します。

# トレンドワードまとめ

## 1. snake_case_example と _emphasis_`;

    // When
    const result = parseDigestMarkdown(date, raw);

    // Then
    expect(result.excerpt).toBe(
      "snake_case_example と foo__bar__baz を維持しつつ、italic と bold と em と strong は除去します。",
    );
    expect(result.trendWords).toEqual(["snake_case_example と emphasis"]);
  });

  // T33
  test("should preserve version numbers and decimals in h2 headings without splitting as ordered prefix", () => {
    // Given
    const date = parseDigestDate("2026-12-04.md")!;
    const raw = `# 概要

バージョン番号と小数の見出しテストです。

# トレンドワードまとめ

## 1.5.0 リリース

## 3.14 円周率`;

    // When
    const result = parseDigestMarkdown(date, raw);

    // Then
    expect(result.trendWords).toEqual(["1.5.0 リリース", "3.14 円周率"]);
    expect(result.title).toBe("1.5.0 リリース ほか1件");
    expect(result.topicCount).toBe(2);
  });

  describe("invariants", () => {
    // P3
    test.each([
      "",
      "   \n\n  ",
      "# 概要\n\n",
      "あ".repeat(1),
      "あ".repeat(499),
      "あ".repeat(500),
      "あ".repeat(501),
      "あ".repeat(10000),
      SAMPLE_MD_2026_12_04,
      SAMPLE_MD_SINGLE_TOPIC,
      "# タイトル\n\n## 1. Topic A\n\n## 2. Topic B\n\n## 3. Topic C\n\n```ts\n## ignored inside fence\n```",
    ])("P3: should ensure readingTimeMinutes >= 1 and topicCount === trendWords.length", (raw) => {
      // Given
      const date = parseDigestDate("2026-12-04.md")!;

      // When
      const result = parseDigestMarkdown(date, raw);

      // Then
      expect(result.readingTimeMinutes).toBeGreaterThanOrEqual(1);
      expect(result.topicCount).toBe(result.trendWords.length);
    });
  });
});
