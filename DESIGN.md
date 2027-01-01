# Forma by Satyam · V17

## Cards ke aas-paas ki site

- Header, categories, hero, bag aur checkout ki top bar, trust panel aur footer gehre plum `--night` par hain. Product list halke background par hai. Headings Bricolage Grotesque mein hain, baaki sab DM Sans mein. Yeh sab `src/site` mein hai, cards ka CSS `home.css` mein alag hai.
- Hero sirf All mein dikhta hai. Category, search, Saved ya Bag kholne par hat jaata hai taaki results upar rahein.
- List ke neeche teen hisse hain: Clear before you pay, How it works aur Good to know. Alag page sirf Help aur 404 hain. Naya section tabhi jodo jab woh kharidne mein madad kare.
- Phone par neeche Shop, Orders aur Help ke tabs hain.
- Trust panel aur Help mein sirf wahi baatein hain jo flow mein sach hain. Real payments connect hone par “Will I be charged right now?” ka jawab `src/site/Sections.tsx` mein badalna hai. Refund ya support ki policy tabhi likho jab woh tay ho.

## Cards aur product detail

- Har card ka rang sirf upar ke artwork tak hai. Glass ke kinare aur ceramic tile ke peeche ki lehron se product ki alag pehchaan banti hai. Neeche safed panel par naam, validity, activation aur poori USDT price ek hi jagah milte hain.
- Glass aur background ko 704 × 440 ki jagah 1536 × 960 par dobara render kiya hai. Logo ka alag SVG usi camera angle par baitha hai. Shadow sirf logo ke neeche hai. Card tap karne par badi view bhi wahi dono files istemaal karti hai.
- DM Sans mein naam aur price ko zyada weight diya hai. Card ka + gahre plum rang mein hai. Add karne par violet tick aur header ka count confirmation dete hain. Heart aur + ke liye alag 48px touch targets hain.
- Phone par do columns aur neeche se khulne wali product sheet hai. Desktop par chaar columns aur side by side artwork aur details hain. Back, Escape, × aur phone par artwork neeche swipe karne se product band hota hai. Reduced motion ka bhi support hai.

## Dhoondhna aur Bag

- All poora catalog wapas laata hai. Paanch shortcuts AI tools, Design, Work, Code aur Media ko ek row mein rakhte hain. Bade system fonts par jagah ke hisaab se row wrap hoti hai.
- Code mein pehle Cursor Pro aur GitHub Copilot milte hain. ChatGPT Plus jaise shared tools baad mein aate hain. Price ya A–Z sort chuno toh wahi order chalta hai. Ek offer ki price, saved state aur bag entry sab categories mein ek hi rehti hain. Code se ChatGPT Plus khologe toh code review ka example milega. Design se khologe toh images ka.
- Header ke top right mein Bag hai. Card ka plus item add karta hai. Check se Bag khulta hai. Product details mein price alag row mein hai. Lavender Add to bag ke baad usi jagah View bag aata hai. Violet Buy now sirf selected offer ka Checkout kholta hai. Bag unchanged rehta hai. Card composition aur original art unchanged hain.
- Bag mein selected offers addition order mein aate hain. Dedicated view mein Back, count aur Help, compact rows, inline Undo, har product ke saath delivery method aur timing, aur phone par sticky total aur Checkout hai. Multi-unit offers mein minus aur plus se count badalta hai. Ek se kam ya stock limit se zyada units select nahi ho sakte. Desktop par summary right side mein hai. Checkout se poore bag ka total aur delivery terms dikhte hain.
- Browser Back aur top Back same shopping position par laate hain. Bag ke product view se wapas Bag khulta hai. Remove sirf Bag row mein hai. Undo Bag chhodne tak available hai, including the last removed item.
- Categories ka faisla abhi 16 in-stock offers aur ek out-of-stock offer ke basis par hai. Real shoppers ke saath dekhna hoga ki Work aur AI tools se alag products mil rahe hain ya nahi.

## Search, Sort aur Saved

