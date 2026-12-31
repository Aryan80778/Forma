# Forma by Satyam

The V17 shopping experience keeps the existing 16-offer storefront and adds a dedicated responsive bag. Each offer has its own ID, price in hundredths of USDT, validity and delivery method.

- Tap + to add. Offers with a requirement open their details first. An added check opens the bag. Removal is explicit, with Undo available until leaving the bag.
- Try “chat gpt”, “copliot”, or “spotify” in Code. Search supports aliases, suggested corrections and expanding to the whole catalog. Phone sorting uses a bottom sheet.
- Use Back to return to the same results, sort order and scroll position. Product details open from both the catalog and bag.
- Review bag opens a read-only summary. Buy now reviews one offer without modifying the bag. There is no checkout, payment, account or delivery service. Offers and amounts are fictional.
- The bag stores IDs and quantities locally. Saved stores IDs only.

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


## Connecting the storefront later

The storefront uses fictional offers. See `src/home/offers.ts` for the public `StoreOffer` type and mock settings. Replace the fixture mapping in `src/home/selection.ts` with your public offers when integrating. The current build renders the catalog statically.

- Each offer has its own stable ID. Price is in hundredths of USDT. Quantity is independent of duration.
- Use exactly one delivery label per offer. The five labels are Activation link, Redeem link, Team invite, Redeem code and Email & password. The last label describes access provided to a buyer. Never put passwords, redeemable tokens or actual delivery links in public catalog data or browser storage.
- The quantity limit defaults to one. Set `maxQuantity` to enable multiple units and optional `stock` to cap them. Unavailable offers stay out of default browsing. Their names remain searchable, and saved entries, bag items and direct links still work. Try /#product/replit-core. Unavailable items block review and do not contribute to the bag total.
- Set optional `requirement` text for important offer-specific conditions. The US region and separate-account examples are fictional. Showing the notice does not validate eligibility.
- `reviewProduct` and the bag review in `src/home/bag.ts` are local only. A future checkout should send only offer IDs and requested quantities, with price, stock and eligibility rechecked by the existing backend.
