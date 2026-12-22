import { useSyncExternalStore } from "react";
import { readStatusStore, type ReadDates, type ReadStatusStore } from "./store";

/**
 * 既読の日付の集合を返す。
 * サーバー描画とハイドレーション中は getServerSnapshot（空＝未読扱い）を使い、
 * ハイドレーションのあとに localStorage の値で描き直すので、表示の食い違いが起きない。
 */
export function useReadDates(store: ReadStatusStore = readStatusStore): ReadDates {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
}
