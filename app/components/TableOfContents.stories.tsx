import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import type { TocItem } from "../lib/digest/types";
import {
  DesktopTableOfContents,
  MobileTableOfContents,
} from "./TableOfContents";

const items: TocItem[] = [
  { level: 1, text: "概要", id: "sec-test-1" },
  { level: 1, text: "トレンドワードまとめ", id: "sec-test-2" },
  { level: 2, text: "1. テスト見出し1", id: "sec-test-3" },
  { level: 2, text: "2. テスト見出し2", id: "sec-test-4" },
  { level: 2, text: "3. テスト見出し3", id: "sec-test-5" },
];

const meta = {
  title: "Components/TableOfContents",
  component: DesktopTableOfContents,
  args: { items },
} satisfies Meta<typeof DesktopTableOfContents>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 画面幅が lg（1024px）以上のときだけ表示される */
export const デスクトップ: Story = {
  globals: { viewport: { value: "desktop", isRotated: false } },
};

/** 画面幅が lg（1024px）未満のときだけ表示される */
export const モバイル_閉じた状態: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  render: (args) => <MobileTableOfContents {...args} />,
};

export const モバイル_開いた状態: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  render: (args) => <MobileTableOfContents {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /目次/ }));
    await expect(canvas.getByRole("navigation", { name: "モバイル目次" })).toBeVisible();
  },
};
