// Docs pages are MDX files in src/content/docs/; the path is the URL
// (index.mdx is /docs). Front matter `section` and `order` set the sidebar and
// prev/next order. See docs/mdx.md.

import { cacheLife } from "next/cache";

import { docFrontmatter, parseFrontmatter } from "@/lib/mdx/schema";
import { contentPath, fileToSlug, importContent, listContentFiles, readContentSource } from "@/lib/mdx/load";
import { mdxToMarkdown } from "@/lib/mdx/to-markdown";
import type { DocNavItem, DocPageMeta } from "@/lib/types";

type DocPage = DocPageMeta & { file: string; section: string; order: number };

/**
 * Docs slugs that would collide with a route under /docs (src/app/docs/index.json).
 * A content file with one of these slugs fails the build.
 */
const reservedDocSlugs = new Set(["index.json"]);

export function docHref(slug: string) {
  return slug ? `/docs/${slug}` : "/docs";
}

/** The page as plain Markdown, served by src/app/docs-md via a rewrite in next.config.ts. */
export function docMarkdownHref(slug: string) {
  return `${docHref(slug)}.md`;
}

/** Every page in reading order: by section (lowest `order` first), then `order`, then title. */
async function getDocPages(): Promise<DocPage[]> {
  "use cache";
  cacheLife("max");
  const files = await listContentFiles("docs");
  const pages = await Promise.all(
    files.map(async (file) => {
      const mod = await importContent("docs", file);
      const frontmatter = parseFrontmatter(docFrontmatter, mod.frontmatter, contentPath("docs", file));
      return { ...frontmatter, slug: fileToSlug(file), file, toc: mod.toc };
    }),
  );

  const reserved = pages.find((page) => reservedDocSlugs.has(page.slug));
  if (reserved) {
    throw new Error(`${contentPath("docs", reserved.file)}: "/docs/${reserved.slug}" is reserved for a site route; rename the file.`);
  }

  const sectionRank = new Map<string, number>();
  for (const page of pages) {
    sectionRank.set(page.section, Math.min(sectionRank.get(page.section) ?? Infinity, page.order));
  }

  return pages.sort(
    (a, b) =>
      sectionRank.get(a.section)! - sectionRank.get(b.section)! ||
      a.section.localeCompare(b.section) ||
      a.order - b.order ||
      a.title.localeCompare(b.title),
  );
}

/** Takes the `[[...slug]]` segments; `undefined` is the docs home. */
export async function getDoc(segments: string[] = []) {
  const pages = await getDocPages();
  const slug = segments.join("/");
  const index = pages.findIndex((page) => page.slug === slug);
  if (index === -1) return undefined;

  const { file, section, slug: pageSlug, title, description, toc } = pages[index];
  const meta: DocPageMeta = { slug: pageSlug, title, description, toc };
  const link = (page: DocPage | undefined) => page && { title: page.title, href: docHref(page.slug) };
  const mod = await importContent("docs", file);

  return {
    meta,
    Content: mod.default,
    section,
    prev: link(pages[index - 1]),
    next: link(pages[index + 1]),
  };
}

/** The page as plain Markdown, for "Copy page" and `/docs/{slug}.md`. */
export async function getDocMarkdown(segments: string[] = []) {
  "use cache";
  cacheLife("max");
  const slug = segments.join("/");
  const page = (await getDocPages()).find((p) => p.slug === slug);
  if (!page) return undefined;

  const file = contentPath("docs", page.file);
  return mdxToMarkdown(await readContentSource("docs", page.file), page, file);
}

export async function getDocSlugs() {
  return (await getDocPages()).map((page) => page.slug);
}

export async function getDocsNav(): Promise<DocNavItem[]> {
  const nav: DocNavItem[] = [];
  for (const page of await getDocPages()) {
    let section = nav.find((item) => item.title === page.section);
    if (!section) nav.push((section = { title: page.section, items: [] }));
    section.items!.push({ title: page.title, href: docHref(page.slug) });
  }
  return nav;
}

/** One page in `/docs/index.json` (CONTRACT-053 in the overseer's integration-contracts.md). */
export type DocsIndexPage = {
  slug: string;
  /** Site-relative: `/docs` or `/docs/{slug}`. */
  path: string;
  title: string;
  /** `""` when the page has no description. */
  description: string;
  section: string;
  order: number;
  headings: { depth: number; text: string; id: string }[];
  /** The same body `/docs/{slug}.md` serves. */
  markdown: string;
};

export type DocsIndex = { version: 1; generated_at: string; pages: DocsIndexPage[] };

/**
 * Every docs page with its Markdown, in reading order: the body of `/docs/index.json`,
 * which the backend's `search_docs` / `get_doc` tools read, and the source of `/llms.txt`.
 * Cached so the build prerenders it; `generated_at` is the build time.
 */
export async function getDocsIndex(): Promise<DocsIndex> {
  "use cache";
  cacheLife("max");
  const pages = await getDocPages();
  return {
    version: 1,
    generated_at: new Date().toISOString(),
    pages: await Promise.all(
      pages.map(async (page) => {
        const markdown = await getDocMarkdown(page.slug ? page.slug.split("/") : []);
        if (markdown === undefined) throw new Error(`No Markdown for docs page "${page.slug}"`);
        return {
          slug: page.slug,
          path: docHref(page.slug),
          title: page.title,
          description: page.description ?? "",
          section: page.section,
          order: page.order,
          headings: (page.toc ?? [])
            .filter((item) => item.depth === 2 || item.depth === 3)
            .map((item) => ({ depth: item.depth, text: item.title, id: item.id })),
          markdown,
        };
      }),
    ),
  };
}
