# Forma by Satyam · V17

## Cards ke aas-paas ki site

- Header, categories, hero, bag aur checkout ki top bar, trust panel aur footer gehre plum `--night` par hain. Product list halke background par hai. Headings Bricolage Grotesque mein hain, baaki sab DM Sans mein. Yeh sab `src/site` mein hai, cards ka CSS `home.css` mein alag hai.
- Header ab har screen par sticky hai, isliye search aur Bag scroll ke baad bhi haath mein rehte hain. Desktop par header mein naam, search, Saved aur Bag hain. Phone par header sirf chhota naam aur hamesha dikhne wala search rakhta hai; Saved, Orders aur Bag neeche ke tabs mein hain.
- Phone par tabs chaar hain: Shop, Orders, Wallet, Bag. Bag ke icon par count rehta hai. Desktop par upar ki patli bar mein My orders, Wallet balance aur Help hain. Help tab nahi hai: Help footer mein aur checkout ke andar hai. Bag ki apni Help panel pehle se thi, woh waise hi rakhi hai.
- Categories ek chhoti row hain: icon 23px, naam 12–14px, har button kam se kam 48px. 320px se neeche hi woh do rows mein toot-ti hain.
- Hero ek patli patti hai: ek line ka vaada, daayein taraf artwork ka ek tukda, aur neeche wahi stub katai jo checkout receipt ki perforation banata hai. Text ke peeche koi texture nahi hai. Hero sirf All mein dikhta hai; category, search, Saved ya Bag kholne par hat jaata hai.
- Phone par pehla card 351×482 par lagbhag 180px aur 390×664 par lagbhag 200px neeche shuru hota hai. 482px par ek card (192px) aur tab bar (56px) dono dikhne ke liye card ko lagbhag 232px ke upar shuru hona padta hai, isliye 240px ki maang se thoda upar rakha hai, taaki pehle card ki poori price tabs ke peeche na chhupe.
- Desktop 1280×800 par pehli row ke naam aur price bina scroll ke dikhte hain: upar ka hissa lagbhag 350px rehta hai.
- List ke neeche teen hisse hain: Clear before you pay, How it works aur Good to know. Alag page sirf Help aur 404 hain. Naya section tabhi jodo jab woh kharidne mein madad kare.
- Trust panel aur Help mein sirf wahi baatein hain jo flow mein sach hain. Real payments connect hone par “Will I be charged right now?” ka jawab `src/site/Sections.tsx` mein badalna hai. Refund ya support ki policy tabhi likho jab woh tay ho.

## Cards aur product detail

- Har card ka rang sirf upar ke artwork tak hai. Glass ke kinare aur ceramic tile ke peeche ki lehron se product ki alag pehchaan banti hai. Neeche safed panel par naam, validity, activation aur poori USDT price ek hi jagah milte hain.
- Glass aur background ko 704 × 440 ki jagah 1536 × 960 par dobara render kiya hai. Logo ka alag SVG usi camera angle par baitha hai. Shadow sirf logo ke neeche hai. Card tap karne par badi view bhi wahi dono files istemaal karti hai.
- DM Sans mein naam aur price ko zyada weight diya hai. Card ka + gahre plum rang mein hai. Add karne par violet tick aur tab ya header ka count confirmation dete hain. Heart aur + ke liye alag 48px touch targets hain.
- Logo aur artwork waise hi hain. Safed panel ka text wapas pehle wale style mein hai: validity aur access type ke beech ek chhota dot hai, price row ke upar koi hairline nahi hai, aur naam, facts aur price unit ka weight wahi hai jo V17 mein tha. Hover par sirf background artwork 4.5% zoom hoti hai, logo wahi rehta hai; tap par card .984 tak daba-ta hai.
- Card kholne par wahi artwork badi hoti hai: card ka picture ek top-layer popover mein sheet ke art slot tak jaata hai, aur band karne par wahi rasta wapas jaata hai. Sheet ka apna artwork is dauran chhupa rehta hai aur kuch animate nahi karta. Jaldi tap karne par flight beech mein hi muda deti hai. Popover API na ho toh sheet pehle ki tarah neeche se aati hai. Reduced motion mein koi flight nahi.
- Product sheet mein total aur dono buttons har size par dikhte hain. Chhoti screen par sheet ka baaki hissa unke peeche scroll hota hai, aur scroll ke ant mein kuch bhi unke neeche nahi chhupta.
- Phone par do columns aur neeche se khulne wali product sheet hai. Desktop par chaar columns aur side by side artwork aur details hain. Back, Escape, × aur phone par artwork neeche swipe karne se product band hota hai. Reduced motion ka bhi support hai.

