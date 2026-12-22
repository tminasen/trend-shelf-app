import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ReadToggle } from "./ReadToggle";

const meta = {
  title: "Components/ReadToggle",
  component: ReadToggle,
  args: {
    isRead: true,
    onToggle: fn(),
  },
} satisfies Meta<typeof ReadToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 既読: Story = {};

export const 未読: Story = {
  args: { isRead: false },
};
