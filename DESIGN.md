# Forma by Satyam · V17

Is version mein V15 ka violet wordmark, seller ka naam aur compact header hain. Cards ka reference orange Forma V14 hai. Isi storefront ka existing link reuse karein. GitHub par Forma ki v17 branch maintain hoti hai.

## Cards aur product detail

- Har card ka rang sirf upar ke artwork tak hai. Glass ke kinare aur ceramic tile ke peeche ki lehron se product ki alag pehchaan banti hai. Neeche safed panel par naam, validity, activation aur poori USDT price ek hi jagah milte hain.
- Glass aur background ko 704 × 440 ki jagah 1536 × 960 par dobara render kiya hai. Logo ka alag SVG usi camera angle par baitha hai. Shadow sirf logo ke neeche hai. Card tap karne par badi view bhi wahi dono files istemaal karti hai.
- DM Sans mein naam aur price ko zyada weight diya hai. Card ka + gahre plum rang mein hai. Add karne par violet tick aur header ka count confirmation dete hain. Heart aur + ke liye alag 48px touch targets hain.
- Phone par do columns aur neeche se khulne wali product sheet hai. Desktop par chaar columns aur side by side artwork aur details hain. Back, Escape, × aur phone par artwork neeche swipe karne se product band hota hai. Reduced motion ka bhi support hai.

## Dhoondhna aur Bag

- All poora catalog wapas laata hai. Paanch shortcuts AI tools, Design, Work, Code aur Media ko ek row mein rakhte hain. Bade system fonts par jagah ke hisaab se row wrap hoti hai.
- Code mein pehle Cursor Pro aur GitHub Copilot milte hain. ChatGPT Plus jaise shared tools baad mein aate hain. Price ya A–Z sort chuno toh wahi order chalta hai. Ek offer ki price, saved state aur bag entry sab categories mein ek hi rehti hain. Code se ChatGPT Plus khologe toh code review ka example milega. Design se khologe toh images ka.
- Header ke top right mein Bag hai. Card ka plus item add karta hai. Check se Bag khulta hai. Product details mein price alag row mein hai. Lavender Add to bag ke baad usi jagah View bag aata hai. Violet Buy now selected offer ka alag review kholta hai. Bag unchanged rehta hai. Card composition aur original art unchanged hain.
- Bag mein selected offers addition order mein aate hain. Dedicated view mein Back, count aur Help, compact rows, inline Undo, har product ke saath delivery method aur timing, aur phone par sticky total aur Review bag hai. Multi-unit offers mein minus aur plus se count badalta hai. Ek se kam ya stock limit se zyada units select nahi ho sakte. Desktop par summary right side mein hai. Review bag poori list ka review kholta hai. Order ya payment submit nahi hota.
- Browser Back aur top Back same shopping position par laate hain. Bag ke product view se wapas Bag khulta hai. Remove sirf Bag row mein hai. Undo Bag chhodne tak available hai, including the last removed item.
- Categories ka faisla abhi 16 sample offers ke basis par hai. Real shoppers ke saath dekhna hoga ki Work aur AI tools se alag products mil rahe hain ya nahi.

## Aage ke edits

Offers `src/catalog.ts` mein hain. Storefront ke sample limits aur delivery overrides `src/home/offers.ts` mein hain. Homepage ka order aur extra categories ke use cases `src/home/selection.ts` mein hain. Layout `src/home/Home.tsx`, `home.css` aur `detail.css` mein hai. Browser interactions `detail.ts` mein hain. Bag ka state aur layout `src/home/bag.ts` aur `src/home/bag.css` mein hai. Empty bag illustration `public/home/signature/bag.svg` mein hai.

Prices aur offers sample hain. Bag offer IDs aur quantity locally save karta hai. Saved mein sirf IDs hain. Storage unavailable hone par in-memory mode use hota hai. Payment, order, account aur delivery connected nahi hain.
