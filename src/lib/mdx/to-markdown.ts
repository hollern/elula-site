// Turns an MDX source file into plain Markdown for "Copy page" and the `.md`
// routes. Front matter becomes an h1 and lead paragraph, <Callout> becomes a
// GitHub alert, <CodeBlock> becomes a fenced block, and MDX comments and
// imports are dropped. See docs/mdx.md.

import type { Blockquote, Code, PhrasingContent, Root, RootContent } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx-jsx";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { SKIP, visit } from "unist-util-visit";

/** Callout variant → GitHub alert type (the reverse of remark-callouts). */
const alertTypes: Record<string, string> = {
  note: "NOTE",
  tip: "TIP",
  warning: "WARNING",
  danger: "CAUTION",
};

type Header = { title: string; description?: string };

export async function mdxToMarkdown(source: string, header: Header, file: string) {
  const processor = unified()
    .use(remarkParse)
    .use(remarkFrontmatter)
    .use(remarkGfm)
    .use(remarkMdx)
    .use(remarkStringify, { bullet: "-", rule: "-" });

  const tree = processor.parse(source) as Root;
  transform(tree, file);

  const intro: RootContent[] = [
    { type: "heading", depth: 1, children: [{ type: "text", value: header.title }] },
  ];
  if (header.description) {
    intro.push({ type: "paragraph", children: [{ type: "text", value: header.description }] });
  }
  tree.children.unshift(...intro);

  return processor.stringify(tree);
}

function transform(tree: Root, file: string) {
  visit(tree, (node, index, parent) => {
    if (!parent || index === undefined) return;

    switch (node.type) {
      case "yaml":
      case "mdxjsEsm":
      case "mdxFlowExpression":
      case "mdxTextExpression":
        parent.children.splice(index, 1);
        return [SKIP, index];
      case "mdxJsxFlowElement":
        parent.children[index] = jsxToMarkdown(node, file);
        return;
      case "blockquote":
        keepAlertMarker(node);
        return;
      case "mdxJsxTextElement":
        throw new Error(`${file}: <${node.name}> has no Markdown equivalent. Add it to src/lib/mdx/to-markdown.ts.`);
    }
  });
}

const alertMarker = /^\[!(NOTE|IMPORTANT|TIP|WARNING|CAUTION)\]/;

/** Alerts written as `> [!TIP]` in the source would otherwise be escaped to `\[!TIP]`. */
function keepAlertMarker(node: Blockquote) {
  const paragraph = node.children[0];
  const text = paragraph?.type === "paragraph" ? paragraph.children[0] : undefined;
  const match = text?.type === "text" ? alertMarker.exec(text.value) : null;
  if (!match || paragraph?.type !== "paragraph" || text?.type !== "text") return;

  text.value = text.value.slice(match[0].length);
  paragraph.children.unshift({ type: "html", value: match[0] });
}

/** Every component in src/mdx-components.tsx needs a case here. */
function jsxToMarkdown(node: MdxJsxFlowElement, file: string): Blockquote | Code {
  switch (node.name) {
    case "Callout":
      return calloutToAlert(node);
    case "CodeBlock":
      return codeBlockToFence(node);
    default:
      throw new Error(`${file}: <${node.name}> has no Markdown equivalent. Add it to src/lib/mdx/to-markdown.ts.`);
  }
}

/** A string attribute, or a `{"…"}` / `{`…`}` literal. Other expressions read as undefined. */
function attribute(node: MdxJsxFlowElement, name: string) {
  const attr = node.attributes.find((a) => a.type === "mdxJsxAttribute" && a.name === name);
  if (typeof attr?.value === "string") return attr.value;
  const literal = attr?.value && /^\s*(["'`])([\s\S]*)\1\s*$/.exec(attr.value.value);
  return literal ? literal[2] : undefined;
}

function codeBlockToFence(node: MdxJsxFlowElement): Code {
  const filename = attribute(node, "filename");
  return {
    type: "code",
    lang: attribute(node, "lang"),
    meta: filename ? `title="${filename}"` : undefined,
    value: attribute(node, "code") ?? "",
  };
}

function calloutToAlert(node: MdxJsxFlowElement): Blockquote {
  const type = alertTypes[attribute(node, "variant") ?? "note"] ?? "NOTE";
  const title = attribute(node, "title");

  // `html` is written out as is, so the marker isn't escaped to `\[!NOTE]`.
  const marker: PhrasingContent[] = [{ type: "html", value: `[!${type}]` }];
  if (title) marker.push({ type: "text", value: "\n" }, { type: "strong", children: [{ type: "text", value: title }] });

  return {
    type: "blockquote",
    children: [{ type: "paragraph", children: marker }, ...(node.children as Blockquote["children"])],
  };
}
