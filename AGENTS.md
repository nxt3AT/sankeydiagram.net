# SankeyDiagram.net

A webapp for generating Sankey Diagrams from a Plaintext-Syntax Input.

## Tech Stack

- Tanstack Router / Tanstack Start (prerendered to static files, no server), React 19, TypeScript
- D3.js for the actual charting
- Tailwind CSS & ShadCN
- Oxlint and Oxfmt

## Commands

```bash
# Build & Deploy
pnpm build           # Build for production

# Testing
pnpm test                # Run all tests with Vitest
pnpm test -- path/to/test.test.ts  # Run single test file

# Code Quality
pnpm lint            # Run Oxlint
pnpm lint:fix        # Run Oxlint and fix auto-fixable issues
pnpm format          # Format with Oxfmt
pnpm format:check    # Check formatting with Oxfmt
pnpm typecheck       # Run TypeScript type checker
pnpm check           # Run typecheck and lint fixes

# ShadCN Components
pnpm dlx shadcn@latest add button  # Always use latest version
```

You don't need to start a dev server manually, it's always running on `http://localhost:3000`.

## Sankey Diagram Syntax (User-Input)

### Basic Sankey Diagram

```text
// this is a comment and completely ignored
// each diagram-flow is specified in the format:
// "SOURCE [AMOUNT] TARGET"
source [100] target
// you can optionally specify a color for the flow using either hex code or common css color names:
source two [30] target [red]
target [(32.5*2)] target two [#FF0000]
// a line with just a node and a color sets that node's color
source [green]
```

- You can specify one flow per line. Repeated source/target pairs are separate flows.
- `SOURCE_NODE [AMOUNT] TARGET_NODE` is the basic syntax for a flow / link. The grammar lives in `src/lib/sankey/syntax.ts` ("const lineRegex"); `parseDiagram` in `src/lib/sankey/parser.ts` is the entry point.
- Lines whose first non-space characters are `//` (or a single `'`) are comments and completely ignored. A line starting with `"positions":` (v1 leftover) ends parsing.
- Names are case-sensitive. ("a" is treated different as "A").
- Loops referencing previous nodes are allowed. Self-loops are an issue.
- Amounts accept `1500`, `1,500`, `1,500.50`, `1.5` and the decimal comma `1,5` (a lone comma is a thousands separator only if every group after it has exactly three digits). Negative or non-finite amounts are issues.
- Math Expressions must be wrapped in () parantheses, e.g. `[(1+1)]`. Operators `+ - * /`, unary minus and (nested) parentheses are supported, e.g. `[(2.5+(2+3))]`. Division by zero is an issue.
- The value can be suffixed with a currency symbol ($€£₽¥) which is stripped/ignored when processing.
- Colors are CSS color names (any case, `CSS3_NAMES_TO_HEX` in `src/lib/colors.ts`) or `#hex` with 3, 4, 6 or 8 digits. An explicit flow color also colors the target node, unless that node has its own color line. Flows leaving a node with a color line use that color unless they set their own.
- `parseDiagram` returns `{flows, nodeColors, issues}`. `issues` (`{line, message}`) lists unreadable lines and semantic problems; nothing throws and nothing fails silently.

### Auto-Calculating Flow Amounts ([?]-operator)

```text
salary [20] budget
// the "?" operator automatically sums-up all outgoing values
budget [?] groceries
groceries [3] vegetables
groceries [?] fruits
fruits [10] apples
fruits [5] bananas
```

- `[?]` is what the target still needs: the sum of the target's outgoing flows minus its other incoming flows, never negative.
- You can chain multiple "[?]" as long as there are some numeric values to sum-up in the end. Circular dependencies are an issue (and resolve to 0).

### Filling the remainder ([fill]-operator)

```text
salary [100] budget
budget [60] rent
// everything left of budget's incoming value after its other outgoing flows
budget [fill] surplus
```

- `[fill]` (case-insensitive) routes what is left of the source's incoming value to the target, never negative.
- It composes with `[?]` and with other nodes using `[fill]`, in any line order. Only one `[fill]` per source node.

## Content pages

Every `content/**/*.mdx` file is a page; its path is the URL (`content/how-to/foo.mdx` is `/how-to/foo`, `content/privacypolicy.mdx` is `/privacypolicy`). Adding a page means adding one file: routing, the sitemap, `robots.txt`, prerendering and the header menu pick it up automatically. A new top-level folder is a new section without any code change.

