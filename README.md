# Forma by Satyam

The V17 shopping experience keeps the existing 16-offer storefront and adds a dedicated responsive bag. Each offer has its own ID, price in hundredths of USDT, validity and delivery method.

- Tap + to add. An added check opens the bag. Removal is explicit, with Undo available until leaving the bag.
- Use Back to return to the same results, sort order and scroll position. Product details open from both the catalog and bag.
- Continue opens a read-only review. There is no checkout, payment, account or delivery service. Offers and amounts are fictional.
- Bag and Saved persist only offer IDs when browser storage is available.

## Development

Use Node 22.12+ or 24. Run `npm ci`, then `npm run dev`. Both `/` and `/home/` serve the same storefront. The bag is at `/#bag`.

## Verification

Run `npm run build` and `npm test`. The Playwright suite serves the static output directly from disk. Use `npx playwright install chromium` if needed or set `CHROMIUM_PATH` to your installed browser. The production files live in `dist/`.

## Project map

- `src/catalog.ts` and `src/home/selection.ts` define the offers and categories.
- `src/home/Home.tsx` contains the storefront and bag markup.
- `src/home/detail.ts` manages selection, navigation and product details.
- `src/home/bag.ts` and `src/home/bag.css` handle the bag, pricing, delivery information, help and review.
- `public/home/enamel/` contains the WebP and SVG pairs. The shopping bag artwork lives at `public/home/signature/bag.svg`.
