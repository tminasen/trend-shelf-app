export interface ReadToggleProps {
  isRead: boolean;
  onToggle: () => void;
}

/** 記事ページで既読・未読を切り替えるボタン（MTH-146） */
export function ReadToggle({ isRead, onToggle }: ReadToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isRead}
      className="inline-flex cursor-pointer items-center rounded-full border border-border-default bg-bg-surface px-3 py-1 text-[12px] font-medium text-text-secondary transition-colors hover:border-accent-default hover:text-accent-default"
    >
      {isRead ? "未読に戻す" : "既読にする"}
    </button>
  );
}
