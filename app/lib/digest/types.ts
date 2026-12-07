export interface DigestDate {
  iso: string;
  year: number;
  month: number;
  day: number;
  dayPadded: string;
  weekdayJa: string;
  monthKey: string;
  monthLabel: string;
  shortDateLabel: string;
  mobileDateLabel: string;
  fullDateLabel: string;
}

export interface DigestSummary {
  date: DigestDate;
  title: string;
  excerpt: string;
  trendWords: string[];
  topicCount: number;
  readingTimeMinutes: number;
}

export interface MonthlyDigestGroup {
  monthKey: string;
  monthLabel: string;
  count: number;
  items: DigestSummary[];
}

export interface DigestDetailData {
  digest: DigestSummary;
  prev: DigestSummary | null;
  next: DigestSummary | null;
}

export interface DigestDetailWithRaw extends DigestDetailData {
  rawMarkdown: string;
}

export interface TocItem {
  level: 1 | 2;
  text: string;
  id: string;
}

export interface RenderedDigest {
  html: string;
  toc: TocItem[];
}
