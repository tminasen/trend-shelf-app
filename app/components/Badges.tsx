export function AiBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-ai-border bg-ai-bg px-2.5 py-0.5 text-[11px] font-medium leading-none text-ai-text">
      AI生成
    </span>
  );
}

export function TodayBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-accent-subtle px-2.5 py-0.5 text-[11px] font-medium leading-none text-accent-default">
      今日
    </span>
  );
}

export function ReadBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-border-default bg-bg-subtle px-2.5 py-0.5 text-[11px] font-medium leading-none text-text-muted">
      既読
    </span>
  );
}
