import type { Meta, StoryObj } from "@storybook/react-vite";
import { withMemoryRouter } from "../stories/decorators";
import { createTestDigest } from "../stories/fixtures";
import { DigestPager } from "./DigestPager";

const prev = createTestDigest("2026-12-02");
const next = createTestDigest("2026-12-04");

const meta = {
  title: "Components/DigestPager",
  component: DigestPager,
  decorators: [withMemoryRouter],
  args: { prev, next },
} satisfies Meta<typeof DigestPager>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 前後あり: Story = {};

export const 前の日だけ: Story = {
  args: { next: null },
};

export const 次の日だけ: Story = {
  args: { prev: null },
};

export const 前後なし: Story = {
  args: { prev: null, next: null },
};