## Dhoondhna aur Bag

- All poora catalog wapas laata hai. Paanch shortcuts AI tools, Design, Work, Code aur Media ko ek row mein rakhte hain. Bade system fonts par jagah ke hisaab se row wrap hoti hai.
- Code mein pehle Cursor Pro aur GitHub Copilot milte hain. ChatGPT Plus jaise shared tools baad mein aate hain. Price ya A–Z sort chuno toh wahi order chalta hai. Ek offer ki price, saved state aur bag entry sab categories mein ek hi rehti hain. Code se ChatGPT Plus khologe toh code review ka example milega. Design se khologe toh images ka.
- Header ke top right mein Bag desktop par hai, phone par tab bar mein. Card ka plus item add karta hai. Check se Bag khulta hai. Product details mein price alag row mein hai. Lavender Add to bag ke baad usi jagah View bag aata hai. Violet Buy now sirf selected offer ka Checkout kholta hai; uska arrow hover aur tap par aage badhta hai. Bag unchanged rehta hai. Card composition aur original art unchanged hain.
- Add karne par artwork ki chhoti copy Bag tak jaati hai, chahe woh header mein ho ya tab mein. Count tab badalta hai jab woh copy pahunchti hai; bag ka state aur screen reader ka naam turant update ho jaate hain. Product sheet se add karne par sheet hi Bag ko dhak leti hai, isliye wahan count turant badalta hai. Flight kabhi tap ko nahi rok-ti.
- Bag mein selected offers addition order mein aate hain. Dedicated view mein Back, count aur Help, compact rows, inline Undo, har product ke saath delivery method aur timing, aur har size par sticky total aur Checkout hai. Multi-unit offers mein minus aur plus se count badalta hai. Ek se kam ya stock limit se zyada units select nahi ho sakte. Desktop par summary right side mein hai. Checkout se poore bag ka total aur delivery terms dikhte hain.
- Browser Back aur top Back same shopping position par laate hain. Bag ke product view se wapas Bag khulta hai. Remove sirf Bag row mein hai. Undo Bag chhodne tak available hai, including the last removed item.
- Categories ka faisla abhi 16 in-stock offers aur ek out-of-stock offer ke basis par hai. Real shoppers ke saath dekhna hoga ki Work aur AI tools se alag products mil rahe hain ya nahi.

## Search, Sort aur Saved

- Search hamesha header mein dikhta hai, phone par bhi. Pehle wala search overlay aur uska history layer hata diya gaya hai: ab Back se search band nahi hota, category tap ya clear button se query saaf hoti hai. Product visit ke baad bhi query wahi rehti hai.
- Search mein “chat gpt” aur “chat-gpt” teeno offers dikhate hain. “copliot” par suggestion tabhi apply hota hai jab customer use chune. Code mein “spotify” dhoondhne par wohi query poore catalog mein chala sakte hain.
- Phone par Sort neeche se khulta hai. Desktop par options trigger ke paas milte hain. Price sort poore period ke USDT amount par hai. Browser Back se Saved ke pehle wali category, query, sort aur scroll position wapas milti hai.
- Plus ka design aur normal quick add wahi hai. Agar offer mein `requirement` hai toh plus pehle detail kholta hai. YouTube Premium ka US region aur ChatGPT Pro ka separate account fictional examples hain, verified product policies nahi.
- Replit Core active offer hai jiska stock abhi zero hai. All aur Code mein har sort ke baad bhi yeh aakhri card hai. Price aur validity visible hain. Plus ki jagah “Out of stock” hai. Heart aur detail chalte hain. Aise offers ka amount Bag total mein nahi judta aur unhe hataane ke baad hi checkout khulta hai. Retired offers browsing aur search se hidden hain.
- Matching aur suggestions `src/home/discovery.ts` mein hain. Sort, counts aur conditions ki styles `src/home/discovery.css` mein hain.

