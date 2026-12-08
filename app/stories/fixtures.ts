// Storybook 用のテストデータ。
// 実在の記事・サービス名・他者の文章は使わず、テストとわかる文言だけにしている。
import { parseDigestDate } from "../lib/digest/date";
import { parseDigestMarkdown } from "../lib/digest/parser";
import type { DigestSummary } from "../lib/digest/types";

/** 記事本文のテスト用 Markdown（実際の記事と同じ見出し構成） */
export const TEST_DIGEST_MARKDOWN = `# 概要

これはStorybook用のテスト本文です。実在の記事ではありません。
テスト用の文章が2行目に続きます。

# トレンドワードまとめ

## 1. テスト見出し1

### 概要
テスト見出し1の説明文です（テスト用）。

### 用途
- テスト用の箇条書き1
- テスト用の箇条書き2（\`test-code\`）
- [テスト用リンク](https://example.com/)

### トレンドの理由
テスト見出し1の理由文です（テスト用）。

## 2. テスト見出し2

### 概要
テスト見出し2の説明文です（テスト用）。

> これはテスト用の引用です。

\`\`\`ts
const message = "これはテスト用のコードです";
\`\`\`

## 3. テスト見出し3

### 概要
テスト見出し3の説明文です（テスト用）。

| テスト列A | テスト列B |
| --- | --- |
| テスト値1 | テスト値2 |
| テスト値3 | テスト値4 |
`;

function createTestMarkdown(topicCount: number, overview: string): string {
  const topics = Array.from(
    { length: topicCount },
    (_, i) => `## ${i + 1}. テスト見出し${i + 1}\n\n### 概要\nテスト見出し${i + 1}の説明文です（テスト用）。`,
  ).join("\n\n");
  const overviewSection = overview.length > 0 ? `# 概要\n\n${overview}\n\n` : "";
  return `${overviewSection}# トレンドワードまとめ\n\n${topics}\n`;
}

export interface TestDigestOptions {
  /** 見出し（トレンドワード）の数 */
  topicCount?: number;
  /** 概要の文言。空文字なら概要なし */
  overview?: string;
}

/** テスト用の記事サマリーを作る。iso は YYYY-MM-DD */
export function createTestDigest(
  iso: string,
  { topicCount = 3, overview = "これはStorybook用のテスト概要です。実在の記事ではありません。" }: TestDigestOptions = {},
): DigestSummary {
  const date = parseDigestDate(`${iso}.md`);
  if (!date) {
    throw new Error(`テスト用の日付が不正です: ${iso}`);
  }
  return parseDigestMarkdown(date, createTestMarkdown(topicCount, overview));
}

/** テスト用の記事本文から作ったサマリー */
export function createTestDigestFromMarkdown(iso: string): DigestSummary {
  const date = parseDigestDate(`${iso}.md`);
  if (!date) {
    throw new Error(`テスト用の日付が不正です: ${iso}`);
  }
  return parseDigestMarkdown(date, TEST_DIGEST_MARKDOWN);
}

export const TEST_TODAY_ISO = "2026-12-04";

/** 長い文言で崩れないかを見るためのテスト文 */
export const LONG_TEST_TEXT =
  "これは長いテスト文です。".repeat(12) + "（折り返しと省略表示の確認用）";
