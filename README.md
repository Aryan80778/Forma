# Forma by Satyam

Forma by Satyam is a mobile-first subscription catalog with 16 independent sample offers. Open a product by tapping its artwork, title, validity or price. The close button, backdrop, Escape and browser Back return to the catalog. A phone also supports a downward swipe on the artwork. Search, categories, sorting, favorites and the bag work locally. The plus turns into a check when an item is added. In the bag the same control removes the item. Reloading resets the selection. No payment, account or delivery service is connected. On mobile the magnifying glass reveals the search field. Tap the Forma mark to return to the full catalog. See [DESIGN.md](DESIGN.md) for design decisions.

## Run

Use Node 22.12+ or 24. From the project root run the following.

```sh
npm ci
npm run dev
```

Open the address Vite prints. For a production build and local review run the following.

```sh
npm run build
npm run preview
```

The build writes a static `dist` directory. Host at the origin root. `routes.mjs` supplies an entry document for each route.

| Path | Purpose |
| --- | --- |
| `/`, `/home/` | Current catalog |
| `/home/#product/chatgpt-plus` | Direct link to one offer on the same page |
| `/forma/`, `/forma-enhanced/` | Earlier interactive storefront |
| `/forma-classic/` | Previous white gallery |
| `/original/` | First Forma study |
| `/forma-v2/` | Earlier tinted cards |
| `/prism/`, `/sola/`, `/relay/` | Previous studies, including a legacy alias for Sola |
| `/studio/` | Existing V2-only local editor, separate from the current storefront |

## Test

After building, run the Playwright suite. It reads the actual output from disk in Chromium without a local web server.

```sh
npx playwright install chromium
npm test
```

For an installed Chromium, skip installation and set `CHROMIUM_PATH` to its executable. To run against a deployment set `TEST_URL` to its origin. For the current storefront use `npm test -- tests/home.spec.ts tests/detail.spec.ts`. The earlier shop tests use their own routes.

## Project map

- `home/index.html` and `src/home/Home.tsx` render the catalog to static HTML during the build. `src/home/detail.ts` handles the product sheet, deep links and focus. `home.css` and `detail.css` contain the responsive rules. `public/home/original/` contains each product's original Forma background with its own projected SVG. Both layers are shared with the details view. The custom lettering and standalone symbol are `public/home/signature/forma.svg` and `initial.svg`. The same folder contains the category illustrations and the small activation and timing icons. The seller byline is editable HTML.
- `src/catalog.ts` defines prices in hundredths of a USDT and one record per offer. `src/home/selection.ts` adds Apple Music, omits sold-out Replit Core and orders all available offers in a single Subscriptions grid. New IDs follow the curated list. Each record has an independent artwork key.
- `src/main.tsx`, `src/forma.tsx`, `src/enhanced.css`, `src/storefronts.tsx` and `src/shared.tsx` are part of the earlier interactive gallery.
- The existing V2 editor lives in `src/maker`. Its browser-local draft library is separate from the current catalog. Earlier instructions are in [STUDIO.md](STUDIO.md).
- The [offline art scripts](studio/README.md) are optional. The customer experience only uses the finished images. See `notices/` for licenses.

Only earlier interactive routes use browser storage for a demonstration bag and saved items. The new homepage does not read, modify or send this information.
