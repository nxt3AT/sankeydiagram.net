# SankeyDiagram.net

A webapp for generating Sankey Diagrams from a Plaintext-Syntax Input.

## Tech Stack

- Tanstack Router / Tanstack Start (prerendered to static files, no server), React 19, TypeScript
- A custom SVG renderer for the charting (no charting library)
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
- `SOURCE_NODE [AMOUNT] TARGET_NODE` is the basic syntax for a flow / link. The grammar lives in `src/lib/sankey/syntax.ts` (`flowAmountRegex` plus the bracket scans in `readFlow`, `splitColor`, `readLooseFlow` and `readNodeColor`; they are scans and not one big regex so that long lines stay linear to read); `parseDiagram` in `src/lib/sankey/parser.ts` is the entry point.
- Lines whose first non-space characters are `//` (or a single `'`) are comments and completely ignored. A line starting with `"positions":` (v1 leftover) ends parsing. ASCII control characters other than tab are stripped from each line before it is read.
- Names are case-sensitive. ("a" is treated different as "A").
- Loops referencing previous nodes are allowed. Self-loops are an issue.
- Amounts accept `1500`, `1,500`, `1,500.50`, `1.5` and the decimal comma `1,5` (a lone comma is a thousands separator only if every group after it has exactly three digits). Negative or non-finite amounts and amounts above 1e15 (also as math results) are issues.
- Math Expressions must be wrapped in () parantheses, e.g. `[(1+1)]`. Operators `+ - * /`, unary minus and (nested) parentheses are supported, e.g. `[(2.5+(2+3))]`. Division by zero is an issue. A line shaped like a flow whose amount cannot be read (`[(2+3)*2]`, `[1e3]`, `[100%]`, `[]`) gets an amount-specific issue, with a hint to wrap math in parentheses.
- The value can be prefixed or suffixed with a currency symbol ($€£₽¥), `[$100]` or `[100$]`, which is stripped/ignored when processing.
- Colors are CSS color names (any case, `CSS3_NAMES_TO_HEX` in `src/lib/colors.ts`) or `#hex` with 3, 4, 6 or 8 digits. An explicit flow color also colors the target node, unless that node has its own color line. Flows leaving a node with a color line use that color unless they set their own.
- `parseDiagram` returns `{flows, nodeColors, issues}`. `issues` (`{line, message}`) lists unreadable lines and semantic problems; nothing throws and nothing fails silently.

### Auto-Calculating Flow Amounts ([?]-operator)

```text
salary [18] budget
// the "?" operator automatically sums-up all outgoing values
budget [?] groceries
groceries [3] vegetables
groceries [?] fruits
fruits [10] apples
fruits [5] bananas
```

- `[?]` is what the target still needs: the sum of the target's outgoing flows minus its incoming flows with a fixed value, never negative. Several `[?]` flows into one target split that need evenly (independent of line order) and each gets an issue. A `[?]` or `[fill]` that resolves to 0 gets an issue saying why (nothing leaves the target, the target's fixed inflows already cover what it needs, nothing enters the source, or nothing is left).
- You can chain multiple "[?]" as long as there are some numeric values to sum-up in the end. Circular dependencies are an issue: every `[?]`/`[fill]` flow that is part of a dependency cycle resolves to 0 and gets the issue, independent of line order, and so does every `[?]` into a target whose need is caught in one; flows that merely depend on such a flow see it as 0. Resolution (`resolve.ts`) is iterative, so chains of any length cannot overflow the stack.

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

Every `content/**/*.mdx` file is a page; its path is the URL (`content/how-to/foo.mdx` is `/how-to/foo`, `content/privacypolicy.mdx` is `/privacypolicy`). Adding a page means adding one file: routing, the sitemap, prerendering and the header menu pick it up automatically. A new top-level folder is a new section without any code change.

Frontmatter (validated in `content-collections.ts`, the build fails on mistakes):

