import type { StorybookConfig } from "@storybook/react-vite";

// Storybook（コンポーネントの見た目を単体で確かめるためのもの）。
// アプリ本体の vite.config.ts は Void と React Router のプラグインを含み、
// Storybook では動かないため、Storybook 専用の Vite 設定（.storybook/vite.config.ts）を使う。
const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../app/**/*.stories.@(ts|tsx)"],
  core: {
    builder: {
      name: "@storybook/builder-vite",
      options: { viteConfigPath: ".storybook/vite.config.ts" },
    },
    disableTelemetry: true,
  },
};

export default config;
