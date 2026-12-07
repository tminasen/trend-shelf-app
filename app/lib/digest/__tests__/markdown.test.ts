import { describe, expect, test } from "vitest";
import { renderDigestMarkdown } from "../markdown";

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

describe("renderDigestMarkdown", () => {
  // T14
  test("should convert headings, numbered h2, h3, inline code, and links to HTML", () => {
    // Given
    const raw = SAMPLE_MD_2026_12_04;

    // When
    const result = renderDigestMarkdown(raw);

    // Then
    expect(result.html).toContain("<h1");
    expect(result.html).toContain("<h2");
    expect(result.html).toContain('data-topic-number="1"');
    expect(result.html).toContain("<h3");
    expect(result.html).toContain("<code>use cache: remote</code>");
    expect(result.html).toContain('<a href="https://nextjs.org"');
  });

  // T15
  test("should extract TOC items from h1 and h2 with matching heading ids in HTML", () => {
    // Given
    const raw = SAMPLE_MD_2026_12_04;

    // When
    const result = renderDigestMarkdown(raw);

    // Then
    expect(result.toc).toHaveLength(4);
    expect(result.toc.map(({ level, text }) => ({ level, text }))).toEqual([
      { level: 1, text: "概要" },
      { level: 1, text: "トレンドワードまとめ" },
      { level: 2, text: "1. Next.js 16.5" },
      { level: 2, text: "2. Storybook 11（エージェント対応）" },
    ]);
    for (const item of result.toc) {
      expect(item.id.length).toBeGreaterThan(0);
      expect(result.html).toContain(`id="${item.id}"`);
    }
  });

  // T16
  test("should sanitize script tags and onerror event attributes", () => {
    // Given
    const raw = "# 概要\n\n<script>alert(1)</script><img src=x onerror=alert(2)>";

    // When
    const result = renderDigestMarkdown(raw);

    // Then
    expect(result.html).not.toContain("<script");
    expect(result.html).not.toContain("onerror");
  });

  // T17
  test("should neutralize javascript: scheme links", () => {
    // Given
    const raw = "[クリック](javascript:alert(1))";

    // When
    const result = renderDigestMarkdown(raw);

    // Then
    expect(result.html).not.toContain("javascript:");
  });

  // T18
  test("should ensure unique heading ids in TOC and HTML when duplicate headings exist", () => {
    // Given
    const raw = "# 概要\n\n## 1. Foo\n\n## 1. Foo";

    // When
    const result = renderDigestMarkdown(raw);

    // Then
    expect(result.toc).toHaveLength(3);
    const ids = result.toc.map((item) => item.id);
    expect(new Set(ids).size).toBe(3);
    for (const id of ids) {
      expect(result.html).toContain(`id="${id}"`);
    }
  });

  // T28
  test("should attach topic badge when numbered h2 starts directly with an inline element", () => {
    // Given
    const raw = "## 1. `use cache: remote`\n\n## 2. [Next.js](https://nextjs.org)";

    // When
    const result = renderDigestMarkdown(raw);

    // Then
    expect(result.html).toContain('data-topic-number="1"');
    expect(result.html).toContain('data-topic-number="2"');
    expect(result.html).toContain('<span class="digest-topic-title"><code>use cache: remote</code></span>');
    expect(result.html).toContain(
      '<span class="digest-topic-title"><a href="https://nextjs.org" target="_blank" rel="noopener noreferrer">Next.js</a></span>',
    );
    expect(result.toc.map(({ level, text }) => ({ level, text }))).toEqual([
      { level: 2, text: "1. use cache: remote" },
      { level: 2, text: "2. Next.js" },
    ]);
  });

  // T32
  test("should keep version numbers and decimals in h2 without splitting into topic badge", () => {
    // Given
    const raw = "## 1.5.0 リリース\n\n## 3.14 円周率";

    // When
    const result = renderDigestMarkdown(raw);

    // Then
    expect(result.html).not.toContain("digest-topic-badge");
    expect(result.html).not.toContain("data-topic-number");
    expect(result.html).toContain(">1.5.0 リリース</h2>");
    expect(result.html).toContain(">3.14 円周率</h2>");
    expect(result.toc.map(({ level, text }) => ({ level, text }))).toEqual([
      { level: 2, text: "1.5.0 リリース" },
      { level: 2, text: "3.14 円周率" },
    ]);
  });

  describe("invariants", () => {
    // P4
    test.each([
      "",
      SAMPLE_MD_2026_12_04,
      "# 概要\n\n<script>alert(1)</script>",
      "[x](javascript:alert(1))",
      "[x](JaVaScRiPt:alert(1))",
      "# Same\n\n# Same\n\n## 1. Same\n\n## 1. Same\n\n## ???\n\n## ???",
      '<a href="javascript:void(0)" onclick="evil()">bad</a>',
      "### only h3\n\nparagraph with `code` and [link](https://example.com)",
    ])("P4: should guarantee XSS safety and unique TOC ids", (raw) => {
      // Given
      const markdown = raw;

      // When
      const result = renderDigestMarkdown(markdown);

      // Then
      expect(result.html.toLowerCase()).not.toContain("<script");
      expect(result.html.toLowerCase()).not.toContain("javascript:");
      const ids = result.toc.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });
});