## Original violet V17 · Checkout, Payment aur My orders

- Bag se Checkout, aur product se Buy now ek hi checkout kholte hain. Direct quantity badalne se bag update nahi hota. Edit bag se bag wapas milta hai. Har row mein art, duration, delivery type, timing, start aur relevant restriction rakho. Total full USDT mein hai.
- White receipt ki perforation ab products ke neeche receipt ka kinara hai. Total hamesha action ke saath rehta hai, chahe ek item ho ya solah, taaki total aur main button har screen par saath dikhein. Violet Forma pocket aur same typography dono screens ko jodte hain. Mobile par action thumb ke paas hai aur desktop par summary ke saath right column mein hai. Reduced motion setting ka respect karo.
- Bag, Checkout aur Payment teeno mein total aur main button har size par dikhte hain, 351×482 par bhi. Content unke peeche scroll hota hai; screen ke ant mein kuch bhi unke neeche nahi chhupta.
- Continue to payment ke baad amount, expandable order summary aur payment method dikhte hain: Wallet balance, TRON (TRC20) aur BNB Smart Chain (BEP20). Wallet tabhi chuna ja sakta hai jab balance total ko cover kare; warna woh row disabled rehti hai aur dikhati hai kitna aur chahiye. Pay button par total aur paas mein simulation notice hai. Button baar baar tap karne par ek hi order banta hai. Koi funds transfer nahi hote.

## Wallet

- Phone par Wallet tab aur desktop par upar ki bar mein “Wallet 0.00 USDT” se wallet khulta hai. Woh checkout jaisa hi full-screen surface hai: plum top bar, balance card, Add money aur Activity.
- Balance card mein available balance, ek hi line ka demo note aur Add money hai. Add money ek bottom panel kholta hai: chaar quick amounts (10, 25, 50, 100), apna amount (1 se 10,000 USDT, do decimals tak) aur confirm. Galat amount par message dikhta hai aur panel wahi rehta hai.
- Activity mein har top-up aur wallet se bhara gaya order, reference aur amount ke saath dikhta hai. Balance kabhi zero se neeche nahi jaata.
- Wallet se payment par button “Pay X USDT from wallet” banke kaam karta hai; network hint aur simulation note badal jaate hain. Order receipt mein “Wallet balance” likha aata hai. Backend wallet payment refuse kare toh balance nahi kat-ta aur button wapas chalu ho jaata hai.
- Wallet screen reload ke baad bhi khuli rehti hai. Back pehle panel band karta hai, phir wallet, phir catalog.
- Yeh sirf frontend hai. Balance aur activity `src/home/wallet.ts` ki teen functions (`fetchWallet`, `requestTopUp`, `requestSpend`) se aate hain; abhi woh demo store `forma.v18.wallet` use karti hain. Backend jodne ke liye sirf woh teen functions badalni hain, aur balance, amount aur account ki jaanch server par hi honi chahiye.
- Pay button pehle Confirming… (spinner) mein jaata hai, phir tick ke saath Paid ban jaata hai, phir order khulta hai. Beech mein taps ignore hote hain aur Back se confirmation poori tarah cancel ho jaata hai.
- Confirmation par bag se liye gaye products hat jaate hain. Buy now se existing bag nahi badalta. Back se My orders khulta hai. ChatGPT Plus aur Figma Pro ka total 34.80 USDT hai. Activation link pehle ready hota hai. Invite Check status se ya 45 seconds mein ready dikhta hai. Ye timing sirf frontend mein flow check karne ke liye hai.
- Order confirmation par site ka sabse khaas animation hai: Forma pocket neeche se upar aata hai, tick draw hoti hai, ek ring nikal-ti hai aur items neeche se uthte hain. Yeh har order ke liye sirf ek baar chalta hai; history se usi order ko dobara kholne par sirf screen aati hai.
- Ready items pehle dikhte hain. Activation, redemption, invite, code aur login ke labels alag hain. Links, code aur login details mask rehte hain aur app switch, Back ya inactivity par hide ho jaate hain. Product ke saath mile login ke liye buyer se apna password ya OTP kabhi nahi maangna hai.
- Reference copy kar sakte ho. Order summary expand karne par local date, payment aur delivery details milti hain. Bag se My orders kholo. History isi browser mein hai. Storage mein catalog IDs, quantities, prices, payment method, fictional reference, status aur timestamps hain. Wallet demo store mein sirf balance aur activity entries hain. Koi private access details save nahi hote.
- `src/home/purchase.ts` aur `purchase.css` checkout aur common product rows sambhalte hain. Payment UI `src/home/payment.ts` aur `payment.css` mein hai. Order logic `src/home/order.ts`, delivery `src/home/orderAccess.ts`, styling `src/home/order.css` aur artwork `public/home/signature/forma-pocket.svg` mein hain. Production mein payment confirmation aur har item ka access server se verify karna hoga. Browser ka local state authorization ke liye use nahi karna hai.

