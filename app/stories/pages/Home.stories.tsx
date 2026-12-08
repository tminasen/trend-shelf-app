import type { Meta, StoryObj } from "@storybook/react-vite";
import { createRoutesStub } from "react-router";
import Home, { type HomeLoaderData } from "../../routes/home";
import { createTestDigest, TEST_TODAY_ISO } from "../fixtures";

const meta = {
  title: "Pages/Home",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** 一覧ページ。loader の代わりにテストデータを渡す */
function createHomeStory(loaderData: HomeLoaderData): Story {
  const Stub = createRoutesStub([
    {
      path: "/",
      Component: Home as React.ComponentType<unknown>,
      HydrateFallback: () => null,
      loader: () => loaderData,
    },
  ]);
  return { render: () => <Stub initialEntries={["/"]} /> };
}

export const 記事あり: Story = createHomeStory({
  digests: [
    createTestDigest("2026-12-04"),
    createTestDigest("2026-12-03", { topicCount: 1 }),
    createTestDigest("2026-12-02", { overview: "" }),
    createTestDigest("2026-12-01", { topicCount: 5 }),
  ],
  todayIso: TEST_TODAY_ISO,
});

export const 記事なし: Story = createHomeStory({
  digests: [],
  todayIso: TEST_TODAY_ISO,
});

/** 10件を超えると「前の記事をもっと見る」ボタンが出る */
export const 記事が多い: Story = createHomeStory({
  digests: Array.from({ length: 12 }, (_, i) =>
    createTestDigest(`2026-12-${String(12 - i).padStart(2, "0")}`),
  ),
  todayIso: "2026-12-12",
});
