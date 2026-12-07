import type { DigestDate, DigestSummary } from "./types";

const FENCE_RE = /^```/;
const H2_RE = /^##\s+(.+)$/;
const H1_OVERVIEW_RE = /^#\s+概要\s*$/;
const H1_RE = /^#\s+/;
const ORDERED_PREFIX_RE = /^\d+\.\s+/;

function stripMarkdownInline(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/(?<!\w)__(.*?)__(?!\w)/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/(?<!\w)_(.*?)_(?!\w)/g, "$1")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/<[^>]+>/g, "");
}

function extractTrendWords(lines: string[]): string[] {
  const words: string[] = [];
  let inFence = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (FENCE_RE.test(trimmed)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = H2_RE.exec(trimmed);
    if (match) {
      const heading = stripMarkdownInline(match[1].replace(ORDERED_PREFIX_RE, "")).trim();
      if (heading.length > 0) {
        words.push(heading);
      }
    }
  }

  return words;
}

function stripMarkdownLine(line: string): string {
  const withoutBlockPrefix = line
    .replace(/^#{1,6}\s+/, "")
    .replace(/^>\s?/, "")
    .replace(/^[-*+]\s+/, "")
    .replace(/^\d+\.\s+/, "");
  return stripMarkdownInline(withoutBlockPrefix).trim();
}

function extractOverviewExcerpt(lines: string[]): string {
  let inOverview = false;
  let inFence = false;
  const overviewLines: string[] = [];
  const fallbackLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (FENCE_RE.test(trimmed)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    if (H1_OVERVIEW_RE.test(trimmed)) {
      inOverview = true;
      continue;
    }
    if (inOverview && H1_RE.test(trimmed)) {
      inOverview = false;
      continue;
    }
    if (trimmed.length === 0) continue;

    if (inOverview) {
      const cleaned = stripMarkdownLine(trimmed);
      if (cleaned.length > 0) overviewLines.push(cleaned);
    } else if (!/^#{1,6}\s+/.test(trimmed) && !/^([-*_]){3,}\s*$/.test(trimmed)) {
      const cleaned = stripMarkdownLine(trimmed);
      if (cleaned.length > 0) fallbackLines.push(cleaned);
    }
  }

  const target = overviewLines.length > 0 ? overviewLines : fallbackLines;
  return target.join(" ").replace(/\s+/g, " ").trim();
}

function formatDigestTitle(date: DigestDate, trendWords: string[]): string {
  if (trendWords.length === 0) {
    return date.fullDateLabel;
  }
  if (trendWords.length === 1) {
    return trendWords[0];
  }
  return `${trendWords[0]} ほか${trendWords.length - 1}件`;
}

function calculateReadingTimeMinutes(lines: string[]): number {
  const plainParts: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (FENCE_RE.test(trimmed)) {
      continue;
    }
    const stripped = stripMarkdownLine(trimmed);
    if (stripped.length > 0) {
      plainParts.push(stripped);
    }
  }

  const charCount = plainParts.join("").replace(/\s+/g, "").length;
  return Math.max(1, Math.ceil(charCount / 500));
}

export function parseDigestMarkdown(
  date: DigestDate,
  rawMarkdown: string,
): DigestSummary {
  const lines = rawMarkdown.split(/\r?\n/);
  const trendWords = extractTrendWords(lines);
  const title = formatDigestTitle(date, trendWords);
  const excerpt = extractOverviewExcerpt(lines);
  const readingTimeMinutes = calculateReadingTimeMinutes(lines);

  return {
    date,
    title,
    excerpt,
    trendWords,
    topicCount: trendWords.length,
    readingTimeMinutes,
  };
}
