# SankeyDiagram.net

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.22033733.svg)](https://doi.org/10.5281/zenodo.22033733)

SankeyDiagram.net is a simple and modern generator for Sankey Diagrams. Everything runs locally in the browser, no server or account. 

<a href="https://www.buymeacoffee.com/JonasDoesThings" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/default-orange.png" alt="Buy Me A Coffee" height="41" width="174"></a>

Live Version: [https://sankeydiagram.net/](https://sankeydiagram.net/)  
Example Diagram: [https://sankeydiagram.net/?content=PTAEGUHkFUCUGECioD...](https://sankeydiagram.net/?content=PTAEGUHkFUCUGECioDaA1AggGWsgFAMYCGAdqAEYCmoRoA5APx0CUAuqACoawDiiHoPCniQskWK2YAoAO5EA5tRQBmAAyr2AFyIAPSgGdZCpQ3YAbAJYA3CyXlTLNu6gDs69gCdKJTQ+u35VAAmd1AAV00LS0iDPydAlQ1QW01KDxJKXzlFVFNkkisDSLspW0L9YoS8/gAxQ1r9VABGAFYk8AAyAAU21SkG5rb2RDCPAHtwTTGdHTbSgqKA3PYKsYIAa0NVjcaUIdAAEg5wLAwjHJQ871SPbVsAW2upa7S7kkefZdB7sfIo6nkREehh+fzMAKBBkGSQIZiI+gAFqAxgAzUCw0gg37/UCA4GofbEEgAEwAnuiPGFEc8fK8iA9rs1QpRCp9IhtMoZsiYVmFyPoCB4LAAHSJjEhbPkCoWiizi3ZNJJAogAL3FoGFQseUn0UsFIrFEqZ7AymhRlh0Or1MsNCqS+mFY0iKNJVv5+tl8q+moMhh9+l2IS0COolAI4rG9wsFXOPNAiLGwuFAR1CMTyecKFaSRRYzGxNT6aWexhZidCJTCaTxcVSQ8pGJkeSqXu+iAA=)  
User Guide: [https://sankeydiagram.net/how-to/create-a-sankey-diagram](https://sankeydiagram.net/how-to/create-a-sankey-diagram)


## Development

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm check      # typecheck + lint fixes
pnpm test
pnpm build
```

See `AGENTS.md` for the input syntax, settings and code conventions.

The `pnpm build` prod-build prerenders the landing page, every page in `content/`, standalone diagram SVGs, `404.html`, `sitemap.xml` and `robots.txt` as plain static files. Deploy the **`dist/client`** directory. No server or worker is needed; `dist/server` is only used during the build. `public/_headers` sets the caching headers for Cloudflare Pages.

## Docker

Build the Dockerfile and run it on port 8080:
```bash
docker build -t sankeydiagramnet . && docker run -p 8080:80 sankeydiagramnet
```

## Contact

If you have any questions, need help, or something else, you can contact me via GitHub Issues, or using the following methods:

- mail: [jonas@jonasdoesthings.com](mailto:jonas@jonasdoesthings.com)
- web: [jonasdoesthings.com](https://jonasdoesthings.com/)

## Citation

Citation metadata is available in [CITATION.cff](CITATION.cff).

General Citation Recommendation:

> Lorenz, J. (2021). SankeyDiagram.net [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.22033733

## License

Licensed under the [MIT License](LICENSE.md).
