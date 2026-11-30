# SankeyDiagram.net

A webapp for generating Sankey Diagrams from a Plaintext-Syntax Input.

## Tech Stack

- Tanstack Router / Tanstack Start (Client Only), React 19, TypeScript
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
```

- You can specify one flow per line.
- `SOURCE_NODE [AMOUNT] TARGET_NODE` is the basic syntax for a flow / link.
- Lines starting with a "//" are treated as comments and completely ignored in the output.
- Names are case-sensitive. ("a" is treated different as "A").
- Loops referencing previous nodes are allowed.
- Math Expressions must be wrapped in () parantheses, e.g. `[(1+1)]`.
- Basic Operators (+-*/) and (nested) parentheses are supported, e.g. `[(2.5+(2+3))]`.
- The value can be suffixed with a currency symbol ($€£₽¥) which is stripped/ignored when processing.
- The regex for parsing the input syntax can be found in `src/lib/consts.ts` ("const lineRegex").
- Colors can be optionally specified using hex codes or common css color names at the end (use `const CSS3_NAMES_TO_HEX` from `src/lib/colors` for mapping name->hex).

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

- You can use "[?]" as the amount to automatically sum-up all the outgoing amounts of this flow.
- You can chain multiple "[?]" as long as there are some numeric values to sum-up in the end.

## Rendering

- Nodes are rendered as vertical lines with a label
- Flows are rounded lines that connect nodes, their height is proportional to the value
- Nodes and Flows are colored based on the selected color palette (see below), using the `getColorForKey(keyName, paletteName)` function from `src/lib/colors`
- Node positions are auto-calculated but the user can manually move nodes by dragging them around
- Manually moved nodes are persisted when re-rendering the diagram as long as the node still exists

## Sankey Diagram Settings

The following settings can be configured in the settings menu, grouped by category:

**Data:**

- sankey-settings-precision (integer, default: 1, min: 0, max: 15): Number of decimals to show for values
- sankey-settings-hidezeros (boolean, default: true): Trim numbers like "100.0" to "100", regardless of the precision setting
- sankey-settings-separators (boolean, default: false): Add thousands separators (e.g. 5.000.000)
- sankey-settings-prefix (string, default: ""): Prefix to add to each value (e.g. "€")
- sankey-settings-suffix (string, default: ""): Suffix to add to each value (e.g. "%")
- sankey-settings-hidenumbers (boolean, default: false): Hide all numbers from the diagram

**Flows:**

- sankey-settings-colorscheme (enum, default: "default", options: ["default"]): Color scheme to use for flows, all valid palettes are in the `const VALID_COLOR_PALETTES` exported from `src/lib/colors`:
  - if "default": use `const paletteDefault` exported from `src/lib/colors`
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
- sankey-settings-sort-nodes-by-linenumber (boolean, default: false): If checked the nodes will be sorted by their line number instead of alphabetically from their name

**Advanced:**

- sankey-settings-canvas-width (integer, default: 1920, min: 0): Width of the canvas in pixels
- sankey-settings-canvas-height (integer, default: 1080, min: 0): Height of the canvas in pixels
- sankey-settings-font-size (integer, default: 20, min: 0): Font size for the node labels and other text elements
- sankey-settings-disable-watermark (boolean, default: false): If checked the "SankeyDiagram.net" watermark rendered at the bottom-center of the canvas will be hidden

**Debug:**

- sankey-anonymize-data-button (button): On click the input data will be anonymized, all node names will be replaced with random strings and all values multiplied with a random decimal factor (the same factor for all values so it stays proportional to the original values)

## Sankey Diagram Exporting

The user can export the diagram in the following formats:

- PNG
- SVG
- Share Link (generated a url using query parameters that include:
  - `?content=` the flow data from the input textarea compressed using LZ with the lz-string library and encoded as base64)
  - the **non-default** settings serialized as query parameters using `&setting-id=value` pairs (e.g. `&sankey-settings-hidezeros=false`)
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
