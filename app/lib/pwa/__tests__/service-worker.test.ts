// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { beforeEach, describe, expect, test, vi } from "vitest";

const ORIGIN = "https://trend-shelf.example.workers.dev";
const source = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf-8");

interface FakeRequest {
  method: string;
  url: string;
  mode: string;
}

interface FakeResponse {
  ok: boolean;
  type: string;
  redirected: boolean;
  body: string;
  clone(): FakeResponse;
}

function response(
  body: string,
  init: Partial<Pick<FakeResponse, "ok" | "type" | "redirected">> = {},
): FakeResponse {
  const res: FakeResponse = {
    ok: init.ok ?? true,
    type: init.type ?? "basic",
    redirected: init.redirected ?? false,
    body,
    clone: () => ({ ...res }),
  };
  return res;
}

function keyOf(input: string | FakeRequest): string {
  return typeof input === "string" ? input : input.url;
}

// Cache Storage の最小限の偽物
function createCacheStorage() {
  const stores = new Map<string, Map<string, FakeResponse>>();
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name)!;
    return {
      put: async (key: string | FakeRequest, value: FakeResponse) => {
        store.set(keyOf(key), value);
      },
      match: async (key: string | FakeRequest) => store.get(keyOf(key)),
      keys: async () => Array.from(store.keys()),
      delete: async (key: string | FakeRequest) => store.delete(keyOf(key)),
    };
  };
  return {
    stores,
    open,
    keys: async () => Array.from(stores.keys()),
    delete: async (name: string) => stores.delete(name),
    match: async (key: string | FakeRequest, options?: { cacheName?: string }) => {
      const names = options?.cacheName ? [options.cacheName] : Array.from(stores.keys());
      for (const name of names) {
        const hit = stores.get(name)?.get(keyOf(key));
        if (hit) return hit;
      }
      return undefined;
    },
  };
}

type Listener = (event: unknown) => void;

function loadServiceWorker() {
  const listeners = new Map<string, Listener>();
  const caches = createCacheStorage();
  const fetchMock = vi.fn<(request: FakeRequest) => Promise<FakeResponse>>();
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, listener: Listener) => listeners.set(type, listener),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn().mockResolvedValue(undefined) },
  };
  runInNewContext(source, { self, caches, fetch: fetchMock, URL, console, Promise });

  async function dispatchFetch(request: FakeRequest) {
    let responded: Promise<FakeResponse> | undefined;
    const pending: Promise<unknown>[] = [];
    listeners.get("fetch")!({
      request,
      respondWith: (p: Promise<FakeResponse>) => {
        responded = p;
      },
      waitUntil: (p: Promise<unknown>) => pending.push(p),
    });
    if (!responded) return { handled: false as const };
    try {
      const result = await responded;
      await Promise.all(pending);
      return { handled: true as const, response: result };
    } catch (error) {
      await Promise.all(pending);
      return { handled: true as const, error };
    }
  }

  async function activate() {
    const pending: Promise<unknown>[] = [];
    listeners.get("activate")!({ waitUntil: (p: Promise<unknown>) => pending.push(p) });
    await Promise.all(pending);
  }

  return { caches, fetchMock, self, dispatchFetch, activate };
}

const navigate = (path: string): FakeRequest => ({
  method: "GET",
  url: `${ORIGIN}${path}`,
  mode: "navigate",
});

