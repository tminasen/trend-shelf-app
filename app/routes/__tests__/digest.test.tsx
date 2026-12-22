import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, test } from "vitest";
import { renderDigestMarkdown } from "../../lib/digest/markdown";
import { findDigestWithNeighbors } from "../../lib/digest/repository";
import { READ_DIGESTS_STORAGE_KEY } from "../../lib/read-status/store";
import DigestPage, {
  createDigestLoader,
  type DigestPageLoaderData,
} from "../digest";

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

const SAMPLE_MODULES: Record<string, string> = {
  "/content/digests/2026-11-30.md": SAMPLE_MD_SINGLE_TOPIC,
  "/content/digests/2026-12-03.md": SAMPLE_MD_SINGLE_TOPIC,
  "/content/digests/2026-12-04.md": SAMPLE_MD_2026_12_04,
};

function renderDigestPage(
  loaderData: DigestPageLoaderData,
  path: string = `/digests/${loaderData.detail.digest.date.iso}`,
) {
  const Stub = createRoutesStub([
    {
      id: "digest",
      path: "/digests/:date",
      Component: DigestPage as React.ComponentType<unknown>,
      HydrateFallback: () => null,
      loader: () => loaderData,
    },
  ]);

  return render(<Stub initialEntries={[path]} />);
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("DigestPage route", () => {
  // T24
  test("should render header, warning box, markdown body, TOC and toggle mobile TOC", async () => {
    // Given
    const { rawMarkdown, ...detail } = findDigestWithNeighbors(
      SAMPLE_MODULES,
      "2026-12-04",
    )!;
    const rendered = renderDigestMarkdown(rawMarkdown);

    // When
    renderDigestPage({ detail, rendered, todayIso: TODAY_ISO });

    // Then
    const backLink = await screen.findByRole("link", { name: /一覧に戻る/ });
    expect(backLink).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("heading", { level: 1, name: "2026年12月4日（金）" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("AI生成").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("AIが生成した要約です")).toBeInTheDocument();
    expect(screen.getByText(/2トピック/)).toBeInTheDocument();
    expect(
      screen.getByText(/誤りを含むことがあります。大事な判断の前に、各項目の出典で確かめてください。/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Next.js公式" }),
    ).toHaveAttribute("href", "https://nextjs.org");

    const tocButton = screen.getByRole("button", { name: /目次（4項目）/ });
    expect(tocButton).toHaveAttribute("aria-expanded", "false");

    // When (open mobile TOC)
    fireEvent.click(tocButton);
    expect(tocButton).toHaveAttribute("aria-expanded", "true");
    const mobileTocNav = screen.getByRole("navigation", { name: "モバイル目次" });
    expect(mobileTocNav).toHaveTextContent("1. Next.js 16.5");
    expect(mobileTocNav).toHaveTextContent("2. Storybook 11（エージェント対応）");

    // When (close mobile TOC)
    fireEvent.click(tocButton);
    expect(tocButton).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: "モバイル目次" }),
    ).not.toBeInTheDocument();
  });

  // T25
  test("should render link card for existing neighbor and non-link placeholder for missing neighbor", async () => {
    // Given
    const { rawMarkdown, ...detail } = findDigestWithNeighbors(
      SAMPLE_MODULES,
      "2026-12-04",
    )!;
    const rendered = renderDigestMarkdown(rawMarkdown);

    // When
    renderDigestPage({ detail, rendered, todayIso: TODAY_ISO });

    // Then
    const pagerNav = await screen.findByRole("navigation", {
      name: "前後の記事",
    });
    const prevLink = pagerNav.querySelector('a[href="/digests/2026-12-03"]');
    expect(prevLink).not.toBeNull();
    expect(prevLink).toHaveTextContent("前の日");
    expect(prevLink).toHaveTextContent("Vite 7");

    expect(pagerNav).toHaveTextContent("次の日");
    expect(pagerNav).toHaveTextContent("まだありません");
    expect(
      screen.queryByRole("link", { name: /まだありません/ }),
    ).not.toBeInTheDocument();
  });
});

