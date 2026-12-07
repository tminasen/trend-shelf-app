import { Link } from "react-router";
import lockIcon from "../assets/icons/lock.svg";

export function Header() {
  return (
    <header className="border-b border-border-default bg-bg-surface">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between px-4 md:h-16 md:px-12">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex items-end gap-[3px]" aria-hidden="true">
            <span className="h-[14px] w-[4px] rounded-[1px] bg-accent-default" />
            <span className="h-[19px] w-[4px] rounded-[1px] bg-text-primary" />
            <span className="h-[11px] w-[4px] rounded-[1px] bg-accent-default" />
          </span>
          <span className="font-mono text-[18px] font-bold tracking-tight text-text-primary">
            trend-shelf
          </span>
        </Link>

        <nav className="flex items-center gap-4" aria-label="メインナビゲーション">
          <Link
            to="/"
            className="text-[14px] font-medium text-text-secondary transition-colors hover:text-text-primary"
          >
            一覧
          </Link>
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-bg-subtle px-2.5 py-1 text-[12px] text-text-muted"
            aria-label="自分専用"
          >
            <img src={lockIcon} alt="" aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="hidden md:inline">自分専用</span>
          </span>
        </nav>
      </div>
    </header>
  );
}
