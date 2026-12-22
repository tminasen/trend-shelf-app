import { Link } from "react-router";
import type { DigestSummary } from "../lib/digest/types";
import { AiBadge, ReadBadge, TodayBadge } from "./Badges";

export interface DigestCardProps {
  digest: DigestSummary;
  isToday: boolean;
  /** 既読なら「既読」バッジを出し、見出しを控えめにする（MTH-146） */
  isRead?: boolean;
}

export function DigestCard({ digest, isToday, isRead = false }: DigestCardProps) {
  return (
    <Link
      to={`/digests/${digest.date.iso}`}
      className="group block rounded-[12px] border border-border-default bg-bg-surface p-5 transition-colors hover:border-accent-default/50 md:p-6"
    >
      <div className="flex flex-col gap-3 md:flex-row md:gap-6">
        <div className="hidden md:flex md:w-16 md:shrink-0 md:flex-col md:items-start">
          <span className="text-[30px] font-bold leading-none text-text-primary tabular-nums">
            {digest.date.dayPadded}
          </span>
          <span className="mt-1.5 whitespace-nowrap text-[13px] leading-tight text-text-muted">
            {digest.date.shortDateLabel}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-text-muted md:hidden">
              {digest.date.mobileDateLabel}
            </span>
            {isToday ? <TodayBadge /> : null}
            {isRead ? <ReadBadge /> : null}
            <AiBadge />
          </div>

          <h2
            className={`mt-2 text-[18px] font-bold leading-[1.4] transition-colors group-hover:text-accent-default ${
              isRead ? "text-text-muted" : "text-text-primary"
            }`}
          >
            {digest.title}
          </h2>

          {digest.excerpt.length > 0 ? (
            <p className="mt-1.5 line-clamp-3 text-[14px] leading-[1.6] text-text-secondary md:line-clamp-2">
              {digest.excerpt}
            </p>
          ) : null}

          {digest.trendWords.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {digest.trendWords.map((word) => (
                <span
                  key={word}
                  className="rounded-full bg-bg-subtle px-2.5 py-1 text-[12px] leading-none text-text-secondary"
                >
                  {word}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