- `title`, `description` (required): `<title>` is "`title` | SankeyDiagram.net"
- `summary` (optional): short plain blurb for link lists such as the home page; falls back to `description`
- `published`, `updated` (optional, `YYYY-MM-DD`): used for `Article` JSON-LD and sitemap `lastmod`
- `lang` (default `en`): sets `<html lang>`
- `translations` (optional, `lang: /path`): hreflang alternates; declaring it on one page links both pages
- `noindex` (default `false`): adds robots noindex, excludes the page from the sitemap. It is deliberately not disallowed in `robots.txt`, crawlers have to fetch the page to see the tag
- `nav` (optional, `{label, order}`): lists the page in the header menu of its top-level section (pages inside a folder only); also orders it in section indexes. A page without it is still listed in its section index and in `GuideLinks` (the CSS colour names page, which is mainly there for search engines, is kept out of the menu that way)
- `sort` (optional, only `newest`, on a section's `index.mdx`): the section lists its pages newest `published` first (then title) instead of by `nav.order`, and its header menu shows the latest 5 of them without any `nav` entry, noindex drafts included (`content/blog/`: adding a post file is all it takes to get it into the menu)
- `image` (optional, root-relative): Open Graph / Twitter image instead of the default banner

Metadata and bodies are separate collections in `content-collections.ts`: `pages` (frontmatter and `path`, used by navigation, link lists, the sitemap and loaders) and `bodies` (compiled MDX, only imported by `ContentPageView`, so it ships with the content route and not with the entry bundle or the editor). Never import `allBodies` outside `src/components/content/`. `src/content/pages.ts` is the lookup API (`resolvePage`, `navMenus`, `alternatesOf`); `src/content/*.test.ts` covers it and checks that every internal link and `#anchor` in MDX and components resolves.

Write one `#` heading per page. A folder without an `index.mdx` gets a generated index page that lists its pages (ordered by `nav.order`, then title, or newest first with `sort: newest`) below a fixed one-sentence description; an `index.mdx` replaces it and still lists its children.

Content pages read in one centred text column of `--container-measure` (40rem, `max-w-measure`); a direct child of `.prose` with the class `breakout` (the diagram of `<SankeyExample />`) takes the article's full width. The prose typography is customised in one block at the end of `styles.css`, with direct-child selectors, so `not-prose` components keep their own spacing. The `# heading` of an MDX body renders as `PageHeader`: a link back to the page's section, the `h1`, and the `published`/`updated` dates (`formatDate` in `src/content/pages.ts`: UTC and in the language of the page, `en-US` for English; also used by the header menu). Section indexes list their pages with `PageList` (title and summary, plus the date with `sort: newest`).

There is no draft state: a page that is not ready is marked `noindex: true` (as the pages in `content/blog/` are until their text is written).

`public/_headers` sets the Cloudflare Pages headers: immutable caching for the hashed `/assets/*`, `nosniff` and a `Referrer-Policy` everywhere.

MDX components: `<SankeyExample input={`...`} settings={{...}} alt="..." caption editLabel />` renders the diagram as a prerendered inline SVG (`StaticSankey`: always a 1200px-wide canvas with the aspect ratio of the `settings` canvas and font size 18, scrolling sideways below 720px so text stays legible on phones; `alt` is its accessible label), the input below it and an "Open in editor" link built with `buildShareUrl`; `<ColorTable />` and `<ColorCount />` render the CSS colours from `CSS3_NAMES_TO_HEX`. Do not add screenshots of diagrams, use `<SankeyExample />`. Heading anchors are written explicitly (`<h2 id="custom-colors">`) and are linked from other pages, so don't rename them; headings have a small `scroll-margin-top` so anchors do not land flush against the viewport edge. Internal links in MDX (`[text](/how-to/page#anchor)`) become router links.

## Rendering

Rendering is split so that the same code draws the editor preview, the prerendered how-to pages and the exports:

- `src/lib/sankey/layout` (`layoutSankey` expensive: columns, ordering, sizes; `placeLayout` cheap: manual positions, restacked links, paths). Flows with a value of 0 and nodes that only have such flows are left out entirely; links refer to nodes by index. Nodes of one column are ordered by barycenter sweeps plus swapping neighbors that cross (long links take part through dummy nodes); bars are at least 3px tall, never leave the canvas (gaps shrink first, then the value scale). The top and bottom padding gives way when it would take more than half the canvas height (huge font sizes). Above about 3000 layered nodes (dummies included) ordering and relaxation get fewer sweeps and a single swap pass, so large diagrams stay interactive (`effortOf` in `layout/graph.ts`); smaller diagrams are unaffected
- `src/lib/sankey/render/scene.ts`: `prepareScene(diagram, settings)` runs the layout plus colours and label texts (the editor memoises it on the parsed diagram and the settings in `layoutSettingKeys`); `placeScene(prepared, settings, positions)` is the cheap per-drag-frame part and returns a plain-data `Scene` (nodes, links, gradients, label spots, the watermark's position; coordinates rounded to 2 decimals). Links reference gradients by index (`paint: {gradient: n}`), the component adds its own id prefix. Colours: `render/colors.ts`, label placement and collision nudging: `render/labels.ts`, themes and font: `render/theme.ts`, deterministic text width estimate (no canvas measuring, so server and client agree): `render/text.ts`
- `SankeySvg` (`src/components/sankey`) draws a `Scene`, nothing else: no DOM access, no layout. `StaticSankey` is the non-interactive wrapper for content pages. `SankeyDiagram` is the editor stage: zoom/pan/pinch and node dragging (`use-stage.ts`, pointer events), hover/tap focus, `FlowTooltip`. Every `SankeySvg` prefixes its gradient ids with its own `useId`, so several diagrams can share a page
- The editor preview glides to a changed layout (`useTweenedScene`, `render/tween.ts`): `createTween(from, to)` matches nodes by name and links by source, target and occurrence, and interpolates only geometry (bars, labels by their left edge so they can change sides, link widths, and paths with the same command skeleton). Everything else is that of `to`, and what has no counterpart or a different shape is shown as in `to` from the first frame. A tween lasts 300 ms and starts from what is on screen. It snaps on the first render, during node drags and stage gestures, for a different canvas size, with `prefers-reduced-motion` and above `MAX_TWEENED_ELEMENTS` (300 nodes plus links, every frame redraws all of them). A change is detected by comparing the scene's geometry, so hover re-renders do not count. Only the drawn scene is tweened: dragging, focus and tooltips work with the real scene, and once the tween is over the DOM is exactly that of an un-animated render (exports). `StaticSankey` never animates

Look:

- Nodes are crisp rounded bars. Every node gets its own colour from the palette in order of first appearance (so neighbours differ; with "colour by first word" the first word decides); node colour lines and explicit flow colours override (`assignNodeColors`)
- Flows are filled ribbons leaving and entering nodes horizontally, stacked flush; their height is proportional to the value. Top and bottom edge are the same curve shifted by the width (`ribbonPath`), so sibling ribbons tile exactly at any steepness; steep ribbons only get a gentler curve. Flows scaling below 1px are drawn 1px thick (`drawnWidth`, layout stays proportional). Flows default to a restrained gradient: they start in the source colour and only lean 40% towards the target colour (`GRADIENT_REACH`), because a full blend on every flow makes a diagram restless. The end colour is blended in OKLab (alpha included), which keeps the lightness even and invents no hues (`gradientStops`; gradients are shared per colour pair)
- Flows against the flow direction (cycles) run as rounded loops (stroked centre line, `loopPath`) in lanes below the diagram. In the automatic layout a link is a loop exactly when it is a back edge of the graph, whatever the column spacing; while dragging, a back-edge loop becomes a ribbon once its target is dragged clear to the right of its source and any other link becomes a loop when its target is dragged left of its source (`isLoop` in `layout/place-links.ts`). Loops take part in choosing the value scale: the room they need beside the first and last column takes at most 40% of the width, so on tall or narrow canvases loops shrink together with everything else instead of squeezing the columns together. Shorter loops are nested inside longer ones, and the longer ones take the upper slot on both nodes so loops never cross. Loops attach to the bottom of their nodes (ordinary links stack from the top), so they never climb along a bar. The innermost loop turns with a small inner radius (`LOOP_TURN`, less on very low canvases) and the lanes start twice that below the area the nodes are arranged in, so a loop leaving a node at its bottom turns in a clean half circle and stays visibly apart from the flows above it; neighbouring loops are set apart by a small lane gap. Loops only stack up on the nodes they share, and the corner radius of the outer ones is capped at their thickness plus `LOOP_TURN`, so back edges in big graphs stay compact. Nodes below a loop's node in the same column count the passing loop as their own overhang, so their labels keep clear of it (in the automatic layout; not with labels above the nodes). A loop's gradient runs from right to left like the loop itself, so it leaves its source in the source colour. Flows skipping columns pass through reserved waypoints that follow a dragged end
- Labels: name in semibold, value regular in a slightly transparent ink (`muted`, readable over any flow), with a thin halo (`paint-order`) and an optional background pill. Labels wider than the room next to their node (the column gap, or at most 22% of the canvas beyond the diagram) wrap at word boundaries with the value on the last line (`wrapLabel`); a single word wider than the room is cut across lines after a `_`, `-`, `/` or `.` where one is in range, else mid-word (never inside a grapheme, `Intl.Segmenter`), without losing a character. The outermost labels keep a margin to the canvas edge: the margin beside the diagram is reserved from the widest label of that column (capped), so all labels of a column wrap alike. A label sits on the side of its node that has no loops (else beyond them). Overlapping labels are nudged apart vertically (multi-line aware) and stay on the canvas; a column whose labels cannot all fit is spread over the whole height and overlaps evenly (`placeLabels`); in groups of more than 400 mutually overlapping labels only rank neighbours are kept apart, which keeps dragging fast. Text widths come from measured Geist advances (`render/text-metrics.ts`)
- The canvas background is part of the SVG, so exports match the preview and do not depend on the site theme. On the dark canvas flows are drawn 40% stronger
- Hovering (mouse) or tapping (touch) a node or flow dims everything not connected to it and shows a tooltip with `Source → Target`, the value and its share of the total and of the source

Interaction:

- Nodes are dragged by their bar or label (pointer events: mouse, touch, pen). They stay on the canvas and snap to the x of their column within 14px. Double-click / double-tap releases a node to automatic placement; that and "Reset node positions" glide back, letting go of a dragged node does not animate. Positions persist through `setNodePosition`
- The stage behaves like a scroll container (`clampView` in `render/viewport.ts`): per axis, a canvas that fits with a 16px margin is centred and cannot be moved, a larger one pans until its edge is one margin from the stage edge, and thin overlay scroll indicators (`scrollThumb`, `aria-hidden`, outside the `<svg>`) show only on an overflowing axis. A plain wheel or two-finger scroll pans on the dominant delta axis. A vertical one is left alone while the canvas does not overflow vertically, so the page scrolls; sideways ones are always consumed, because the page never scrolls sideways and the browser would navigate back instead. Pinch (wheel with ctrl) and ctrl/cmd+wheel zoom towards the cursor; touch pinch zooms, dragging empty space pans, buttons zoom and fit. Desktop fits the whole canvas, centred. On small screens (`isSmallScreen` in `src/lib/sankey/small-screen.ts`, the one definition, also used for the phone default canvas; it includes desktop windows shorter than 30rem) the default view fits the canvas height instead (`fitHeightView`) with the first column at the left edge and the rest swiped sideways; the scale never drops below 10px label size, short of exceeding 100%, so a large canvas then also overflows vertically and starts at its top. "Fit" returns to that default. The zoom controls and the "Reset node positions" button (shown only while an existing node has a manual position, clears all of them) live in a bar below the stage, never over the canvas. Nodes get an invisible wider hit area (`data-hit`, 24px on touch, sized via `--node-hit`) that exports drop. Zoom is a CSS transform on a wrapper, never on the `<svg>`, so exports are unaffected

Exports (`src/lib/sankey/download.ts`) serialise a clean copy of the `<svg>`: `data-*` attributes, inline styles and classes (all interaction state) are removed and only the Geist subsets the diagram's text needs are embedded, so SVG and PNG look like the preview anywhere. `exportAsPNG`/`copyPNG` render at canvas size times `scale`; scales whose pixel size exceeds `MAX_PNG_SIDE` or `MAX_PNG_AREA` (`fitsPng`) are disabled in the Export tab, a failed render says the image is too large for the browser, and a missing clipboard API says copying is not available.

## Sankey Diagram Settings

Settings are defined once in `src/lib/sankey/settings.ts` (key, URL id, group, type, default, bounds/options, label, help). Types, defaults, URL/storage validation (numbers clamped, enums by name or v1 index) and the Settings tab are all derived from it; this list is a summary. Settings, input and manual node positions persist to localStorage (`src/lib/sankey/editor-state.ts`, saved 300 ms after an edit and flushed on `pagehide`); a share link in the URL wins over stored state, and is removed from the address bar once opened, so a reload restores the saved edits. With saving off the link stays (a reload reopens it) and is removed when saving is turned on. The feedback form reports the page address, which then contains the diagram; the privacy policy says so. A tab saves only the parts (input, settings, node positions) it changed since its last save or load and keeps the rest from what storage holds at that moment, so a second tab never overwrites newer work with its stale state; a share-link session saves everything. `loadSession()` reads share link, storage and backup once. Saving can be turned off with "Save in this browser" in the Tools card. It is a per-browser preference, not one of `settingDefinitions` (so it is not in share links and "Reset all settings" leaves it alone), stored as the flag `sankeydiagram.net:storage-off:v1`, which exists only while saving is off (`isSavingEnabled`, `setSavingEnabled` in `editor-state.ts`; `savingEnabled`, `setSavingEnabled` in the context). Turning it off deletes the stored editor state and backup and makes `saveEditorState` and `saveBackup` no-ops (the flag is read at every write, so other tabs stop too); the diagram stays in memory. Turning it on saves the current state and backup at once. Other tabs follow the switch through the `storage` event and, once saving is back on, write what they changed in the meantime with their next save. `clearEditorStorage()` keeps the flag. The privacy policy describes the switch. A first visit on a small screen (narrower than 40rem or shorter than 30rem) starts with a wide and low 960x400 canvas: the phone stage fits the canvas height and scrolls sideways (see Interaction), so a low canvas keeps labels readable and a wide one keeps them from colliding; the settings reset buttons return to that device default (`defaults` in the context). A first visit on a screen that is not small but narrower than 80rem (`isMediumScreen`, tablets) starts with a 1280x720 canvas, because the 1920x1080 default would be fitted to under 30% there. The "Fit stage" canvas preset takes the artboard area of the stage (the stage minus its controls bar, measured from `stageBoxRef` in the context), makes the canvas 1.6 times as wide (800-1920px) and takes the height from the area's aspect ratio.

A diagram that gets replaced (share link, loaded example, import, clear, anonymize) is kept as a single-slot `backup` (`replaceInput`, `restoreBackup`, `dismissBackup` in `src/lib/sankey-context.tsx`) when it holds something the user wrote. A built-in example is not something the user wrote: replacing an untouched example creates no backup and keeps an existing backup of real work. Its storage follows its state: it is written when it is created (including the one `loadSession` makes for a share link that replaces saved work) and removed when it is restored, dismissed or dropped by editing the input, so it survives reloads exactly that long. `BackupNotice` floats over the editor (never shifting it) and offers "Restore previous", which brings the diagram back and closes the notice. The same floating card shows a `notice` from the context (an import error, an unreadable share link); it clears when the input changes or it is dismissed. Imports and share links are limited to `MAX_IMPORT_KB` (500 KB, `share-link.ts`; a link counts by its decoded text), a `content=` that cannot be read never throws, and the issue list shows the first 50 issues.

`loadSession` never throws. Should the editor still fail while rendering, the `CatchBoundary` around it on the home route shows `EditorError` (Reload, or "Reset saved data and reload", which clears the editor and backup keys but not the theme) and keeps the rest of the page; the router's `defaultErrorComponent` is `ErrorPage`.

The following settings can be configured in the settings menu, grouped by category:

**Data:**

- sankey-settings-precision (integer, default: 1, min: 0, max: 15): Number of decimals to show for values
- sankey-settings-hidezeros (boolean, default: true): Trim numbers like "100.0" to "100", regardless of the precision setting
- sankey-settings-separators (boolean, default: false): Add thousands separators (e.g. 5,000,000). All numbers are always formatted as `en-US`, so a diagram looks the same for everyone and in exports
- sankey-settings-prefix (string, default: ""): Prefix to add to each value (e.g. "€")
- sankey-settings-suffix (string, default: ""): Suffix to add to each value (e.g. "%")
- sankey-settings-hidenumbers (boolean, default: false): Hide all numbers from the diagram
- sankey-settings-value-mode (enum, default: "absolute", options: ["absolute", "percent", "both"]): Show values as is, as percent of the diagram total (sum leaving nodes without incoming flows, fallback: largest node value) or both (`1,500 (37.5%)`). Percent uses the precision setting; prefix/suffix only apply to absolute values. Formatting: `formatValue` in `src/lib/sankey/format.ts`

**Flows:**

- sankey-settings-colorscheme (enum, default: "default", options: default, classic, accent, paired, set2, set3, cat10, pastel1, nested): Color scheme, palettes are plain color arrays in `const palettes` from `src/lib/sankey/palettes`. `default` is the muted 11-colour palette made for v2 (checked for neighbour distinguishability and for white and dark canvases), `classic` is the v1 default. v1 links stored the palette as an index; `v1Order` in the setting definition keeps those links working (index 0 is `classic`)
- sankey-settings-flow-color-mode (enum, default: "gradient", options: gradient, source, target): Flows shade from the source node colour towards the target node colour, or use just one of them. Explicit flow colours always win
- sankey-settings-flow-opacity (integer, default: 50, min: 0, max: 100): Opacity of flow lines, 0 = transparent, 100 = opaque
- sankey-settings-flow-color-based-on-first-word (boolean, default: false): If checked, nodes whose names start with the same word share a color (and so do the flows that take their color from them) instead of every full name getting its own.

**Nodes:**

- sankey-settings-node-use-colors (boolean, default: true): If unchecked the nodes will be drawn in the text colour of the canvas theme instead of colored; flows keep their colours
- sankey-settings-node-width (integer, default: 10, min: 0): Width of the vertical node line / rect
- sankey-settings-node-text-background-opacity (integer, default: 0, min: 0, max: 100): Opacity of the optional background rect behind the node label, 0 = transparent, 100 = opaque
- sankey-settings-node-text-placement (enum, default: "outside", options: ["inside", "outside", "above"]): Placement of the node label relative to the node (`labelSide` and `placeLabels` in `src/lib/sankey/render/labels.ts`). Every column keeps its labels to itself in the gap next to it, so labels of neighbouring columns never share a gap:
  - "outside": labels of the first column sit left of their node and those of the last column right of it, beyond the diagram (the layout reserves the room); all other labels sit right of their node
  - "inside": all labels sit right of their node, except the last column's, which sit left of it, so nothing is placed beyond the diagram
  - "above": the label sits above its node, left-aligned in the first column, right-aligned in the last column and centred otherwise; clamped to the canvas margins like the other placements
- sankey-settings-sort-nodes-by-linenumber (boolean, default: false): If checked nodes keep the order of their first appearance in each column; otherwise the layout minimises link crossings
- sankey-settings-font-size (integer, default: 20, min: 6): Font size for the node labels and other text elements

**Canvas:**

- sankey-settings-canvas-theme (enum, default: "light", options: light, dark): Background and text colours of the diagram, independent of the site theme
- sankey-settings-transparent-background (boolean, default: false): Draw no background (PNG and SVG exports are transparent)
- sankey-settings-canvas-width (integer, default: 1920, min: 200, max: 10000): Width of the canvas in pixels
- sankey-settings-canvas-height (integer, default: 1080, min: 200, max: 10000): Height of the canvas in pixels
- sankey-settings-disable-watermark (boolean, default: false): If checked the "SankeyDiagram.net" watermark rendered at the bottom-center of the canvas will be hidden

**Tools:**

- sankey-anonymize-data-button (button): After a confirmation dialog (the previous diagram stays restorable via the backup notice) the input data will be anonymized (`anonymize` in `src/lib/sankey/anonymize.ts`): node names are replaced with random strings of equal length, all values are multiplied with one random factor so it stays proportional (each value keeps its number of decimals; the factor includes a power of ten large enough that the smallest value keeps about two digits, so 1, 2 and 3 do not round to 1, 1 and 2), comments are dropped
- Reset all settings (button): back to the defaults

## Editor UI

- `src/routes/index.tsx`: the editor (`ClientOnly`, with the prerendered `EditorSkeleton` as fallback) followed by the prerendered `HomeContent` (h1, syntax, features, guide links) and `SiteFooter`. The first viewport is the tool only.
- Layout (`EditorLayout`): where there is room (`split:` variant in `styles.css`: width >= 64rem, or landscape >= 40rem) the editor is an app filling `100dvh` below the header, with the panel (25rem, collapsible, its own scroll container) beside the stage. Otherwise the page scrolls: the stage is `sticky top-0` with `--stage-h` (`clamp(5.5rem, 40dvh, 26rem)`, so it shrinks with the viewport and the keyboard), the panel is not a scroll container and the home content follows it. The stage captures touch gestures, so a swipe has to start on the panel to scroll the page. `scroll-padding-top: var(--stage-h)` applies only to pages that have a stage (`html:has([data-stage])`), so anchors on content pages are not offset.
- Panel tabs: Input (`CodeEditor` textarea with line-number gutter, no wrapping; issues debounced 700 ms: their lines are tinted and an alert marker takes the place of the line number in the gutter (hover or click shows the messages; not in the tab order, the list covers the keyboard), and the issue list below jumps to a line on click; `.txt` import by button or drop; example picker from `src/lib/sankey/examples.ts`; syntax cheat sheet), Settings (one bordered card per group, one compact line per setting: label, an info popover for its help text and, only once the value differs from the default, a reset icon on the left; the control flush right. Rows are generated from `settingDefinitions` (`SettingRow.tsx`, `SettingControl.tsx`): switch, number field plus inline slider for ranges up to 100, segmented control for enums with up to three options, select with palette swatches for the rest, text input. `SettingsTab.tsx` composes two rows by hand: prefix/suffix and canvas width x height, the latter with the size presets incl. "Fit stage". The Tools card holds the "Save in this browser" switch, Anonymize (behind a confirmation dialog, `AnonymizeDialog.tsx`) and Reset all settings), Export (PNG at 1x-3x, copy PNG, SVG, share link with length, text file; `ActionButton` shows progress, success and errors and announces both in a live region), About (also shows the version, `__APP_VERSION__` from `package.json` via `define`, and a "Report a problem" link to the repository issues). The Input panel stays mounted (`keepMounted` in `PanelTabsContent`), so switching tabs keeps the textarea's scroll position and caret; the other panels unmount. Titles inside the panel are not document headings, the page outline starts with the `h1` in `HomeContent`.
- Icons in `public/`: `logo-small.png` (84px, the header), `favicon.ico` (16/32/48), `favicon.png` and `logo.png` (192px), `apple-touch-icon.png` (180px), `icon-512.png` (web manifest; upscaled, the artwork only exists at 192px). They are resized from `logo.png` / `favicon.png` with ImageMagick.
- Header (`NavigationBar`): logo, one menu per entry of `navMenus` (`src/content/pages.ts`: a section's `nav` pages, or its latest pages with `sort: newest`, which then ignores `nav` entries; each ends with "Show all"), a static About menu (GitHub, Changelog, author, email), then the Feedback button, the theme toggle and the coffee button. The header is `h-12`, and `sm:h-14` from 640px up; `EditorLayout` subtracts those 3.5rem from the viewport (`split` never applies below `sm`), so the two must change together. The section triggers are links to the section index that also open their menu on hover (after `HOVER_DELAY_MS`) or with ArrowDown; a tap just navigates to the index. A press on such a trigger is cancelled in `onOpenChange` (`details.cancel()`) and the click closes the menu through `actionsRef`; never force the menu's `open` state for this, it leaves Base UI's hover handling stuck. The About trigger is a plain button with Base UI's default behaviour (a press toggles). Menu rows (`MenuRow`) have two lines: the label, and a quieter line with the page's `summary` (About: what the link leads to, with an icon and a mark on links that leave the site); rows of a `sort: newest` menu show the `published` date beside the title (`en-US`, UTC: the same date for every visitor). The row of the page one is on and the trigger of its section are in the link colour (the router's `data-status='active'`). Below `sm` (640px) the menus collapse into one hamburger menu as wide as the screen: each section is a heading row that links to its index ("Show all" on its right) with its pages listed below it by label only: the first three (`COLLAPSED_ROWS`), the rest behind a "Show more" / "Show less" row that keeps the menu open (every opening starts collapsed, unless the page one is on would be hidden), then the About links. `BuyMeACoffeeButton` is solid pink (`bg-coffee`, `--color-coffee` in `styles.css`) with bold white text, icon-only below `md` in the header, full in the About tab. `FeedbackButton` (ghost, icon-only below `md`) opens the tinyDialog feedback form (`FEEDBACK_WIDGET_ID` in `site.ts`): the click imports `@tinydialog/sdk-js` (its own lazy chunk) and calls `showWidget`, which loads the form in an iframe from app.tinydialog.com; if the import fails (a tab older than the last deploy) it opens a mail to `CONTACT_EMAIL` instead. Do not mount the SDK's `<TinyDialog />` or use `data-tinydialog-openwidget`: both preload that iframe on every page, and the privacy policy says no page contacts another domain on its own
- Theme: `ThemeToggle` stores `light | dark | auto` under `theme`; the no-flash script in `__root.tsx` applies it before paint. The TanStack devtools are loaded lazily in development only (`components/Devtools.tsx`).
- Touch targets on `pointer: coarse` devices: one rule in `styles.css` raises everything styled by `buttonVariants` (buttons, link-styled buttons, menu triggers), inputs, select triggers, segmented items and menu items outside the stage to 44px; the stage's own controls use `pointer-coarse:` size variants (44px); switches, slider thumbs and the small icon buttons marked `data-touch-target` (help and reset in the settings rows) keep their look but get an invisible 44px hit area; text inputs are 16px below `md` so iOS does not zoom.

## Sankey Diagram Exporting

The user can export the diagram in the following formats:

- PNG (`exportAsPNG(svg, scale = 1)`, `copyPNG(svg, scale = 1)` for the clipboard)
- SVG (`exportAsSVG(svg)`)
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

- Use `createFileRoute()` for file-based routes; route components are named `RouteComponent`
- The site is prerendered, there is no server: server routes (`server: {handlers: {GET}}`) only exist to be prerendered into files (`sitemap.xml`, `robots.txt`, see `vite.config.ts`)
- `src/client.tsx` is the client entry (`client.entry` in `vite.config.ts`): it hydrates with `RouterClient` from `@tanstack/react-router/ssr/client` instead of Start's default `StartClient`, which would also ship the server-function client and its serialiser (seroval, about 11 KB gzipped) that a site without a server never uses. Adding a server function would require going back to `StartClient`
- Content pages share one splat route (`src/routes/$.tsx`). Its `to='/$'` links are not type-checked, `src/content/links.test.ts` checks every literal internal link in components and MDX instead
- A route's `head` does not run when its loader throws `notFound()`, so `NotFound` (`src/components/content/NotFound.tsx`) renders its own `<title>` and robots meta (React 19 hoists them); it serves both unknown URLs and the prerendered `404.html`
- Keep `src/routes/` free of non-route files (tests, helpers), the router would treat them as routes

### State

- Page data comes from route loaders (content pages) or is static
- The editor's state (input, settings, node positions) lives in one React context, `src/lib/sankey-context.tsx`. It is persisted to `localStorage` and read from share links by `src/lib/sankey/editor-state.ts`; there is no state library
- Derive values during render instead of syncing them with effects

### React Compiler

The React Compiler is enabled (`babel-plugin-react-compiler` through `@rolldown/plugin-babel` in `vite.config.ts`), so components and hooks must stay compiler-friendly: follow the Rules of React, do not read or write `ref.current` during render, do not mutate props, state or values created during render. Do not add `useMemo`, `useCallback` or `memo` for performance; add them only where identity is semantically needed. The deliberate exceptions: `memo` on `Ribbon`, `Bar` and `Label` in `SankeySvg.tsx` (memoised list items skip re-rendering unchanged ribbons during hover and drag), and `useMemo` around `parseDiagram` (`sankey-context.tsx`) and `prepareScene` (`SankeyDiagram.tsx`), which keep the expensive layout out of drag and hover renders.

### Testing

- Vitest (`jsdom` environment), test files are colocated `*.test.ts(x)` and cover pure logic: the parser, layout, settings, share links and the content layer. The only component-level test is `src/lib/sankey-context.test.tsx`, which mounts the provider with react-dom to check what it persists; there is no testing library
- Run a single file: `pnpm test path/to/test.test.ts`

### General Rules

- Keep components small and focused
- Prefer composition over inheritance
- Use React 19 features (no forwardRef needed for function components)
- Leverage Tailwind CSS v4 features
- Use path alias `@/*` for all src imports (configured in tsconfig.json)
- Use `as` assertions sparingly - prefer type guards
- Leverage TanStack's inferred types for routes and loader data
- Use the `agent-browser` skill for testing the UI and your changes in a controllable browser
