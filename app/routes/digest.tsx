import { useEffect } from "react";
import { data, isRouteErrorResponse, Link } from "react-router";
import arrowLeftIcon from "../assets/icons/arrow-left.svg";
import infoIcon from "../assets/icons/info.svg";
import { AiBadge, TodayBadge } from "../components/Badges";
import { DigestPager } from "../components/DigestPager";
import { ReadToggle } from "../components/ReadToggle";
import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import {
  DesktopTableOfContents,
  MobileTableOfContents,
} from "../components/TableOfContents";
import {
  getJstTodayIso,
  isTodayDigest,
  parseDigestDate,
} from "../lib/digest/date";
import { renderDigestMarkdown } from "../lib/digest/markdown";
import { findDigestWithNeighbors } from "../lib/digest/repository";
import type { DigestDetailData, RenderedDigest } from "../lib/digest/types";
import { readStatusStore } from "../lib/read-status/store";
import { useReadDates } from "../lib/read-status/useReadDates";
import type { Route } from "./+types/digest";

const digestModules = import.meta.glob<string>("/content/digests/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface DigestPageLoaderData {
  detail: DigestDetailData;
  rendered: RenderedDigest;
  todayIso: string;
}

export function createDigestLoader(
  modules: Record<string, string> = digestModules,
  getTodayIso: () => string = getJstTodayIso,
) {
  return ({ params }: { params: { date?: string } }): DigestPageLoaderData => {
    const isoDate = params.date ?? "";
    if (!ISO_DATE_RE.test(isoDate) || !parseDigestDate(`${isoDate}.md`)) {
      throw data(null, { status: 404, statusText: "Not Found" });
    }

    const found = findDigestWithNeighbors(modules, isoDate);
    if (!found) {
      throw data(null, { status: 404, statusText: "Not Found" });
    }

    const { rawMarkdown, ...detail } = found;
    return {
      detail,
      rendered: renderDigestMarkdown(rawMarkdown),
      todayIso: getTodayIso(),
    };
  };
}

export const loader = createDigestLoader();

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) {
    return [{ title: "記事が見つかりません | trend-shelf" }];
  }
  return [
    { title: `${loaderData.detail.digest.date.fullDateLabel} | trend-shelf` },
  ];
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <div className="flex min-h-screen flex-col bg-bg-page">
      <Header />
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col items-start px-4 py-16 md:px-0">
        <h1 className="text-[24px] font-bold text-text-primary md:text-[32px]">
          {isNotFound ? "記事が見つかりません" : "エラーが発生しました"}
        </h1>
        <p className="mt-3 text-[14px] text-text-secondary">
          {isNotFound
            ? "指定された日付のダイジェスト記事は存在しないか、日付形式が正しくありません。"
            : "記事の読み込み中に予期しないエラーが発生しました。"}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-medium text-accent-default hover:underline"
        >
          <img
            src={arrowLeftIcon}
            alt=""
            aria-hidden="true"
            className="h-4 w-4"
          />
          <span>一覧に戻る</span>
        </Link>
      </main>
      <Footer />
    </div>
  );
}

export default function DigestPage({ loaderData }: Route.ComponentProps) {
  const { detail, rendered, todayIso } = loaderData;
  const { digest, prev, next } = detail;
  const isToday = isTodayDigest(digest.date.iso, todayIso);
  const isRead = useReadDates().has(digest.date.iso);

  // 記事を開いたら既読にする（MTH-146）。前後の記事へ移ったときも、その日付で記録する。
  // effect はブラウザでだけ動くので、サーバー描画では localStorage に触れない。
  useEffect(() => {
    readStatusStore.markRead(digest.date.iso);
  }, [digest.date.iso]);

  const toggleRead = () => {
    if (isRead) {
      readStatusStore.markUnread(digest.date.iso);
    } else {
      readStatusStore.markRead(digest.date.iso);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg-page">
      <Header />

      <main className="mx-auto w-full max-w-[1004px] flex-1 px-4 pt-7 pb-12 md:px-6 md:pt-12 md:pb-24">
        <div className="lg:flex lg:items-start lg:gap-16">
          <article className="min-w-0 flex-1 lg:max-w-[720px]">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-accent-default hover:underline"
            >
              <img
                src={arrowLeftIcon}
                alt=""
                aria-hidden="true"
                className="h-4 w-4"
              />
              <span>一覧に戻る</span>
            </Link>

            <header className="mt-5">
              <p className="text-[12px] font-medium tracking-wide text-accent-default">
                Frontend AI Trend Digest
              </p>
              <h1 className="mt-1.5 text-[24px] font-bold leading-tight text-text-primary md:text-[32px]">
                {digest.date.fullDateLabel}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-text-muted">
                {isToday ? <TodayBadge /> : null}
                <AiBadge />
                <span>
                  {digest.topicCount}トピック · 約{digest.readingTimeMinutes}
                  分で読めます
                </span>
                <span className="ml-auto">
                  <ReadToggle isRead={isRead} onToggle={toggleRead} />
                </span>
              </div>
            </header>

            <aside className="mt-6 flex items-start gap-3 rounded-[12px] border border-ai-border bg-ai-bg p-4 text-ai-text">
              <img
                src={infoIcon}
                alt=""
                aria-hidden="true"
                className="mt-0.5 h-[18px] w-[18px] shrink-0"
              />
              <div className="text-[13px] leading-[1.6]">
                <p className="font-bold">AIが生成した要約です</p>
                <p className="mt-0.5">
                  誤りを含むことがあります。大事な判断の前に、各項目の出典で確かめてください。
                </p>
              </div>
            </aside>

            <MobileTableOfContents
              key={`mobile-toc-${digest.date.iso}`}
              items={rendered.toc}
            />

            <div
              className="digest-prose mt-8"
              dangerouslySetInnerHTML={{ __html: rendered.html }}
            />

            <div className="mt-12">
              <DigestPager prev={prev} next={next} />
            </div>
          </article>

          <DesktopTableOfContents
            key={`desktop-toc-${digest.date.iso}`}
            items={rendered.toc}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
