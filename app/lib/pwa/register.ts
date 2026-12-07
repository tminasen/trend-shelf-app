// Service Worker を登録する（MTH-140）。
// 開発サーバーでは登録しない。古いキャッシュが残って変更が見えなくなるのを避けるため。
export const SERVICE_WORKER_URL = "/sw.js";

export function registerServiceWorker(
  nav: Navigator | undefined = typeof navigator === "undefined" ? undefined : navigator,
  enabled: boolean = import.meta.env.PROD,
): void {
  if (!enabled || !nav || !("serviceWorker" in nav)) return;

  nav.serviceWorker
    .register(SERVICE_WORKER_URL, { scope: "/" })
    .catch((error: unknown) => {
      // 登録に失敗してもアプリは普通に使えるので、ログだけ残す
      console.warn("Service Worker の登録に失敗しました", error);
    });
}
