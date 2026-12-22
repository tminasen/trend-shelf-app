import type { Meta, StoryObj } from "@storybook/react-vite";
import { AiBadge, ReadBadge, TodayBadge } from "./Badges";

const meta = {
  title: "Components/Badges",
  component: AiBadge,
} satisfies Meta<typeof AiBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AI生成: Story = {};

export const 今日: Story = {
  render: () => <TodayBadge />,
};

export const 既読: Story = {
  render: () => <ReadBadge />,
};

export const 並べて表示: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <TodayBadge />
      <ReadBadge />
      <AiBadge />
    </div>
  ),
};
