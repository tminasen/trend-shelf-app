import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import type { RenderedDigest, TocItem } from "./types";

type HastRoot = Parameters<ReturnType<typeof rehypeSanitize>>[0];
type HastChild = HastRoot["children"][number];
type HastElement = Extract<HastChild, { type: "element" }>;

const NUMBERED_H2_RE = /^\s*(\d+)\.\s+(.*)$/;

function isElement(node: HastChild): node is HastElement {
  return node.type === "element";
}

function extractText(node: HastChild): string {
  if (node.type === "text") {
    return node.value;
  }
  if (isElement(node)) {
    return node.children.map(extractText).join("");
  }
  return "";
}

function enhanceNumberedH2(node: HastElement): void {
  const firstChild = node.children[0];
  if (!firstChild || firstChild.type !== "text") {
    return;
  }

  const match = NUMBERED_H2_RE.exec(firstChild.value);
  if (!match) {
    return;
  }

  const [, num = "", rest = ""] = match;
  const remainingChildren: HastElement["children"] = [];
  if (rest.length > 0) {
    remainingChildren.push({ type: "text", value: rest });
  }
  remainingChildren.push(...node.children.slice(1));
  if (remainingChildren.length === 0) {
    return;
  }

  node.children = [
    {
      type: "element",
      tagName: "span",
      properties: {
        className: ["digest-topic-badge"],
        "data-topic-number": num,
      },
      children: [{ type: "text", value: num }],
    },
    {
      type: "element",
      tagName: "span",
      properties: {
        className: ["digest-topic-title"],
      },
      children: remainingChildren,
    },
  ];
}

function createUniqueHeadingId(text: string, usedIds: Set<string>): string {
  const normalized = text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}_-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const base = `sec-${normalized || "section"}`;

  let candidate = base;
  let suffix = 2;
  while (usedIds.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix++;
  }
  usedIds.add(candidate);
  return candidate;
}

function decorateDigestTree(toc: TocItem[]) {
  const usedIds = new Set<string>();

  return () => (tree: HastRoot) => {
    const visit = (children: HastRoot["children"]) => {
      for (const child of children) {
        if (!isElement(child)) continue;

        if (child.tagName === "h1" || child.tagName === "h2") {
          const text = extractText(child).trim();
          if (text.length > 0) {
            const id = createUniqueHeadingId(text, usedIds);
            child.properties.id = id;
            toc.push({
              level: child.tagName === "h1" ? 1 : 2,
              text,
              id,
            });
            if (child.tagName === "h2") {
              enhanceNumberedH2(child);
            }
          }
        } else if (child.tagName === "a") {
          const href = child.properties?.href;
          if (typeof href === "string" && /^https?:\/\//i.test(href)) {
            child.properties.target = "_blank";
            child.properties.rel = ["noopener", "noreferrer"];
          }
        }

        if (child.children.length > 0) {
          visit(child.children);
        }
      }
    };

    visit(tree.children);
  };
}

export function renderDigestMarkdown(rawMarkdown: string): RenderedDigest {
  const toc: TocItem[] = [];
  const file = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSanitize)
    .use(decorateDigestTree(toc))
    .use(rehypeStringify)
    .processSync(rawMarkdown);

  return {
    html: String(file),
    toc,
  };
}
