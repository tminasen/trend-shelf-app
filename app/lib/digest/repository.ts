import { parseDigestDate } from "./date";
import { parseDigestMarkdown } from "./parser";
import type {
  DigestDetailWithRaw,
  DigestSummary,
  MonthlyDigestGroup,
} from "./types";

interface DigestEntry {
  summary: DigestSummary;
  rawMarkdown: string;
}

function loadDigestEntries(modules: Record<string, string>): DigestEntry[] {
  const entries = new Map<string, DigestEntry>();

  for (const [filepath, rawMarkdown] of Object.entries(modules)) {
    const date = parseDigestDate(filepath);
    if (!date) continue;
    if (!entries.has(date.iso)) {
      entries.set(date.iso, {
        summary: parseDigestMarkdown(date, rawMarkdown),
        rawMarkdown,
      });
    }
  }

  return Array.from(entries.values()).sort((a, b) =>
    b.summary.date.iso.localeCompare(a.summary.date.iso),
  );
}

export function loadDigestsFromModules(
  modules: Record<string, string>,
): DigestSummary[] {
  return loadDigestEntries(modules).map((entry) => entry.summary);
}

export function groupDigestsByMonth(
  digests: DigestSummary[],
): MonthlyDigestGroup[] {
  const groups = new Map<string, MonthlyDigestGroup>();

  for (const digest of digests) {
    const { monthKey, monthLabel } = digest.date;
    const existing = groups.get(monthKey);
    if (existing) {
      existing.items.push(digest);
      existing.count = existing.items.length;
    } else {
      groups.set(monthKey, {
        monthKey,
        monthLabel,
        count: 1,
        items: [digest],
      });
    }
  }

  return Array.from(groups.values());
}

export function findDigestWithNeighbors(
  modules: Record<string, string>,
  isoDate: string,
): DigestDetailWithRaw | null {
  const entries = loadDigestEntries(modules);
  const index = entries.findIndex(
    (entry) => entry.summary.date.iso === isoDate,
  );
  if (index === -1) {
    return null;
  }

  return {
    digest: entries[index].summary,
    prev: entries[index + 1]?.summary ?? null,
    next: entries[index - 1]?.summary ?? null,
    rawMarkdown: entries[index].rawMarkdown,
  };
}
