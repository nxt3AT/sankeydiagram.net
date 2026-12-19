# SankeyDiagram.net

Generates Sankey diagrams from a plain-text input, entirely in the browser. TanStack Start prerendered to static files (no server, deployed as `dist/client` on Cloudflare Pages), React, TypeScript, a custom SVG renderer (no charting library).

## Commands

```bash
pnpm build          # production build + prerender
pnpm test [file]    # Vitest (jsdom)
pnpm check          # typecheck + lint fixes
pnpm format         # Oxfmt
```

## Input syntax

```text
// comment (also a line starting with ')
salary [100] budget              // SOURCE [AMOUNT] TARGET, one flow per line
budget [(30*2)] rent [#e11d48]   // math in parentheses, optional flow colour (CSS name or #hex)
budget [?] food                  // what the target still needs: its outflows minus fixed inflows
budget [fill] savings            // what is left of the source after its other outflows
budget [green]                   // node colour line
```

Names are case-sensitive, amounts accept `1,500.50`, `1,5` and a currency symbol, loops are allowed, self-loops are an issue. `parseDiagram` (`src/lib/sankey/parser.ts`) returns `{flows, nodeColors, issues}` and never throws; every unreadable line or semantic problem becomes an issue. Grammar: `syntax.ts` (bracket scans, not one big regex, so long lines stay linear). `[?]`/`[fill]` resolution: `resolve.ts` (iterative, cycles resolve to 0 with an issue).

## Compatibility with v1 (must not break)

- Every v1 share link keeps working: `readShareUrl` in `share-link.ts`, fixtures in `v1-links.fixture.ts`. Links are `?content=` (lz-string `compressToBase64`) plus non-default `sankey-settings-<id>` params and `sankey-node-positions`.
- v1 stored enums as indexes: `v1Order` in the setting definition (palette index 0 is `classic`). A line starting with `"positions":` ends parsing.
- Setting ids are part of share links and localStorage; never rename one.

## Where things live

- `src/lib/sankey/settings.ts`: the one definition of every setting; types, defaults, validation and the Settings tab are derived from it.
- `src/lib/sankey-context.tsx`: all editor state (input, settings, node positions, backup, notice). `editor-state.ts` persists it to localStorage and reads share links; its multi-tab merge rules are covered by tests.
- Rendering pipeline: `layout/` (`layoutSankey` expensive, `placeLayout` cheap per drag frame) → `render/scene.ts` (`prepareScene` / `placeScene` → plain-data `Scene`) → `SankeySvg` draws a `Scene` and nothing else. `SankeyDiagram` wraps it for the interactive editor. `StaticSankey` displays the prerendered SVG in an `<img>` on content pages.
- Exports: `download.ts` serialises a clean copy of the `<svg>`. It strips `data-*`, inline styles and classes, so all interaction state must live there, and zoom is a CSS transform on a wrapper, never on the `<svg>`.
- Text widths come from measured Geist advances (`render/text-metrics.ts`), never canvas measuring, so prerender and client agree.

## Content pages

Every `content/**/*.mdx` is a page at its path; routing, sitemap, prerender and header menus pick it up. Frontmatter schema: `content-collections.ts`. One `#` heading per page. Not ready = `noindex: true` (there is no draft state). The owner writes the blog and prose; don't rewrite it unasked.

- Never import `allBodies` outside `src/components/content/` (keeps MDX out of the entry bundle).
- Heading anchors are explicit (`<h2 id="...">`) and linked from elsewhere; don't rename them. `src/content/links.test.ts` checks every internal link and anchor.
- Diagrams in MDX use `<SankeyExample imageName="monthly-budget-sankey-diagram" input={...} settings={...} alt="..." />`, never screenshots. Give each example a unique, stable lowercase slug in `imageName`. It sets the public URL `/images/diagrams/monthly-budget-sankey-diagram.svg`.

## Privacy constraints

The privacy policy (`content/privacypolicy.mdx`) describes exactly what the site stores and contacts. Changing localStorage use, analytics (`src/client.tsx`, production origin only), the feedback form or share-link behaviour means updating the policy too.

- No page may contact another domain on its own. The feedback button imports `@tinydialog/sdk-js` only on click; never mount `<TinyDialog />` or use `data-tinydialog-openwidget` (both preload the iframe).

## Gotchas

- The header height (`h-12`, `sm:h-14`) is subtracted in `EditorLayout`; change both together.
- Header section triggers: cancel the press in `onOpenChange` (`details.cancel()`); never force the menu's `open` state, it breaks Base UI's hover handling.
- `src/client.tsx` hydrates with `RouterClient` instead of `StartClient` to avoid shipping the server-function client. A server function would need `StartClient` back.
- Server routes only exist to be prerendered (`sitemap.xml`, `robots.txt`, diagram SVGs). `NotFound` renders its own `<title>`/robots meta because `head` doesn't run when a loader throws `notFound()`.
- Keep `src/routes/` free of non-route files.
- The editor saves to localStorage, so a broken stored state must never crash it: `loadSession` never throws, and the home route has a `CatchBoundary` with a reset.

## Coding Guidelines

- Code must be clean, self-explaining and not over-engineered.
- Function components; `cn()` for class merging; `@/*` imports; `as` only where a type guard won't do.
- Derive values during render instead of syncing state in effects.
- React Compiler is on: follow the Rules of React, no `ref.current` during render, no `useMemo`/`useCallback`/`memo` for performance. Deliberate exceptions: `memo` on `Ribbon`, `Bar`, `Label` in `SankeySvg.tsx`; `useMemo` around `parseDiagram` and `prepareScene`.
- Tests are colocated `*.test.ts(x)` and cover pure logic; the only component test is `sankey-context.test.tsx` (no testing library).
- Test UI changes with a browser (e.g. the `agent-browser` skill or similar).
- When creating a branch or PR, start from the `dev` branch by default, and base PRs against `dev` too. Do not work directly against `main` unless specifically instructed.