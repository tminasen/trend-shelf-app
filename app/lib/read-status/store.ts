// 記事の既読を localStorage に記録する（MTH-146）。
// 使うのは本人だけで厳密さは要らないため、サーバーには状態を持たない。
// 既読は記事の日付（YYYY-MM-DD）単位。端末やブラウザをまたいだ共有はしない。

/** localStorage のキー。値は既読にした日付の JSON 配列 */
export const READ_DIGESTS_STORAGE_KEY = "trend-shelf:read-digests";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type ReadDates = ReadonlySet<string>;

/** サーバー描画とハイドレーション中に使う「何も読んでいない」状態 */
export const EMPTY_READ_DATES: ReadDates = new Set<string>();

type StorageLike = Pick<Storage, "getItem" | "setItem">;

/** 別タブでの変更を受け取る先。ふだんは window */
interface StorageEventTarget {
  addEventListener(type: "storage", listener: (event: StorageEvent) => void): void;
  removeEventListener(type: "storage", listener: (event: StorageEvent) => void): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    // Cookie やサイトデータを無効にしていると、参照しただけで例外になるブラウザがある
    return null;
  }
}

/** 保存値を読む。壊れた値や読めないときは空として扱う */
export function parseReadDates(raw: string | null): ReadDates {
  if (!raw) return EMPTY_READ_DATES;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_READ_DATES;
    return new Set(
      parsed.filter(
        (value): value is string =>
          typeof value === "string" && ISO_DATE_RE.test(value),
      ),
    );
  } catch {
    return EMPTY_READ_DATES;
  }
}

export interface ReadStatusStore {
  /** 既読の日付の集合。同じ保存値のあいだは同じ参照を返す */
  getSnapshot: () => ReadDates;
  /** サーバー描画用。常に未読扱い */
  getServerSnapshot: () => ReadDates;
  subscribe: (onChange: () => void) => () => void;
  markRead: (isoDate: string) => void;
  markUnread: (isoDate: string) => void;
}

export function createReadStatusStore(
  getStorage: () => StorageLike | null = getDefaultStorage,
  eventTarget: StorageEventTarget | null = typeof window === "undefined" ? null : window,
): ReadStatusStore {
  const listeners = new Set<() => void>();
  // useSyncExternalStore は毎回同じ参照を返さないと無限に再描画するので、保存値ごとに結果を覚えておく
  let cachedRaw: string | null = null;
  let cachedDates: ReadDates = EMPTY_READ_DATES;

  function readRaw(): string | null {
    try {
      return getStorage()?.getItem(READ_DIGESTS_STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  function getSnapshot(): ReadDates {
    const raw = readRaw();
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedDates = parseReadDates(raw);
    }
    return cachedDates;
  }

  function notify() {
    for (const listener of listeners) listener();
  }

  function write(next: ReadDates) {
    try {
      getStorage()?.setItem(
        READ_DIGESTS_STORAGE_KEY,
        JSON.stringify([...next].sort()),
      );
    } catch {
      // 容量超過やプライベートモードで書けないときは、既読を諦めるだけにする
      return;
    }
    notify();
  }

  function onStorage(event: StorageEvent) {
    // 別のタブで既読が変わったときに、このタブの表示も合わせる
    if (event.key === null || event.key === READ_DIGESTS_STORAGE_KEY) notify();
  }

  return {
    getSnapshot,
    getServerSnapshot: () => EMPTY_READ_DATES,
    subscribe(onChange) {
      listeners.add(onChange);
      if (listeners.size === 1) eventTarget?.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(onChange);
        if (listeners.size === 0) eventTarget?.removeEventListener("storage", onStorage);
      };
    },
    markRead(isoDate) {
      if (!ISO_DATE_RE.test(isoDate)) return;
      const current = getSnapshot();
      if (current.has(isoDate)) return;
      write(new Set([...current, isoDate]));
    },
    markUnread(isoDate) {
      const current = getSnapshot();
      if (!current.has(isoDate)) return;
      const next = new Set(current);
      next.delete(isoDate);
      write(next);
    },
  };
}

/** アプリ全体で使うストア */
export const readStatusStore = createReadStatusStore();
