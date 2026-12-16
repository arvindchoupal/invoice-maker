# Dukaan flow: kamiyan aur fix (13 Dec 2026)

Poora flow code se padha (`components/dukaan/*`, `app/shop/[slug]/*`, `invoice-backend/src/routes/dukaan.routes.ts`) aur live demo `/demo/kirana` phone size par dekha.
Priority: 🔴 = order kho sakta hai / dukaan band ho sakti hai, 🟠 = dukaandaar ya grahak atak sakta hai, 🟢 = behtar banane wali.

---

## 🔴 Sabse zaroori (pehle yeh)

### ✅ 1. Dukaandaar ko naye order ki koi khabar nahi milti
- **Abhi:** order DB mein save ho jata hai, phir grahak ko "WhatsApp par order bhejein" dabana padta hai. Grahak ne Send nahi dabaya to dukaandaar ko kuch pata nahi chalta. Orders tab bhi khud refresh nahi hota; sirf tab badalne par ya "↻" dabane par.
- **Fix:**
  - Orders tab mein har 30 sec auto-refresh, naye order par awaaz + title mein `(2) Naya order`.
  - Naye order par owner ko email (SMTP pehle se hai).
  - Aage chalke PWA web-push notification.

### ✅ 2. Trial shop banate hi shuru ho jata hai, billing chalu hote hi purani dukaanein turant band ho jayengi
- **Abhi:** `POST /shop` par `trial_ends_at = aaj + 15 din`. Billing abhi live nahi, isliye sab free chal raha hai (`hasAccess || !billingLive()`). Jis din Razorpay plan ID daalenge, 15 din se purani har dukaan ka trial "khatam" dikhega aur grahak ko "online order band hai" dikhega.
- **Fix:** billing chalu karte waqt ek migration: `UPDATE dk_subscriptions SET trial_ends_at = launch_date + 15 din WHERE status='trial'`. Ya trial ko billing launch date se ginna.

### ✅ 3. Mobile number zaroori nahi hai
- **Abhi:** grahak bina number ke order kar sakta hai. Agar usne WhatsApp Send nahi dabaya, to dukaandaar uss grahak tak pahunch hi nahi sakta. Fake/mazaak wale order bhi aasaan.
- **Fix:** 10 digit mobile zaroori (frontend + backend `orderInput`).

### ✅ 4. Dukaan band karne par link aur QR "Ye dukaan nahi mili" dikhate hain
- **Abhi:** `published=0` par public API 404 deti hai. Dukaandaar ne QR counter par chipkaya hai, kuch din ke liye band kiya, to grahak ko lagega dukaan hi nahi hai.
- **Fix:** unpublished par bhi `closed: true` + dukaan ka naam aur WhatsApp button dikhao (jaise trial-khatam wala page).

### ✅ 5. Link (slug) badalne se purana link aur chhapa hua QR toot jata hai
- **Abhi:** sirf chhota sa warning text.
- **Fix:** purane slug ka redirect rakho (`dk_shop_slugs` table ya `old_slug` column), ya slug badalne se pehle confirm dialog: "Chhapa hua QR kaam karna band kar dega".

---

## 🟠 Onboarding (dukaan banana)

| # | Kami | Fix |
|---|------|-----|
| ✅ 6 | Backend `POST /shop` khaali WhatsApp number maan leta hai (`phone` mein `""` allowed). Aisa hua to order ka WhatsApp link `wa.me/?text=` toota hua banega. | Create par WhatsApp zaroori. |
| ✅ 7 | Backend bina saaman ke bhi dukaan publish hone deta hai (Dukaan tab ka checkbox se). Grahak ko khaali dukaan dikhegi. | `PUT /shop` mein `published=true` tabhi jab kam se kam 1 in-stock saaman ho. |
| 8 | Tayaar list mein rate pehle se bhare hain (hamare andaaze wale). Dukaandaar bina dekhe "Sab chunein" karke galat rate live kar sakta hai. | Rate box khaali rakho ya highlight karo "apna rate check karein"; ya MRP dikhao aur rate khud bharwao. |
| 9 | Khulne/band hone ka samay setup mein nahi poocha jata; default 8am–9pm lag jata hai. | Setup mein timing ka sawaal (ya Dukaan tab mein yaad dilaao). |
| 10 | Auto-live sirf usi phone par hota hai jisse dukaan bani (localStorage). | Backend mein `auto_publish_pending` flag ya pehla saaman judne par server khud publish kare. |
| 11 | Live hone ke baad koi "ab share karo" kadam nahi. Link aur QR hain, par dhyan nahi jata. | Pehli baar live hone par ek card: "🎉 Dukaan live! WhatsApp status par daalein" + QR download + "Main ne share kar diya" tick. |
| ✅ 12 | QR dukaan band hone par bhi dikhta hai; band dukaan ka QR print ho sakta hai. | Band ho to QR ke upar "Pehle dukaan chalu karein". |
| 13 | Shuru karne ki checklist nahi (saaman ✓, live ✓, share ✓, pehla order ✓). | Manage page ke upar chhoti progress checklist. |
| 14 | Dukaan ka logo/photo nahi daal sakte; har dukaan par same 🏪. | Shop photo upload (photo upload pehle se bana hai, wahi use karo). |
| 15 | Naya saaman ki default category "Atta-Chawal" hai; jaldi mein sab saaman ussi mein chala jata hai. | Default "Other" ya naam se category ka andaaza. |

## 🟠 Grahak ka order

