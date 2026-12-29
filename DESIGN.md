# Forma by Satyam · V16

Is version mein V15 ka violet wordmark, seller ka naam aur compact header hain. Cards ka reference orange Forma V14 hai. Purane links ko waise hi rakhna hai. Har naye design ke liye alag link dena hai.

## Cards aur product detail

- Har card ka rang sirf upar ke artwork tak hai. Glass ke kinare aur ceramic tile ke peeche ki lehron se product ki alag pehchaan banti hai. Neeche safed panel par naam, validity, activation aur poori USDT price ek hi jagah milte hain.
- Glass aur background ko 704 × 440 ki jagah 1536 × 960 par dobara render kiya hai. Logo ka alag SVG usi camera angle par baitha hai. Shadow sirf logo ke neeche hai. Card tap karne par badi view bhi wahi dono files istemaal karti hai.
- DM Sans mein naam aur price ko zyada weight diya hai. Card ka + gahre plum rang mein hai. Add karne par violet tick aur header ka count confirmation dete hain. Heart aur + ke liye alag 48px touch targets hain.
- Phone par do columns aur neeche se khulne wali product sheet hai. Desktop par chaar columns aur side by side artwork aur details hain. Back, Escape, × aur phone par artwork neeche swipe karne se product band hota hai. Reduced motion ka bhi support hai.

## Dhoondhna aur Bag

- All poora catalog wapas laata hai. Paanch shortcuts AI tools, Design, Work, Code aur Media ko ek row mein rakhte hain. Bade system fonts par jagah ke hisaab se row wrap hoti hai.
- Code mein pehle Cursor Pro aur GitHub Copilot milte hain. ChatGPT Plus jaise shared tools baad mein aate hain. Price ya A–Z sort chuno toh wahi order chalta hai. Ek offer ki price, saved state aur bag entry sab categories mein ek hi rehti hain. Code se ChatGPT Plus khologe toh code review ka example milega. Design se khologe toh images ka.
- Header ke top right mein Bag scroll ke dauraan bhi milta hai. Product mein Add to bag ke baad usi jagah View bag aata hai. Bag mein har product ki alag compact row hai. Uske andar thumbnail, validity, price aur remove button saath dikhte hain. Bag ke paas wala back arrow ya header mein Bag dobara tap karo toh pichhli category, search aur scroll position wapas aate hain.
- Categories ka faisla abhi 16 sample offers ke basis par hai. Real shoppers ke saath dekhna hoga ki Work aur AI tools se alag products mil rahe hain ya nahi.

## Aage ke edits

Offers `src/catalog.ts` mein hain. Homepage ka order aur extra categories ke use cases `src/home/selection.ts` mein hain. Layout `src/home/Home.tsx`, `home.css` aur `detail.css` mein hai. Browser interactions `detail.ts` mein hain. Artwork ka tareeka `studio/README.md` mein hai.

Prices aur offers sample hain. Reload par local bag aur saved items reset hote hain. Payment, order, account aur delivery connected nahi hain.
