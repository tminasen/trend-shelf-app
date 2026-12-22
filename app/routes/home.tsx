import { useState } from "react";
import { AiBadge } from "../components/Badges";
import { DigestCard } from "../components/DigestCard";
import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { getJstTodayIso, isTodayDigest } from "../lib/digest/date";
import {
  groupDigestsByMonth,
  loadDigestsFromModules,
} from "../lib/digest/repository";
import type { DigestSummary } from "../lib/digest/types";
import { useReadDates } from "../lib/read-status/useReadDates";
import type { Route } from "./+types/home";

const digestModules = import.meta.glob<string>("/content/digests/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

export interface HomeLoaderData {
  digests: DigestSummary[];
  todayIso: string;
}

export function createHomeLoader(
  modules: Record<string, string> = digestModules,
  getTodayIso: () => string = getJstTodayIso,
) {
  return (): HomeLoaderData => ({
    digests: loadDigestsFromModules(modules),
    todayIso: getTodayIso(),
  });
}

export const loader = createHomeLoader();

export function meta() {
  return [{ title: "ダイジェスト一覧 | trend-shelf" }];
}

const PAGE_SIZE = 10;

export default function Home({ loaderData }: Route.ComponentProps) {
  const { digests, todayIso } = loaderData;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const readDates = useReadDates();
  const visibleDigests = digests.slice(0, visibleCount);
  const groups = groupDigestsByMonth(visibleDigests);
  const hasMore = visibleCount < digests.length;

  return (
    <div className="flex min-h-screen flex-col bg-bg-page">
      <Header />

      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-7 px-4 pt-7 pb-12 md:gap-10 md:px-0 md:pt-14 md:pb-24">
        <section>
          <p className="text-[12px] font-medium tracking-wide text-accent-default">
            Frontend AI Trend Digest
          </p>
          <h1 className="mt-1.5 text-[24px] font-bold leading-tight text-text-primary md:text-[32px]">
            ダイジェスト一覧
          </h1>
          <p className="mt-2.5 text-[14px] leading-[1.7] text-text-secondary">
            毎朝のフロントエンド・AIトレンドを日付ごとにまとめた個人用ダイジェストです。
          </p>
          <div className="mt-3 flex items-center gap-2 text-[12px] text-text-muted">
            <AiBadge />
            <span>各記事はAIが生成した要約です。</span>
          </div>
        </section>

        {digests.length === 0 ? (
          <section className="rounded-[12px] border border-dashed border-border-default bg-bg-surface px-6 py-12 text-center">
            <p className="text-[15px] font-medium text-text-primary">
              まだダイジェスト記事がありません。
            </p>
            <p className="mt-2 text-[13px] text-text-muted">
              <code className="rounded bg-code-bg px-1.5 py-0.5 font-mono text-[12px] text-code-text">
                content/digests/YYYY-MM-DD.md
              </code>{" "}
              が追加されると、ここに表示されます。
            </p>
          </section>
        ) : (
          <div className="flex flex-col gap-8">
            {groups.map((group) => (
              <section key={group.monthKey} className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="shrink-0 text-[15px] font-bold text-text-primary">
                    {group.monthLabel}
                  </h2>
                  <span className="shrink-0 text-[13px] text-text-muted">
                    {group.count}件
                  </span>
                  <hr className="h-px flex-1 border-0 bg-border-default" />
                </div>

                <div className="flex flex-col gap-3">
                  {group.items.map((digest) => (
                    <DigestCard
                      key={digest.date.iso}
                      digest={digest}
                      isToday={isTodayDigest(digest.date.iso, todayIso)}
                      isRead={readDates.has(digest.date.iso)}
                    />
                  ))}
                </div>
              </section>
            ))}

            {hasMore ? (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  className="cursor-pointer rounded-[12px] border border-border-default bg-bg-surface px-6 py-3 text-[14px] font-medium text-text-primary transition-colors hover:border-accent-default hover:text-accent-default"
                >
                  前の記事をもっと見る
                </button>
              </div>
            ) : null}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
