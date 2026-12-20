// Every docs page as JSON, Markdown included, prerendered at build. The
// backend's search_docs / get_doc tools (the in-app assistant and MCP) read it:
// CONTRACT-053 in the overseer's integration-contracts.md. Adding fields is
// fine; removing or renaming one needs a `version` bump. See docs/content-templates.md.

import { getDocsIndex } from "@/lib/docs";

export async function GET() {
  return Response.json(await getDocsIndex());
}
