import type { Meta, StoryObj } from "@storybook/react-vite";
import { renderDigestMarkdown } from "../lib/digest/markdown";
import { TEST_DIGEST_MARKDOWN } from "./fixtures";

interface DigestProseProps {
  markdown: string;
}

/** 記事本文（.digest-prose）の見た目。アプリと同じ変換で Markdown を HTML にする */
function DigestProse({ markdown }: DigestProseProps) {
  const { html } = renderDigestMarkdown(markdown);
  return (
    <div
      className="digest-prose max-w-[720px]"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

const meta = {
  title: "Article/DigestProse",
  component: DigestProse,
  args: { markdown: TEST_DIGEST_MARKDOWN },
} satisfies Meta<typeof DigestProse>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 記事本文: Story = {};
