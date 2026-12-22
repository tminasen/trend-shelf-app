import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, test } from "vitest";
import { parseDigestDate } from "../../lib/digest/date";
import { parseDigestMarkdown } from "../../lib/digest/parser";
import type { DigestSummary } from "../../lib/digest/types";
import { READ_DIGESTS_STORAGE_KEY } from "../../lib/read-status/store";
import Home, { createHomeLoader } from "../home";

const TODAY_ISO = "2026-12-04";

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

function makeDigest(iso: string, raw: string = SAMPLE_MD_SINGLE_TOPIC): DigestSummary {
  const date = parseDigestDate(`${iso}.md`)!;
  return parseDigestMarkdown(date, raw);
}

function renderHome(digests: DigestSummary[], todayIso: string = TODAY_ISO) {
  const Stub = createRoutesStub([
    {
      id: "home",
      path: "/",
      Component: Home as React.ComponentType<unknown>,
      HydrateFallback: () => null,
      loader: () => ({ digests, todayIso }),
    },
  ]);

  return render(<Stub initialEntries={["/"]} />);
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("Home route", () => {
  // T19
  test("should render header, intro, month headings, cards, badges, and footer", async () => {
    // Given
    const digests = [
      makeDigest("2026-12-04", SAMPLE_MD_2026_12_04),
      makeDigest("2026-11-30", SAMPLE_MD_SINGLE_TOPIC),
    ];

    // When
    renderHome(digests, TODAY_ISO);

    // Then
    expect(await screen.findByText("ダイジェスト一覧")).toBeInTheDocument();
    expect(screen.getAllByText("trend-shelf").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("各記事はAIが生成した要約です。")).toBeInTheDocument();
    expect(screen.getByText("2026年12月")).toBeInTheDocument();
    expect(screen.getByText("2026年11月")).toBeInTheDocument();
    expect(screen.getByText("Next.js 16.5 ほか1件")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vite 7" })).toBeInTheDocument();
    expect(screen.getAllByText("今日")).toHaveLength(1);
    expect(screen.getAllByText("AI生成").length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText(/自分専用ページ/)).toBeInTheDocument();
  });

  // T20
  test("should render each digest card as a link to /digests/YYYY-MM-DD", async () => {
    // Given
    const digests = [makeDigest("2026-12-04", SAMPLE_MD_2026_12_04)];

    // When
    renderHome(digests, TODAY_ISO);

    // Then
    const heading = await screen.findByText("Next.js 16.5 ほか1件");
    const link = heading.closest("a");
    expect(link).not.toBeNull();
    expect(link).toHaveAttribute("href", "/digests/2026-12-04");
  });

  // T21
  test("should render all 10 digests without load-more button when count is 10 or fewer", async () => {
    // Given
    const digests = Array.from({ length: 10 }, (_, index) => {
      const day = String(10 - index).padStart(2, "0");
      return makeDigest(`2026-12-${day}`, SAMPLE_MD_SINGLE_TOPIC);
    });

    // When
    renderHome(digests, TODAY_ISO);

    // Then
    await screen.findByText("ダイジェスト一覧");
    const cardLinks = screen
      .getAllByRole("link")
      .filter((el) => el.getAttribute("href")?.startsWith("/digests/"));
    expect(cardLinks).toHaveLength(10);
    expect(
      screen.queryByRole("button", { name: "前の記事をもっと見る" }),
    ).not.toBeInTheDocument();
  });

  // T22
  test("should show 10 items initially and load remaining items when clicking load-more button for 11 digests", async () => {
    // Given
    const digests = Array.from({ length: 11 }, (_, index) => {
      const day = String(11 - index).padStart(2, "0");
      return makeDigest(`2026-12-${day}`, SAMPLE_MD_SINGLE_TOPIC);
    });

    // When
    renderHome(digests, TODAY_ISO);
    await screen.findByText("ダイジェスト一覧");

    // Then (initial)
    const getCardLinks = () =>
      screen
        .getAllByRole("link")
        .filter((el) => el.getAttribute("href")?.startsWith("/digests/"));
    expect(getCardLinks()).toHaveLength(10);
    const loadMoreButton = screen.getByRole("button", {
      name: "前の記事をもっと見る",
    });
    expect(loadMoreButton).toBeInTheDocument();

    // When (click load-more)
    fireEvent.click(loadMoreButton);

    // Then (after click)
    expect(getCardLinks()).toHaveLength(11);
    expect(
      screen.queryByRole("button", { name: "前の記事をもっと見る" }),
    ).not.toBeInTheDocument();
  });

  // T23
  test("should render empty state message when digests list is empty", async () => {
    // Given
    const digests: DigestSummary[] = [];

    // When
    renderHome(digests, TODAY_ISO);

    // Then
    expect(await screen.findByText("ダイジェスト一覧")).toBeInTheDocument();
    expect(
      screen.getByText(/まだダイジェスト記事がありません/),
    ).toBeInTheDocument();
  });
});

describe("Home read status (MTH-146)", () => {
  test("should show the read badge only on digests saved as read", async () => {
    // Given
    localStorage.setItem(READ_DIGESTS_STORAGE_KEY, '["2026-12-03"]');
    const digests = [
      makeDigest("2026-12-04", SAMPLE_MD_2026_12_04),
      makeDigest("2026-12-03", SAMPLE_MD_SINGLE_TOPIC),
    ];

    // When
    renderHome(digests, TODAY_ISO);

    // Then
    await screen.findByText("ダイジェスト一覧");
    const readBadges = screen.getAllByText("既読");
    expect(readBadges).toHaveLength(1);
    expect(readBadges[0].closest("a")).toHaveAttribute("href", "/digests/2026-12-03");
  });

  test("should treat everything as unread when the stored value is broken", async () => {
    // Given
    localStorage.setItem(READ_DIGESTS_STORAGE_KEY, "{broken");

    // When
    renderHome([makeDigest("2026-12-04", SAMPLE_MD_2026_12_04)], TODAY_ISO);

    // Then
    await screen.findByText("ダイジェスト一覧");
    expect(screen.queryByText("既読")).not.toBeInTheDocument();
  });
});

describe("home loader", () => {
  // T31
  test("should return digest summaries without rawMarkdown", () => {
    // Given
    const modules: Record<string, string> = {
      "/content/digests/2026-12-04.md": SAMPLE_MD_2026_12_04,
      "/content/digests/2026-12-03.md": SAMPLE_MD_SINGLE_TOPIC,
    };
    const loaderFn = createHomeLoader(modules, () => TODAY_ISO);

    // When
    const result = loaderFn();

    // Then
    expect(result.todayIso).toBe(TODAY_ISO);
    expect(result.digests).toHaveLength(2);
    for (const digest of result.digests) {
      expect(digest).not.toHaveProperty("rawMarkdown");
    }
  });
});
