import type { Decorator } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";

/** Link を含むコンポーネント用。ルーターの中で描画する */
export const withMemoryRouter: Decorator = (Story) => (
  <MemoryRouter>
    <Story />
  </MemoryRouter>
);