describe("Service Worker（public/sw.js）", () => {
  let sw: ReturnType<typeof loadServiceWorker>;

  beforeEach(() => {
    sw = loadServiceWorker();
  });

  test("ページはネットワークから取り、成功した応答をキャッシュに残す", async () => {
    sw.fetchMock.mockResolvedValue(response("最新の一覧"));
    const result = await sw.dispatchFetch(navigate("/"));
    expect(result).toMatchObject({ handled: true, response: { body: "最新の一覧" } });
    expect(sw.caches.stores.get("trend-shelf-pages-v1")?.get("/")?.body).toBe("最新の一覧");
  });

  test("キャッシュがあってもネットワークを優先する（新しい記事が見える）", async () => {
    sw.fetchMock.mockResolvedValueOnce(response("12/6 までの一覧"));
    await sw.dispatchFetch(navigate("/"));
    sw.fetchMock.mockResolvedValueOnce(response("12/7 を含む一覧"));
    const result = await sw.dispatchFetch(navigate("/"));
    expect(result).toMatchObject({ response: { body: "12/7 を含む一覧" } });
  });

  test("オフラインのときはキャッシュしたページを返す", async () => {
    sw.fetchMock.mockResolvedValueOnce(response("記事"));
    await sw.dispatchFetch(navigate("/digests/2026-12-07"));
    sw.fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const result = await sw.dispatchFetch(navigate("/digests/2026-12-07"));
    expect(result).toMatchObject({ response: { body: "記事" } });
  });

  test("Access のログイン画面へのリダイレクトはキャッシュしない", async () => {
    sw.fetchMock.mockResolvedValueOnce(response("", { ok: false, type: "opaqueredirect" }));
    const result = await sw.dispatchFetch(navigate("/"));
    expect(result).toMatchObject({ response: { type: "opaqueredirect" } });

    sw.fetchMock.mockResolvedValueOnce(response("ログイン画面", { redirected: true }));
    await sw.dispatchFetch(navigate("/digests/2026-12-07"));

    expect(sw.caches.stores.get("trend-shelf-pages-v1")?.size ?? 0).toBe(0);
  });

  test("エラー応答はキャッシュしない", async () => {
    sw.fetchMock.mockResolvedValueOnce(response("Not Found", { ok: false }));
    await sw.dispatchFetch(navigate("/digests/1999-01-01"));
    expect(sw.caches.stores.get("trend-shelf-pages-v1")?.size ?? 0).toBe(0);
  });

  test("React Router のデータ（.data）も network-first で扱う", async () => {
    sw.fetchMock.mockResolvedValueOnce(response("data"));
    const request = {
      method: "GET",
      url: `${ORIGIN}/digests/2026-12-07.data?_routes=routes%2Fdigest`,
      mode: "cors",
    };
    const result = await sw.dispatchFetch(request);
    expect(result).toMatchObject({ handled: true, response: { body: "data" } });
    expect(
      sw.caches.stores
        .get("trend-shelf-pages-v1")
        ?.has("/digests/2026-12-07.data?_routes=routes%2Fdigest"),
    ).toBe(true);
  });

  test("ハッシュ付きの /assets/ は cache-first", async () => {
    const request = { method: "GET", url: `${ORIGIN}/assets/root-abc.js`, mode: "no-cors" };
    sw.fetchMock.mockResolvedValueOnce(response("js"));
    await sw.dispatchFetch(request);
    await sw.dispatchFetch(request);
    expect(sw.fetchMock).toHaveBeenCalledTimes(1);
  });

  test("Access の処理（/cdn-cgi/）、ほかのオリジン、GET 以外には触れない", async () => {
    expect(await sw.dispatchFetch(navigate("/cdn-cgi/access/authorized"))).toEqual({
      handled: false,
    });
    expect(
      await sw.dispatchFetch({
        method: "GET",
        url: "https://fonts.googleapis.com/css2?family=Noto+Sans+JP",
        mode: "no-cors",
      }),
    ).toEqual({ handled: false });
    expect(
      await sw.dispatchFetch({ method: "POST", url: `${ORIGIN}/`, mode: "navigate" }),
    ).toEqual({ handled: false });
    expect(sw.fetchMock).not.toHaveBeenCalled();
  });

  test("activate で古いバージョンのキャッシュを消す", async () => {
    await sw.caches.open("trend-shelf-pages-v0");
    await sw.caches.open("trend-shelf-pages-v1");
    await sw.caches.open("unrelated-cache");
    await sw.activate();
    expect(Array.from(sw.caches.stores.keys()).sort()).toEqual([
      "trend-shelf-pages-v1",
      "unrelated-cache",
    ]);
    expect(sw.self.clients.claim).toHaveBeenCalled();
  });
});