## Motion

- Sab transitions `src/home/motion.ts` mein hain: tap feedback 120ms, nayi screen 320ms, artwork 340ms, badge 260ms. Arrivals `cubic-bezier(.16, 1, .3, 1)` par aate hain aur travelling artwork `cubic-bezier(.25, .8, .25, 1)` par. Koi bhi helper user ko nahi rok-ta, aur reduced motion setting mein sab band ho jaate hain.
- Screen sirf slide nahi hoti: container 20px khisakta hai aur uske blocks ek-ek karke 36ms ke gap se uthte hain, isliye har screen banti hui lagti hai. Product sheet khulte time category, naam, description aur facts isi tarah aate hain.
- Bag > Checkout > Payment mein aage jaane par screen daayein se aati hai, Back par baayein se. Direction `src/home/route.ts` ke depth counter se aati hai, isliye Forward aur Back dono sahi disha mein aate hain.
- Card tap par card thoda daba-ta hai, artwork card se sheet tak ek hi rasta jaata hai, aur sheet ki surface uske neeche 280ms mein settle hoti hai. Band karne par sheet aur veil saath jaate hain aur artwork wapas card par utarta hai.
- Add par artwork ki copy ek hi arc par Bag tak jaati hai: 16 samples wala curve, 460ms, aakhir mein halka fade aur Bag icon par ek pop. Card ki picture bhi ek chhota pulse deti hai aur Add button ek baar pop karta hai.
- Category, Saved ya sort badalne par sirf dikhne wale cards 10px uthte hain; delay nau cards ke baad nahi badhta. Search type karne par koi animation nahi hai.
- Quantity badalne par total ke digits slide hokar badalte hain: purana number upar jaata hai, naya neeche se aata hai. Beech mein purana copy screen readers se chhupi rehti hai.
- Scroll par koi fade-in, parallax ya lagataar chalne wala animation nahi hai. Sirf header ka shadow badalta hai.

## Aage ke edits

Offers `src/catalog.ts` mein hain. Storefront ke sample limits aur delivery overrides `src/home/offers.ts` mein hain. Homepage ka order aur extra categories ke use cases `src/home/selection.ts` mein hain. Layout `src/home/Home.tsx`, `home.css` aur `detail.css` mein hai. Browser interactions `detail.ts` mein hain. Bag ka state aur layout `src/home/bag.ts` aur `src/home/bag.css` mein hai. Wallet ka state, screen aur backend seam `src/home/wallet.ts` aur `src/home/wallet.css` mein hai. Motion `src/home/motion.ts` mein hai aur history ki disha `src/home/route.ts` mein. Empty bag illustration `public/home/signature/bag.svg` mein hai.

Naye layout ne sirf cards ke aas-paas ka hissa badla hai: cards ka design, artwork, size, layout, prices, catalog aur order ka logic waise hi hain.

Prices aur offers sample hain. Bag offer IDs aur quantity locally save karta hai. Saved mein sirf IDs hain. Storage unavailable hone par in-memory mode use hota hai. Payment, order, account aur delivery connected nahi hain.
