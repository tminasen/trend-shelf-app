import type { DigestDate } from "./types";

const WEEKDAYS_JA = ["日", "月", "火", "水", "木", "金", "土"] as const;
const DIGEST_FILENAME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})\.md$/;

export function parseDigestDate(filename: string): DigestDate | null {
  const basename = filename.split("/").pop() ?? "";
  const match = DIGEST_FILENAME_PATTERN.exec(basename);
  if (!match) {
    return null;
  }

  const [, yearStr = "", monthStr = "", dayStr = ""] = match;
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }

  const weekdayJa = WEEKDAYS_JA[utcDate.getUTCDay()] ?? "";
  const monthKey = `${yearStr}-${monthStr}`;

  return {
    iso: `${yearStr}-${monthStr}-${dayStr}`,
    year,
    month,
    day,
    dayPadded: dayStr,
    weekdayJa,
    monthKey,
    monthLabel: `${year}年${month}月`,
    shortDateLabel: `${month}月 · ${weekdayJa}`,
    mobileDateLabel: `${month}月${day}日（${weekdayJa}）`,
    fullDateLabel: `${year}年${month}月${day}日（${weekdayJa}）`,
  };
}

export function isTodayDigest(isoDate: string, todayIso: string): boolean {
  return isoDate === todayIso;
}

export function getJstTodayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" }).format(
    now,
  );
}