Frontmatter (validated in `content-collections.ts`, the build fails on mistakes):

- `title`, `description` (required): `<title>` is "`title` | SankeyDiagram.net"
- `published`, `updated` (optional, `YYYY-MM-DD`): used for `Article` JSON-LD and sitemap `lastmod`
- `lang` (default `en`): sets `<html lang>`
- `translations` (optional, `lang: /path`): hreflang alternates; declaring it on one page links both pages
- `noindex` (default `false`): adds robots noindex, excludes the page from the sitemap and disallows it in `robots.txt`
- `nav` (optional, `{label, order}`): lists the page in the header menu of its top-level section (pages inside a folder only)
- `image` (optional, root-relative): Open Graph / Twitter image instead of the default banner

Write one `#` heading per page. A folder without an `index.mdx` gets a generated index page that lists its pages (ordered by `nav.order`, then title); an `index.mdx` replaces it and still lists its children.

MDX components: `<SankeyExample input={`...`} settings={{...}} image="/images/..." alt="..." width height caption editLabel />` shows the input, an optional picture and an "Open in editor" link built with `buildShareUrl`; `<ColorTable />` and `<ColorCount />` render the CSS colours from `CSS3_NAMES_TO_HEX`. Put images in `public/images/` and give them `width`/`height`. Heading anchors are written explicitly (`<h2 id="custom-colors">`).

## Rendering

- Nodes are rendered as vertical lines with a label
- Flows are rounded lines that connect nodes, their height is proportional to the value
- Nodes and Flows are colored based on the selected color palette (see below), using the pure `paletteColor(paletteName, key)` function from `src/lib/sankey/palettes` (same key, same color); `colorKey(name, firstWordOnly)` picks the key
- Node positions are auto-calculated but the user can manually move nodes by dragging them around
- Manually moved nodes are persisted when re-rendering the diagram as long as the node still exists. Layout is two steps in `src/lib/sankey/layout`: `layoutSankey` (expensive: columns, ordering, sizes) and `placeLayout` (cheap: applies manual positions, restacks links, builds paths), so a drag frame only runs `placeLayout`

## Sankey Diagram Settings

Settings are defined once in `src/lib/sankey/settings.ts` (key, URL id, group, type, default, bounds/options, label, help). Types, defaults, URL/storage validation (numbers clamped, enums by name or v1 index) and the Settings tab are all derived from it; this list is a summary. Settings, input and manual node positions persist to localStorage (`src/lib/sankey/editor-state.ts`); a share link in the URL wins over stored state.

The following settings can be configured in the settings menu, grouped by category:

**Data:**

- sankey-settings-precision (integer, default: 1, min: 0, max: 15): Number of decimals to show for values
- sankey-settings-hidezeros (boolean, default: true): Trim numbers like "100.0" to "100", regardless of the precision setting
- sankey-settings-separators (boolean, default: false): Add thousands separators of the locale (e.g. 5,000,000)
- sankey-settings-prefix (string, default: ""): Prefix to add to each value (e.g. "€")
- sankey-settings-suffix (string, default: ""): Suffix to add to each value (e.g. "%")
- sankey-settings-hidenumbers (boolean, default: false): Hide all numbers from the diagram
- sankey-settings-value-mode (enum, default: "absolute", options: ["absolute", "percent", "both"]): Show values as is, as percent of the diagram total (sum leaving nodes without incoming flows, fallback: largest node value) or both (`1,500 (37.5%)`). Percent uses the precision setting; prefix/suffix only apply to absolute values. Formatting: `formatValue` in `src/lib/sankey/format.ts`

**Flows:**

- sankey-settings-colorscheme (enum, default: "default", options: default, accent, paired, set2, set3, cat10, pastel1, nested): Color scheme, palettes are plain color arrays in `const palettes` from `src/lib/sankey/palettes`. v1 links stored the palette as an index; `v1Order` in the setting definition keeps those links working
- sankey-settings-flow-opacity (integer, default: 50, min: 0, max: 100): Opacity of flow lines, 0 = transparent, 100 = opaque
- sankey-settings-flow-color-based-on-first-word (boolean, default: false): If checked the all flows where the source starts with the same word have the same color instead of using the whole name for generating a flow color.

