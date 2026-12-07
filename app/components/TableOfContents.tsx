import { useEffect, useState } from "react";
import chevronDownIcon from "../assets/icons/chevron-down.svg";
import type { TocItem } from "../lib/digest/types";

export interface TableOfContentsProps {
  items: TocItem[];
}

export function MobileTableOfContents({ items }: TableOfContentsProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="mt-6 rounded-[12px] border border-border-default bg-bg-surface lg:hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-[14px] font-medium text-text-primary"
      >
        <span>目次（{items.length}項目）</span>
        <img
          src={chevronDownIcon}
          alt=""
          aria-hidden="true"
          className={`h-[18px] w-[18px] transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen ? (
        <nav
          aria-label="モバイル目次"
          className="border-t border-border-default px-4 py-3"
        >
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={() => setIsOpen(false)}
                  className={`block text-[13px] leading-[1.5] text-text-secondary hover:text-accent-default ${
                    item.level === 2 ? "pl-3" : "font-medium text-text-primary"
                  }`}
                >
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}

export function DesktopTableOfContents({ items }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    if (items.length === 0 || typeof IntersectionObserver === "undefined") {
      return;
    }

    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (headings.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: "-80px 0px -70% 0px", threshold: 0 },
    );

    for (const heading of headings) {
      observer.observe(heading);
    }

    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) {
    return null;
  }

  const currentActiveId = items.some((item) => item.id === activeId)
    ? activeId
    : (items[0]?.id ?? "");

  return (
    <aside className="hidden lg:sticky lg:top-8 lg:block lg:w-[220px] lg:shrink-0">
      <p className="text-[12px] font-bold tracking-wide text-text-muted">目次</p>
      <nav aria-label="目次" className="mt-3">
        <ul className="flex flex-col">
          {items.map((item) => {
            const isActive = item.id === currentActiveId;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={() => setActiveId(item.id)}
                  className={`block border-l-2 py-1.5 text-[13px] leading-[1.5] transition-colors ${
                    item.level === 2 ? "pl-4" : "pl-3"
                  } ${
                    isActive
                      ? "border-accent-default font-medium text-accent-default"
                      : "border-border-default text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {item.text}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
