# SankeyDiagram.net

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.22033733.svg)](https://doi.org/10.5281/zenodo.22033733)

The rewrite of [SankeyDiagram.net](https://sankeydiagram.net), a web app that generates Sankey diagrams from a plain-text syntax. Everything runs in the browser: there is no server, no account and no tracking.

**Status: 2.0.0 release candidate, in public testing.** Links shared from the current site keep working. If something looks wrong or breaks, please open an issue in this repository.

Built with TanStack Start (prerendered to static files), React 19, TypeScript, Tailwind CSS v4 and shadcn/ui (Base UI).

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

The build prerenders the landing page, every page in `content/`, `404.html`, `sitemap.xml` and `robots.txt` as plain static files. Deploy the **`dist/client`** directory (Cloudflare Pages: build command `pnpm build`, output directory `dist/client`). No server or worker is needed; `dist/server` is only used during the build. `public/_headers` sets the caching headers for Cloudflare Pages.

Supported browsers are the ones Tailwind CSS v4 supports: Chrome and Edge 111+, Firefox 128+, Safari 16.4+.

## Contact

If you have any questions, need help, a special license, or something else, you can contact me via GitHub Issues, or using the following methods:

- mail: [jonas@jonasdoesthings.com](mailto:jonas@jonasdoesthings.com)
- web: [jonasdoesthings.com](https://jonasdoesthings.com/)

## Citation

Citation metadata is available in [CITATION.cff](CITATION.cff).

General Citation Recommendation:

> Lorenz, J. (2021). SankeyDiagram.net [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.22033733

## License

Licensed under the [MIT License](LICENSE.md).
