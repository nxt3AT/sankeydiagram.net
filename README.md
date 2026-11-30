# SankeyDiagram.net (Experimental Rewrite)

An experimental, work-in-progress rewrite of [SankeyDiagram.net](https://sankeydiagram.net): a webapp that generates Sankey diagrams from a plaintext syntax.

Built with TanStack Start (prerendered to static files), React 19, TypeScript, D3, Tailwind CSS v4 and shadcn/ui (Base UI).

## Development

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm check      # typecheck + lint fixes
pnpm test
pnpm build
```

See `AGENTS.md` for the input syntax, settings and code conventions.

## Deployment

```bash
pnpm build
```

The build prerenders the landing page, every page in `content/`, `404.html`, `sitemap.xml` and `robots.txt` as plain static files. Deploy the **`dist/client`** directory (Cloudflare Pages: build command `pnpm build`, output directory `dist/client`). No server or worker is needed; `dist/server` is only used during the build.
