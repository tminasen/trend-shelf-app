import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Storybook 専用の Vite 設定。Tailwind CSS だけを使う。
export default defineConfig({
  plugins: [tailwindcss()],
});
