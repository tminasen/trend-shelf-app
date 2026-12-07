// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { links } from "../../../root";

const publicDir = resolve(process.cwd(), "public");
const manifest = JSON.parse(
  readFileSync(resolve(publicDir, "manifest.webmanifest"), "utf-8"),
) as {
  name: string;
  short_name: string;
  start_url: string;
  scope: string;
  display: string;
  icons: { src: string; sizes: string; purpose: string }[];
};

describe("Web アプリマニフェスト", () => {
  test("インストールに必要な項目がそろっている", () => {
    expect(manifest.name).toBe("trend-shelf");
    expect(manifest.short_name).toBe("trend-shelf");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
  });

  test("192px と 512px のアイコン、maskable のアイコンがある", () => {
    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);
  });

  test("アイコンのファイルが public/ にある", () => {
    for (const icon of manifest.icons) {
      expect(existsSync(resolve(publicDir, `.${icon.src}`))).toBe(true);
    }
    expect(existsSync(resolve(publicDir, "icons/apple-touch-icon.png"))).toBe(true);
    expect(existsSync(resolve(publicDir, "sw.js"))).toBe(true);
  });
});

describe("root の links", () => {
  test("Cloudflare Access の裏でも読めるよう、マニフェストを Cookie 付きで読み込む", () => {
    const manifestLink = links().find((link) => "rel" in link && link.rel === "manifest");
    expect(manifestLink).toMatchObject({
      href: "/manifest.webmanifest",
      crossOrigin: "use-credentials",
    });
  });

  test("Apple Touch Icon を指定している", () => {
    expect(links()).toContainEqual({
      rel: "apple-touch-icon",
      href: "/icons/apple-touch-icon.png",
    });
  });
});