- Search mein “chat gpt” aur “chat-gpt” teeno offers dikhate hain. “copliot” par suggestion tabhi apply hota hai jab customer use chune. Code mein “spotify” dhoondhne par wohi query poore catalog mein chala sakte hain.
- Phone par Sort neeche se khulta hai. Desktop par options trigger ke paas milte hain. Price sort poore period ke USDT amount par hai. Browser Back se Saved ke pehle wali category, query, sort aur scroll position wapas milti hai.
- Plus ka design aur normal quick add wahi hai. Agar offer mein `requirement` hai toh plus pehle detail kholta hai. YouTube Premium ka US region aur ChatGPT Pro ka separate account fictional examples hain, verified product policies nahi.
- Replit Core active offer hai jiska stock abhi zero hai. All aur Code mein har sort ke baad bhi yeh aakhri card hai. Price aur validity visible hain. Plus ki jagah “Out of stock” hai. Heart aur detail chalte hain. Aise offers ka amount Bag total mein nahi judta aur unhe hataane ke baad hi checkout khulta hai. Retired offers browsing aur search se hidden hain.
- Matching aur suggestions `src/home/discovery.ts` mein hain. Sort, counts aur conditions ki styles `src/home/discovery.css` mein hain.

## Original violet V17 · Checkout, Payment aur My orders

- Bag se Checkout, aur product se Buy now ek hi checkout kholte hain. Direct quantity badalne se bag update nahi hota. Edit bag se bag wapas milta hai. Har row mein art, duration, delivery type, timing, start aur relevant restriction rakho. Total full USDT mein hai.
- White receipt ki perforation products aur total alag karti hai. Violet Forma pocket aur same typography dono screens ko jodte hain. Mobile par action thumb ke paas hai aur desktop par summary ke saath right column mein hai. Reduced motion setting ka respect karo.
- Continue to payment ke baad amount, expandable order summary aur USDT network dikhte hain. TRON (TRC20) aur BNB Smart Chain (BEP20) examples hain. Pay button par total aur paas mein simulation notice hai. Button baar baar tap karne par ek hi order banta hai. Koi funds transfer nahi hote.
- Confirmation par bag se liye gaye products hat jaate hain. Buy now se existing bag nahi badalta. Back se My orders khulta hai. ChatGPT Plus aur Figma Pro ka total 34.80 USDT hai. Activation link pehle ready hota hai. Invite Check status se ya 45 seconds mein ready dikhta hai. Ye timing sirf frontend mein flow check karne ke liye hai.
- Ready items pehle dikhte hain. Activation, redemption, invite, code aur login ke labels alag hain. Links, code aur login details mask rehte hain aur app switch, Back ya inactivity par hide ho jaate hain. Product ke saath mile login ke liye buyer se apna password ya OTP kabhi nahi maangna hai.
- Reference copy kar sakte ho. Order summary expand karne par local date, payment aur delivery details milti hain. Bag se My orders kholo. History isi browser mein hai. Storage mein catalog IDs, quantities, prices, network, fictional reference, status aur timestamps hain. Koi private access details save nahi hote.
- `src/home/purchase.ts` aur `purchase.css` checkout aur common product rows sambhalte hain. Payment UI `src/home/payment.ts` aur `payment.css` mein hai. Order logic `src/home/order.ts`, delivery `src/home/orderAccess.ts`, styling `src/home/order.css` aur artwork `public/home/signature/forma-pocket.svg` mein hain. Production mein payment confirmation aur har item ka access server se verify karna hoga. Browser ka local state authorization ke liye use nahi karna hai.

## Aage ke edits

Offers `src/catalog.ts` mein hain. Storefront ke sample limits aur delivery overrides `src/home/offers.ts` mein hain. Homepage ka order aur extra categories ke use cases `src/home/selection.ts` mein hain. Layout `src/home/Home.tsx`, `home.css` aur `detail.css` mein hai. Browser interactions `detail.ts` mein hain. Bag ka state aur layout `src/home/bag.ts` aur `src/home/bag.css` mein hai. Empty bag illustration `public/home/signature/bag.svg` mein hai.

Prices aur offers sample hain. Bag offer IDs aur quantity locally save karta hai. Saved mein sirf IDs hain. Storage unavailable hone par in-memory mode use hota hai. Payment, order, account aur delivery connected nahi hain.
