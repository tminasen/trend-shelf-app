import type { Meta, StoryObj } from "@storybook/react-vite";
import { createRoutesStub } from "react-router";
import { renderDigestMarkdown } from "../../lib/digest/markdown";
import DigestPage, { type DigestPageLoaderData } from "../../routes/digest";
import {
  createTestDigest,
  createTestDigestFromMarkdown,
  TEST_DIGEST_MARKDOWN,
  TEST_TODAY_ISO,
} from "../fixtures";

const meta = {
  title: "Pages/Digest",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** 記事ページ。loader の代わりにテストデータを渡す */
function createDigestStory(loaderData: DigestPageLoaderData): Story {
  const Stub = createRoutesStub([
    {
      path: "/digests/:date",
      Component: DigestPage as React.ComponentType<unknown>,
      HydrateFallback: () => null,
      loader: () => loaderData,
    },
  ]);
  const path = `/digests/${loaderData.detail.digest.date.iso}`;
  return { render: () => <Stub initialEntries={[path]} /> };
}

const rendered = renderDigestMarkdown(TEST_DIGEST_MARKDOWN);

export const 通常: Story = createDigestStory({
  detail: {
    digest: createTestDigestFromMarkdown("2026-12-03"),
    prev: createTestDigest("2026-12-02"),
    next: createTestDigest("2026-12-04"),
  },
  rendered,
  todayIso: TEST_TODAY_ISO,
});

export const 今日の記事: Story = createDigestStory({
  detail: {
    digest: createTestDigestFromMarkdown("2026-12-04"),
    prev: createTestDigest("2026-12-03"),
    next: null,
  },
  rendered,
  todayIso: TEST_TODAY_ISO,
});