describe("DigestPage read status (MTH-146)", () => {
  function renderSample(iso: string = "2026-12-04") {
    const { rawMarkdown, ...detail } = findDigestWithNeighbors(SAMPLE_MODULES, iso)!;
    renderDigestPage({
      detail,
      rendered: renderDigestMarkdown(rawMarkdown),
      todayIso: TODAY_ISO,
    });
  }

  test("should save the digest date as read when the page is opened", async () => {
    // When
    renderSample("2026-12-04");

    // Then
    const toggle = await screen.findByRole("button", { name: "未読に戻す" });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(localStorage.getItem(READ_DIGESTS_STORAGE_KEY)!)).toEqual([
      "2026-12-04",
    ]);
  });

  test("should mark the digest as unread and read again with the toggle", async () => {
    // Given
    renderSample("2026-12-04");
    const toggle = await screen.findByRole("button", { name: "未読に戻す" });

    // When (mark unread)
    fireEvent.click(toggle);

    // Then
    expect(screen.getByRole("button", { name: "既読にする" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(JSON.parse(localStorage.getItem(READ_DIGESTS_STORAGE_KEY)!)).toEqual([]);

    // When (mark read again)
    fireEvent.click(screen.getByRole("button", { name: "既読にする" }));

    // Then
    expect(screen.getByRole("button", { name: "未読に戻す" })).toBeInTheDocument();
  });

  test("should keep dates that were already read", async () => {
    // Given
    localStorage.setItem(READ_DIGESTS_STORAGE_KEY, '["2026-11-30"]');

    // When
    renderSample("2026-12-04");
    await screen.findByRole("button", { name: "未読に戻す" });

    // Then
    expect(JSON.parse(localStorage.getItem(READ_DIGESTS_STORAGE_KEY)!)).toEqual([
      "2026-11-30",
      "2026-12-04",
    ]);
  });
});

function extractThrownStatus(thrown: unknown): number | undefined {
  if (thrown instanceof Response) {
    return thrown.status;
  }
  if (
    typeof thrown === "object" &&
    thrown !== null &&
    "init" in thrown &&
    typeof (thrown as { init?: { status?: number } }).init?.status === "number"
  ) {
    return (thrown as { init: { status: number } }).init.status;
  }
  return undefined;
}

describe("digest loader", () => {
  // T26
  test("should throw 404 response when date does not exist", () => {
    // Given
    const loaderFn = createDigestLoader(SAMPLE_MODULES);
    let thrown: unknown;

    // When
    try {
      loaderFn({ params: { date: "2026-01-01" } });
    } catch (error) {
      thrown = error;
    }

    // Then
    expect(extractThrownStatus(thrown)).toBe(404);
  });

  // T27
  test("should throw 404 response when date format is invalid", () => {
    // Given
    const loaderFn = createDigestLoader(SAMPLE_MODULES);
    let thrown: unknown;

    // When
    try {
      loaderFn({ params: { date: "not-a-date" } });
    } catch (error) {
      thrown = error;
    }

    // Then
    expect(extractThrownStatus(thrown)).toBe(404);
  });

  // T30
  test("should exclude rawMarkdown from loader return data", () => {
    // Given
    const loaderFn = createDigestLoader(SAMPLE_MODULES, () => TODAY_ISO);

    // When
    const result = loaderFn({ params: { date: "2026-12-03" } });

    // Then
    expect(result.todayIso).toBe(TODAY_ISO);
    expect(result.rendered.html).toContain("Vite 7");
    expect(result.detail).not.toHaveProperty("rawMarkdown");
    expect(result.detail.digest).not.toHaveProperty("rawMarkdown");
    expect(result.detail.prev).not.toBeNull();
    expect(result.detail.prev).not.toHaveProperty("rawMarkdown");
    expect(result.detail.next).not.toBeNull();
    expect(result.detail.next).not.toHaveProperty("rawMarkdown");
  });
});
