# Forma by Satyam · V17

This branch contains the violet storefront with 17 independent offers. It runs as a static frontend with fictional products, simulated USDT payments and on-site delivery. No wallet, email, account or payment service is connected.

## Run locally

Use Node.js 22.12+ or 24. Run `npm ci` followed by `npm run dev`. Both `/` and `/home/` open the catalog.

## Shopping flow

- Browse by category, search, sort or save products. Replit Core appears last in All and Code. Its details are available while checkout is disabled.
- Open `/#product/chatgpt-plus` and select Buy now to leave the bag unchanged. Alternatively add ChatGPT Plus and Figma Pro to the bag and open `/#bag` to try a two-item checkout for 34.80 USDT.
- Choose Checkout → Continue to payment. Select TRC20 or BEP20 and confirm the simulated payment. Order details shows the activation link and the pending team invite. Check status advances the simulated delivery.
- Open Bag → My orders to revisit orders. History is local to the browser. A refresh clears an unfinished checkout. Delivery details use fictional values and remain masked until revealed.

## Code

- `src/catalog.ts` defines base offers. `src/home/selection.ts` and `offers.ts` configure product order, categories, delivery, stock and quantity limits. Prices use hundredths of a USDT.
- `src/home/Home.tsx` renders the storefront. The adjacent detail, discovery, bag, purchase, payment and order modules handle their respective screens. Artwork is in `public/home/`.
- `src/home/orderAccess.ts` handles activation links, redeem links, redeem codes, team invites and issued sign-in details. Replace the simulated flow with server-authorized responses before production. Keep real credentials and tokens out of the static bundle and browser storage.

## Test and build

Run `npm run build` to generate `dist/`. Run `npx playwright install chromium` once or set `CHROMIUM_PATH` to an installed Chromium executable. Run `npm test` to test the built files offline. Use `npm run preview` to inspect the production build locally.