| # | Kami | Fix |
|---|------|-----|
| 16 | Cart page refresh par khaali ho jata hai. | Cart localStorage mein (slug ke hisaab se). |
| 17 | Naam/pata har baar likhna padta hai; repeat grahak pareshan. | Naam, mobile, pata localStorage mein yaad rakho. |
| 18 | Raat ko dukaan "Abhi band" dikhati hai par order fir bhi chala jata hai, bina bataye ki delivery kab hogi. | Cart mein note: "Dukaan abhi band hai, kal {open time} ke baad delivery". |
| 19 | Order mein note likhne ki jagah nahi ("500 ka chhutta laana", "doodh subah chahiye"). | Optional "Kuch kehna hai?" field, WhatsApp message mein bhi. |
| 20 | Cart ka koi saaman stock se hat gaya to error aata hai "page refresh karo" aur poora cart chala jata hai. | Backend bataye kaunsa saaman hata; frontend sirf wo hataye, baaki cart rakhe. |
| 21 | Order ke baad grahak ke paas status dekhne ka tarika nahi. | Order status page `/shop/<slug>/order/<token>` (Naya → Pakka → Raaste mein → Pahuncha). |
| 22 | UPI sirf `upi://` link hai: laptop par kuch nahi khulta, QR nahi, aur paisa aaya ya nahi iska record nahi. | UPI QR dikhao; dukaandaar ke liye order par "💰 Paisa mila" tick. |
| 23 | "Saaman nahi mila" par likha hai "WhatsApp par likh dijiye", par button nahi. | Wahi WhatsApp button daalo, message pehle se bhara ho. |
| 24 | Dukaan link WhatsApp par share karne par preview mein slug se bana naam aata hai, dukaan ka asli naam/photo nahi. | `generateMetadata` mein shop data fetch karke asli naam + OG image. |
| 25 | Ek IP se 10 min mein 10 order ki limit. Jio/Airtel ka ek IP bahut logon ka hota hai, busy dukaan par asli grahak atak sakte hain. | Limit shop + phone number ke hisaab se, IP par dheeli. |

## 🟠 Dukaandaar ka order sambhalna

| # | Kami | Fix |
|---|------|-----|
| 26 | Status badalne (Pakka / Pahuncha diya / Radd) par grahak ko pata nahi chalta. | Status badalte hi "Grahak ko batayein" WhatsApp button, message bhara hua ("Aapka order #1003 pakka ho gaya"). |
| 27 | "Radd" ek tap mein ho jata hai, galti se dab sakta hai. | Radd par confirm. |
| 28 | Order ka bill nahi ban sakta, jabki yeh InvoiceWala hai. | Har order par "🧾 Bill banayein" → invoice form pehle se bhara. Yeh dukaan ko InvoiceWala se jodne ka sabse bada fayda hai. |
| 29 | Orders mein filter/search nahi (sirf aakhri 200). | Status tabs (Naya / Pakka / Pahuncha) + aaj ka total. |
| 30 | Aaj ki kamaai / kitne order, kahin dikhta nahi. | Manage page par "Aaj: 5 order · ₹1,240". |

## 🟢 UI (live demo phone par dekha)

| # | Kami | Fix |
|---|------|-----|
| 31 | Bina photo wale saaman ke icon ek jaise: Besan aur Suji dono peela gola, Maida safed gola, namak ke do ek jaise icon. Grahak pehchaan nahi pata. | Tayaar list ke 40 saaman ke liye asli chhoti photos bundle karo (ek baar ka kaam). |
| 32 | Card bade hain: ek screen par sirf 4 saaman. 40+ saaman wali dukaan mein bahut scroll. | List view (photo chhoti, ek line mein naam + rate + ADD) ya 3 column. |
| 33 | Dukaandaar ka saaman list mein reorder nahi hota (`sortOrder` hai par UI nahi). | "Upar karein" ya drag. |
| 34 | Bahut saare rate ek saath badalne ka tarika nahi (mehngai mein sab rate badalte hain). | "Rate badlein" mode: saari list ek screen par, sirf rate box. |

---

## Ho gaya

- ✅ #1, #3, #6, #7: 13 Dec 2026 (backend `bfb902b`, frontend `64e2353f`).
- ✅ #2, #4, #5, #12: 13 Dec 2026 (backend `bf63c45`, frontend `4a099801`). Migration 052 ran on prod 13 Dec 2026; #2 needs `DUKAAN_BILLING_START` when billing goes live.

## Suggested order of work

1. **#1, #3, #6, #7** – order kho na jaaye aur khaali/tooti dukaan live na ho (chhote change, bada asar).
2. **#2** – billing chalu karne se *pehle* zaroor.
3. **#4, #5, #12** – chhape hue QR ko surakshit rakhna.
4. **#16, #17, #18, #20, #26** – grahak aur dukaandaar ka roz ka anubhav.
5. **#28** – order se bill: InvoiceWala se jodne wala feature.
6. Baaki 🟢 UI wale.

## 16 Dec 2026 UI verification

- Paid Dukaan plans include product photos, logo and cover. The Plan tab lists these benefits. The dashboard uses canUploadPhotos for all three controls.
- Chrome with mocked API responses at 320, 390 and 1366 px passed. Trial showed no file pickers, paid showed one product picker and two branding pickers. No page overflow on these forms or empty search. Checked the WhatsApp destination and restored the product list with “Sab saaman dekhein” (#23).
- TypeScript and git diff --check passed. Targeted ESLint reported only two existing QR image warnings.
- Real payment, image upload, persistence, and live deployment were not tested in this pass.
