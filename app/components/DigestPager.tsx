import { Link } from "react-router";
import arrowRightIcon from "../assets/icons/arrow-right.svg";
import type { DigestSummary } from "../lib/digest/types";

export interface DigestPagerProps {
  prev: DigestSummary | null;
  next: DigestSummary | null;
}

interface PagerSlotProps {
  direction: "prev" | "next";
  digest: DigestSummary | null;
}

function PagerSlot({ direction, digest }: PagerSlotProps) {
  const isPrev = direction === "prev";
  const label = isPrev ? "前の日" : "次の日";
  const alignClass = isPrev ? "items-start text-left" : "items-end text-right";

  const labelContent = (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-text-muted">
      {isPrev ? (
        <img
          src={arrowRightIcon}
          alt=""
          aria-hidden="true"
          className="h-3.5 w-3.5 rotate-180"
        />
      ) : null}
      <span>{label}</span>
      {!isPrev ? (
        <img
          src={arrowRightIcon}
          alt=""
          aria-hidden="true"
          className="h-3.5 w-3.5"
        />
      ) : null}
    </span>
  );

  if (!digest) {
    return (
      <div
        className={`flex flex-col justify-center gap-1 rounded-[12px] border border-dashed border-border-default p-4 ${alignClass}`}
      >
        {labelContent}
        <span className="text-[13px] text-text-muted">まだありません</span>
      </div>
    );
  }

  return (
    <Link
      to={`/digests/${digest.date.iso}`}
      className={`group flex flex-col gap-1 rounded-[12px] border border-border-default bg-bg-surface p-4 transition-colors hover:border-accent-default/50 ${alignClass}`}
    >
      {labelContent}
      <span className="text-[12px] text-text-muted">
        {digest.date.fullDateLabel}
      </span>
      <span className="line-clamp-1 text-[14px] font-bold text-text-primary transition-colors group-hover:text-accent-default">
        {digest.title}
      </span>
    </Link>
  );
}

export function DigestPager({ prev, next }: DigestPagerProps) {
  return (
    <nav
      aria-label="前後の記事"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      <PagerSlot direction="prev" digest={prev} />
      <PagerSlot direction="next" digest={next} />
    </nav>
  );
}
