// /llms.txt (https://llmstxt.org): the docs as a Markdown link list for outside
// LLM tools, each link pointing at the page's `.md` export. Prerendered at
// build. See docs/content-templates.md.

import { docs, site } from "@/lib/content";
import { docMarkdownHref, getDocsIndex } from "@/lib/docs";

export async function GET() {
  const { pages } = await getDocsIndex();

  const lines = [`# ${site.name}`, "", `> ${docs.metadata.description}`, "", "## Docs"];
  let section: string | undefined;
  for (const page of pages) {
    if (page.section !== section) {
      section = page.section;
      lines.push("", `### ${section}`, "");
    }
    const link = `- [${page.title}](${docMarkdownHref(page.slug)})`;
    lines.push(page.description ? `${link}: ${page.description}` : link);
  }

  return new Response(`${lines.join("\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
