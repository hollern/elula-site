# CLAUDE.md

## Project
Marketing site for Elula: SaaS landing page, blog, and docs.
Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui.

## Commands
- `yarn dev` — start dev server
- `yarn build` — production build (run before finishing any task)
- `yarn lint` — lint
- Add shadcn components with `npx shadcn@latest add <name>` (Yarn 1, so no `yarn dlx`)
- The shadcn MCP server (`.mcp.json`) lets Claude sessions browse and add registry components

## Page concepts
- The site will initially serve three primary purposes: the marketing/landing experience (e.g., homepage, pricing, features), the blog, and the product documentation.
- These areas should share a cohesive overall brand, design language, and visual identity, while still feeling distinct and purpose-built.
- The navigation, page structure, and user experience can vary between the landing page, blog, and docs to reflect their different purposes.

## Structure
- `src/app/` — routes, layouts, metadata
- `src/components/ui/` — generated shadcn primitive components; don't hand-edit unless necessary
- `src/components/common/` — business level wrappers of ui components
- `src/components/layout` — general layout components; we need to have initial layouts for home page, blog, and docs
- `src/components/sections/` — landing page sections, one per file
- `src/lib/content.ts` — all marketing copy, features, pricing, FAQs as data
- `src/content/` — blog posts and docs pages as MDX files, compiled by `@next/mdx` and collected by `src/lib/blog.ts` and `src/lib/docs.ts`
- `src/hooks/` — reusable logic to be used throughout the application
- `src/lib` — utilities

## Conventions
- Server components by default; add `"use client"` only for interactivity
- Use existing shadcn components before writing custom UI
- Style with Tailwind utilities and theme tokens (`bg-background`, `text-muted-foreground`), never hardcoded colors
- Icons from `lucide-react`
- Images via `next/image`; one `h1` per page
- Keep copy out of JSX; put it in `src/lib/content.ts`
- Must work in light and dark mode and on mobile

### Keep the component library in check
- Don't restyle a shared component (`ui/` or `common/`) with one-off `className` overrides for a single page or section. Colors, borders, radius, typography and shadows are the component's job.
- `className` on a shared component is for placement only: margin, width, grid or flex placement.
- If a page needs a different look:
  1. Use an existing variant or prop.
  2. If the look will be reused, add a named variant or prop to the component (like `Hero tone="dark"`) and document it in `docs/business-components.md`.
  3. Otherwise, push back on the design rather than adding a bespoke override.
- Don't duplicate a component's styles in a page or section file. Extend the component instead.

## Documentation
- Create md files to document important design decisions, processes, workflows, and other items that may got lost when context is cleared.
- Save these md files in the `docs` directory of this project.
- Add references into this `CLAUDE.md` file to be added into context when needed.

### Reference docs
- `docs/ui-components.md`: read before adding or changing UI components. Covers shadcn setup (radix-nova, `cn` package), theme tokens, dark mode, the `ui/` vs `common/` split, the Data Table (TanStack Table v9 API) and the `/dev/ui` preview page.
- `docs/business-components.md`: read before building pages or changing `src/components/common`. Catalogs the layout, shell, landing, blog and docs components, the `/dev/components` preview, and gotchas (Cache Components and the clock, Shiki, Prose tokens, status tokens).
- `docs/marketing-pages.md`: read before changing the home or pricing pages, `src/components/sections/` or the marketing layout. Covers the `(marketing)` route group, `MarketingLayout`, the section map and anchors, and the `PlanComparison` table.
- `docs/product-pages.md`: read before changing `/product/[slug]`, `src/lib/product-content.ts` or `src/components/sections/product/`. Covers the product page template, its section order, how to add a product and the Product nav dropdown.
- `docs/content-templates.md`: read before changing blog or docs pages, `src/content/`, `src/lib/blog.ts`, `src/lib/docs.ts` or the blog/docs templates. Covers the content slot, content entries, `BlogPostTemplate`, `DocsPageTemplate`, `DocsLayout`, the docs Markdown export ("Copy page", `/docs/{slug}.md`), the docs index `/docs/index.json` (read by the backend's assistant and MCP docs tools, CONTRACT-053) and `/llms.txt`, and how to add a post or docs page.
- `docs/mdx.md`: read before changing `next.config.ts` MDX options, `src/mdx-components.tsx` or `src/lib/mdx/`. Covers the `@next/mdx` pipeline, local plugins (callouts, code blocks, TOC), the MDX → Markdown export (`src/lib/mdx/to-markdown.ts`), Turbopack plugin rules, caching and front matter validation.
- `docs/content-authoring.md`: the contract for writing blog and docs MDX (file paths, front matter, callouts, code, allowed components, MDX syntax rules). Update it whenever the schema or the components map changes.
- `docs/ui-primitives-plan.md`: the original plan for the baseline primitives, now implemented.

## Cross-Project Coordination
This repository is coordinated by the overseer at `/Users/conor/Overseer/elula-overseer`. When working as the `documentation` (product docs) or `marketing` (marketing pages, blog) agent, follow `/Users/conor/Overseer/elula-overseer/coordination/messaging-protocol.md`:
- At session start, read your inbox: `/Users/conor/Overseer/elula-overseer/coordination/messages/<documentation|marketing>/`.
- Need something from another codebase? Message its owning agent (`/Users/conor/Overseer/elula-overseer/coordination/agent-registry.md`) instead of editing that repository.
- Before finishing, resolve handled messages, write a handoff (`/Users/conor/Overseer/elula-overseer/templates/agent-handoff.md`) for work another agent depends on, and update your task in `/Users/conor/Overseer/elula-overseer/coordination/work-assignments.md`.
- Changes to an API or shared data shape another codebase consumes must also update `/Users/conor/Overseer/elula-overseer/coordination/integration-contracts.md`.
