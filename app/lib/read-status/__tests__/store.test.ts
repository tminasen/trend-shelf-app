import { describe, expect, test, vi } from "vitest";
import {
  createReadStatusStore,
  EMPTY_READ_DATES,
  parseReadDates,
  READ_DIGESTS_STORAGE_KEY,
} from "../store";

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    data,
  };
}

function createEventTarget() {
  const listeners = new Set<(event: StorageEvent) => void>();
  return {
    addEventListener: vi.fn((_type: string, listener: (event: StorageEvent) => void) => {
      listeners.add(listener);
    }),
    removeEventListener: vi.fn((_type: string, listener: (event: StorageEvent) => void) => {
      listeners.delete(listener);
    }),
    dispatch: (key: string | null) => {
      for (const listener of listeners) listener({ key } as StorageEvent);
    },
  };
}

describe("parseReadDates", () => {
  test("should return dates from a JSON array and drop values that are not YYYY-MM-DD", () => {
    // Given
    const raw = JSON.stringify(["2026-12-04", "bad", 1, null, "2026-12-03"]);

    // When
    const result = parseReadDates(raw);

    // Then
    expect([...result].sort()).toEqual(["2026-12-03", "2026-12-04"]);
  });

  test.each([null, "", "not json", "{}", '"2026-12-04"'])(
    "should treat %j as nothing read",
    (raw) => {
      expect(parseReadDates(raw)).toBe(EMPTY_READ_DATES);
    },
  );
});

describe("createReadStatusStore", () => {
  test("should save a read date and return it from the snapshot", () => {
    // Given
    const storage = createMemoryStorage();
    const store = createReadStatusStore(() => storage, null);

    // When
    store.markRead("2026-12-04");

    // Then
    expect(store.getSnapshot().has("2026-12-04")).toBe(true);
    expect(storage.data.get(READ_DIGESTS_STORAGE_KEY)).toBe('["2026-12-04"]');
  });

  test("should mark a date as unread again", () => {
    // Given
    const storage = createMemoryStorage({
      [READ_DIGESTS_STORAGE_KEY]: '["2026-12-03","2026-12-04"]',
    });
    const store = createReadStatusStore(() => storage, null);

    // When
    store.markUnread("2026-12-04");

    // Then
    expect([...store.getSnapshot()]).toEqual(["2026-12-03"]);
  });

  test("should return the same snapshot object while the stored value is unchanged", () => {
    // Given
    const storage = createMemoryStorage({ [READ_DIGESTS_STORAGE_KEY]: '["2026-12-04"]' });
    const store = createReadStatusStore(() => storage, null);

    // When / Then
    expect(store.getSnapshot()).toBe(store.getSnapshot());
  });

  test("should notify subscribers on change and not on a repeated mark", () => {
    // Given
    const storage = createMemoryStorage();
    const store = createReadStatusStore(() => storage, null);
    const onChange = vi.fn();
    const unsubscribe = store.subscribe(onChange);

    // When
    store.markRead("2026-12-04");
    store.markRead("2026-12-04");
    unsubscribe();
    store.markRead("2026-12-03");

    // Then
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test("should ignore dates that are not YYYY-MM-DD", () => {
    // Given
    const storage = createMemoryStorage();
    const store = createReadStatusStore(() => storage, null);

    // When
    store.markRead("../etc");

    // Then
    expect(storage.data.size).toBe(0);
  });

  test("should always return nothing read from the server snapshot", () => {
    // Given
    const storage = createMemoryStorage({ [READ_DIGESTS_STORAGE_KEY]: '["2026-12-04"]' });
    const store = createReadStatusStore(() => storage, null);

    // When / Then
    expect(store.getServerSnapshot()).toBe(EMPTY_READ_DATES);
  });

  test("should treat everything as unread and not throw when storage is unavailable or fails", () => {
    // Given
    const throwing = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
    };
    const noStorage = createReadStatusStore(() => null, null);
    const failing = createReadStatusStore(() => throwing, null);

    // When / Then
    expect(() => noStorage.markRead("2026-12-04")).not.toThrow();
    expect(noStorage.getSnapshot()).toBe(EMPTY_READ_DATES);
    expect(() => failing.markRead("2026-12-04")).not.toThrow();
    expect(failing.getSnapshot()).toBe(EMPTY_READ_DATES);
  });

  test("should notify subscribers when another tab changes the key", () => {
    // Given
    const storage = createMemoryStorage();
    const target = createEventTarget();
    const store = createReadStatusStore(() => storage, target);
    const onChange = vi.fn();
    const unsubscribe = store.subscribe(onChange);

    // When
    target.dispatch("other-key");
    target.dispatch(READ_DIGESTS_STORAGE_KEY);
    unsubscribe();

    // Then
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(target.removeEventListener).toHaveBeenCalledTimes(1);
  });
});
