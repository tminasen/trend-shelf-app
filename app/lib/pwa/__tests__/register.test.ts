import { describe, expect, test, vi } from "vitest";
import { registerServiceWorker, SERVICE_WORKER_URL } from "../register";

function createNavigator(register = vi.fn().mockResolvedValue({})) {
  return { nav: { serviceWorker: { register } } as unknown as Navigator, register };
}

describe("registerServiceWorker", () => {
  test("本番では /sw.js をルートのスコープで登録する", () => {
    const { nav, register } = createNavigator();
    registerServiceWorker(nav, true);
    expect(register).toHaveBeenCalledWith(SERVICE_WORKER_URL, { scope: "/" });
  });

  test("開発中は登録しない", () => {
    const { nav, register } = createNavigator();
    registerServiceWorker(nav, false);
    expect(register).not.toHaveBeenCalled();
  });

  test("Service Worker に対応していないブラウザでは何もしない", () => {
    expect(() => registerServiceWorker({} as Navigator, true)).not.toThrow();
    expect(() => registerServiceWorker(undefined, true)).not.toThrow();
  });

  test("登録に失敗しても例外を投げない", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { nav } = createNavigator(vi.fn().mockRejectedValue(new Error("boom")));
    registerServiceWorker(nav, true);
    await vi.waitFor(() => expect(warn).toHaveBeenCalled());
    warn.mockRestore();
  });
});
