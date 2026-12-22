import type { Meta, StoryObj } from "@storybook/react-vite";
import { withMemoryRouter } from "../stories/decorators";
import { createTestDigest, LONG_TEST_TEXT } from "../stories/fixtures";
import { DigestCard } from "./DigestCard";

const meta = {
  title: "Components/DigestCard",
  component: DigestCard,
  decorators: [withMemoryRouter],
  args: {
    digest: createTestDigest("2026-12-03"),
    isToday: false,
  },
} satisfies Meta<typeof DigestCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 通常: Story = {};

export const 今日の記事: Story = {
  args: {
    digest: createTestDigest("2026-12-04"),
    isToday: true,
  },
};

export const 見出しが1件: Story = {
  args: {
    digest: createTestDigest("2026-12-03", { topicCount: 1 }),
  },
};

export const 概要なし: Story = {
  args: {
    digest: createTestDigest("2026-12-03", { overview: "" }),
  },
};

export const 見出しなし: Story = {
  args: {
    digest: createTestDigest("2026-12-03", { topicCount: 0 }),
  },
};

export const 長い文言: Story = {
  args: {
    digest: createTestDigest("2026-12-03", {
      topicCount: 12,
      overview: LONG_TEST_TEXT,
    }),
  },
};

export const 既読: Story = {
  args: {
    isRead: true,
  },
};

export const 今日の記事を既読: Story = {
  args: {
    digest: createTestDigest("2026-12-04"),
    isToday: true,
    isRead: true,
  },
};
