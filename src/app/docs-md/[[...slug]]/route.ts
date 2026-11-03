// Serves each docs page as plain Markdown. next.config.ts rewrites
// /docs/{slug}.md (and /docs.md) here; the page itself links to it from
// "View as Markdown". See docs/content-templates.md.

import { getDocMarkdown, getDocSlugs } from "@/lib/docs";

export async function generateStaticParams() {
  return (await getDocSlugs()).map((slug) => ({ slug: slug ? slug.split("/") : [] }));
}

export async function GET(_request: Request, { params }: RouteContext<"/docs-md/[[...slug]]">) {
  const { slug = [] } = await params;
  const markdown = await getDocMarkdown(slug);
  if (markdown === undefined) return new Response("Not found", { status: 404 });

  // text/plain so browsers show it in the tab rather than downloading it.
  return new Response(markdown, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