**Nodes:**

- sankey-settings-node-use-colors (boolean, default: true): If unchecked the nodes will be just black instead of colored
- sankey-settings-node-width (integer, default: 10, min: 0): Width of the vertical node line / rect
- sankey-settings-node-text-background-opacity (integer, default: 0, min: 0, max: 100): Opacity of the optional background rect behind the node label, 0 = transparent, 100 = opaque
- sankey-settings-node-text-placement (enum, default: "inside", options: ["inside", "outside", "above"]): Placement of the node label relative to the node:
  - if "inside" the label is placed inside the node; when a node is on the very left side of the canvas the label will be placed right of the node, when a node is on the very right side of the canvas the label will be placed left of the node, otherwise the label will be placed left of the node by default
  - if "outside" the label is placed outside the node; when a node is on the very left side of the canvas the label will be placed left of the node, when a node is on the very right side of the canvas the label will be placed right of the node, otherwise the label will be placed on the center of the node by default
  - if "above" the label is placed above the node with the same side-logic as "inside"
- sankey-settings-sort-nodes-by-linenumber (boolean, default: false): If checked nodes keep the order of their first appearance in each column; otherwise the layout minimises link crossings

**Advanced:**

- sankey-settings-canvas-width (integer, default: 1920, min: 0): Width of the canvas in pixels
- sankey-settings-canvas-height (integer, default: 1080, min: 0): Height of the canvas in pixels
- sankey-settings-font-size (integer, default: 20, min: 0): Font size for the node labels and other text elements
- sankey-settings-disable-watermark (boolean, default: false): If checked the "SankeyDiagram.net" watermark rendered at the bottom-center of the canvas will be hidden

**Debug:**

- sankey-anonymize-data-button (button): On click the input data will be anonymized (`anonymize` in `src/lib/sankey/anonymize.ts`): node names are replaced with random strings of equal length, all values are multiplied with one random factor so it stays proportional, comments are dropped
- Reset settings (button)

## Sankey Diagram Exporting

The user can export the diagram in the following formats:

- PNG
- SVG
- Share Link (`buildShareUrl(input, settings?, nodePositions?)` in `src/lib/sankey/share-link.ts`, returns a root-relative url and is safe during prerendering; `readShareUrl(search)` reads it and every v1 link):
  - `?content=` the flow data compressed with lz-string `compressToBase64`, percent-encoded
  - the **non-default** settings as `&sankey-settings-<id>=value` pairs (enums by name, e.g. `&sankey-settings-hidezeros=false`)
  - `&sankey-node-positions=` manually moved nodes
- Text File (just the flow data from the input textarea)

## Code Style Guidelines

### Component Structure

- Use functional components only
- Props destructuring: `{ className, ...props }`
- TypeScript with `ComponentProps<"element">` for native types
- Use `cn()` utility for className merging (clsx + tailwind-merge)
- Default prop values in function signature
- Shadcn UI components use `data-slot` attributes

Example:

```tsx
function Button({className, variant = 'default', ...props}: React.ComponentProps<'button'>) {
  return <button className={cn('base-classes', className)} {...props} />;
}
export {Button};
```

### TanStack Router Patterns

- Use `createFileRoute()` for file-based routes
- Server routes: `export const Route = createFileRoute('/path')({ server: { handlers: { GET: async ... } } })`
- Route components: Named `RouteComponent`
- Define context interfaces: `interface MyRouterContext { queryClient: QueryClient }`

Example:

```tsx
export const Route = createFileRoute('/users/')({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>User page</div>;
}
```

### State Management

- Route data: Use TanStack Router loaders
- Client data: Use TanStack Query `useQuery`
- State updates: Immer patterns with React state

### Testing

- Use Vitest + Testing Library
- Test files: `*.test.ts` or `*.spec.ts`
- Component testing with `render`, `screen`, `waitFor`
- Run single test: `pnpm test path/to/test.test.ts`

### General Rules

- Keep components small and focused
- Prefer composition over inheritance
- Use React 19 features (no forwardRef needed for function components)
- Leverage Tailwind CSS v4 features
- Use path alias `@/*` for all src imports (configured in tsconfig.json)
- Use `as` assertions sparingly - prefer type guards
- Leverage TanStack's inferred types for routes and queries
- Use the `agent-browser` skill for testing the UI and your changes in a controllable browser
