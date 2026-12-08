import type { Meta, StoryObj } from "@storybook/react-vite";
import { withMemoryRouter } from "../stories/decorators";
import { Header } from "./Header";

const meta = {
  title: "Components/Header",
  component: Header,
  decorators: [withMemoryRouter],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 通常: Story = {};
