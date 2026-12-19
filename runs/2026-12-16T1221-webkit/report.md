# QA walk · 2026-12-16 11:51 UTC

site https://tripmaker.co.il · engine webkit · owner trip 665179 (deleted after)

**380 findings**: overlap 80, mixed-row 158, tiny-target 93, english 7, dashed 3, under-status-bar 38, below-dock 1

## home `/`
- shots: home--t300ms.jpg, home--t900ms.jpg, home--t2000ms.jpg, home--full.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- R2 overlap (plan-type-dest): button.mg-postcard "🇮🇹 רומאאיטליה" ⟷ button.pc-send "שליחה לצפי"
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/665179`
- R2 mixed-row (trip-owner): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner/scroll01): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner/scroll01): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner/scroll01): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner/scroll01): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner/scroll01): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner/scroll01): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- step not done: /api/trips/code/665179/photos 200 done 3445ms (headers 3444ms)
- step not done: /api/trips/code/665179 200 done 3445ms (headers 3445ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/665179`
- R2 mixed-row (trip-owner-tabs): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-tabs): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-tabs): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-tabs/tab2-1.8s): button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed
- R8 english (trip-owner-tabs/tab2-1.8s): div.nc-name "Donna Camilla Savelli - VRetreats": "Donna Camilla Savelli - VRetreats"
- R8 english (trip-owner-tabs/tab2-1.8s): div.nc-name "Palazzo Navona Hotel": "Palazzo Navona Hotel"
- R8 english (trip-owner-tabs/tab2-1.8s): div.nc-name "Hotel Nazionale": "Hotel Nazionale"
- R10 tiny-target (trip-owner-tabs/tab2-1.8s): button.nc-save "שמירת Donna Camilla Savelli - VRetreats " 26×25
- R10 tiny-target (trip-owner-tabs/tab2-1.8s): button.nc-save "שמירת Palazzo Navona Hotel כרעיון ללילה " 26×25
- step not done: /api/trips/code/665179 200 done 2109ms (headers 2108ms)
- step not done: /api/trips/code/665179/photos 200 done 2670ms (headers 2666ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/665179`
- R2 mixed-row (en-trip-owner): a.crumb "‹ Back to all trips" | button#tt-gear.tt-gear "Trip actions: sharing and settings" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (en-trip-owner): button.cl-check "Mark as done: eSIM for abroad" | a.clw-link "Get an eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (en-trip-owner): button.cl-check "Mark as done: eSIM for abroad" 26×26
- step not done: /api/trips/code/665179/photos 200 done 1290ms (headers 1290ms)
- step not done: /api/trips/code/665179 200 done 2243ms (headers 2243ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/665179`
- R2 mixed-row (en-trip-owner-tabs): a.crumb "‹ Back to all trips" | button#tt-gear.tt-gear "Trip actions: sharing and settings" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (en-trip-owner-tabs): button.cl-check "Mark as done: eSIM for abroad" | a.clw-link "Get an eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (en-trip-owner-tabs): button.cl-check "Mark as done: eSIM for abroad" 26×26
- R2 mixed-row (en-trip-owner-tabs/tab2-1.8s): button.hg-have "Already booked" | a.hg-search "Book on Booking.com" — heights 46/46, radius 999px, bare+boxed
- R10 tiny-target (en-trip-owner-tabs/tab2-1.8s): button.nc-save "Save Donna Camilla Savelli - VRetreats a" 26×25
- R10 tiny-target (en-trip-owner-tabs/tab2-1.8s): button.nc-save "Save Palazzo Navona Hotel as an idea for" 26×25
- step not done: /api/trips/code/665179/photos 200 done 1140ms (headers 1139ms)
- step not done: /api/trips/code/665179 200 done 1448ms (headers 1448ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/665179`
- step not done: /api/trips/code/665179 200 done 1743ms (headers 1741ms)
- step not done: /api/trips/code/665179/photos 200 done 4675ms (headers 4674ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/665179`
- R2 mixed-row (trip-owner-globe-zoom/zoomed-in): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-globe-zoom/zoomed-in): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-globe-zoom/zoomed-in): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/665179/photos 200 done 1844ms (headers 1838ms)
- step not done: /api/trips/code/665179 200 done 2255ms (headers 2255ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/665179`
- R2 mixed-row (trip-owner-transit): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-transit): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-transit): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-transit/other-phone): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-transit/other-phone): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R2 dashed (trip-owner-transit/sheet): div.tr-clock "המראה 06:10 נחיתה 09:20 מספר טיסה"
- R10 tiny-target (trip-owner-transit/other-phone): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-transit/other-phone): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- R2 dashed (trip-owner-transit/other-phone): div.tr-clock "המראה 06:10 נחיתה 09:20 אל על"
- R10 tiny-target (trip-owner-transit/other-phone): button.tr-tik-x "✕" 20×20
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- step not done: /api/trips/code/665179/photos 200 done 2055ms (headers 2054ms)
- step not done: /api/trips/code/665179 200 done 2300ms (headers 2300ms)
- step not done: /api/trips/code/665179/photos 200 done 24901ms (headers 24900ms)
- step not done: files POST 200 {"id":13,"name":"boarding-pass.png","type":"image/png","size":70}
- step not done: /api/trips/code/665179/photos 200 done 28835ms (headers 28835ms)
- step not done: /api/trips/code/665179/photos 200 done 34160ms (headers 34160ms)
- step not done: /api/trips/code/665179 200 done 34960ms (headers 34960ms)
- step not done: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/665179`
- R2 mixed-row (trip-owner-rain): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-rain): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-rain): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- step not done: /api/trips/code/665179/photos 200 done 847ms (headers 847ms)
- step not done: /api/trips/code/665179 200 done 1037ms (headers 1037ms)
- step not done: /api/trips/code/665179 200 done 16111ms (headers 16111ms)
- step not done: /api/trips/code/665179/photos 200 done 17156ms (headers 17155ms)
- step not done: rainDay: locator.waitFor: Timeout 12000ms exceeded.
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg

## trip-owner-add-stop `/trip/665179`
- R2 mixed-row (trip-owner-add-stop): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-add-stop): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-add-stop): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/665179 200 done 1309ms (headers 1304ms)
- step not done: /api/trips/code/665179/photos 200 done 2012ms (headers 2012ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/665179`
- R2 mixed-row (trip-owner-motion): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-motion): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-motion): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 overlap (trip-owner-motion/deleted-120ms): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ button.item-del "✕"
- R2 dashed (trip-owner-motion/leg): div.tr-clock "המראה 06:10 נחיתה 09:20 אל על"
- R10 tiny-target (trip-owner-motion/leg): button.tr-tik-x "✕" 20×20
- step not done: /api/trips/code/665179/photos 200 done 916ms (headers 915ms)
- step not done: /api/trips/code/665179 200 done 1302ms (headers 1302ms)
- step not done: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/665179`
- R2 mixed-row (trip-owner-strip): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-strip/b3): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-strip/b3): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-strip/b3): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-strip/b3): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-strip/b3): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-strip/b3): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- step not done: /api/trips/code/665179/photos 200 done 1623ms (headers 1621ms)
- step not done: /api/trips/code/665179 200 done 1814ms (headers 1814ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/665179`
- R2 mixed-row (trip-owner-days): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-days/day-moved): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/day-moved): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/day-moved): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/day-moved): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 4" — heights 64/64, radius 0px vs 12px, bare
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- step not done: /api/trips/code/665179/photos 200 done 2063ms (headers 2062ms)
- step not done: /api/trips/code/665179 200 done 2329ms (headers 2326ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open.jpg

## trip-owner-build `/`
- R10 tiny-target (trip-owner-build): button.dw-x.nt-x "✕" 26×26
- shots: 

## trip-owner-dayask `/trip/665179`
- R2 mixed-row (trip-owner-dayask): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-dayask/back-to-list): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-dayask/back-to-list): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-dayask/back-to-list): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-dayask/back-to-list): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-dayask/back-to-list): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-dayask/back-to-list): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 4" — heights 64/64, radius 0px vs 12px, bare
- step not done: /api/trips/code/665179/photos 200 done 1011ms (headers 1011ms)
- step not done: /api/trips/code/665179 200 done 2147ms (headers 2146ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-rename `/trip/665179`
- R2 mixed-row (trip-owner-rename): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-rename/note): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-rename/note): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-rename/same-meaning-nothing): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-rename/far-said): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-rename/far-said): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-rename/far-said): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-rename/far-said): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-rename/far-said): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 4" — heights 64/64, radius 0px vs 12px, bare
- R10 tiny-target (trip-owner-rename/same-meaning-nothing): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-rename/far-said): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- R2 overlap (trip-owner-rename/note): a.logo "TRIP MAKER" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 1 דחופים"
- R2 overlap (trip-owner-rename/note): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (trip-owner-rename/note): a.btn.btn-amber "טיול חדש" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (trip-owner-rename/note): a.btn.btn-ghost "הטיולים שלי" ⟷ button.tt-head "מזג אוויר תחזית לכל יום"
- R2 overlap (trip-owner-rename/same-meaning-nothing): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.dv-copy "להעתיק את הימים כטקסט"
- R2 overlap (trip-owner-rename/same-meaning-nothing): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.dv-copy "להעתיק את הימים כטקסט"
- R2 overlap (trip-owner-rename/same-meaning-nothing): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.dv-copy "להעתיק את הימים כטקסט"
- R2 overlap (trip-owner-rename/same-meaning-nothing): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.dv-copy "להעתיק את הימים כטקסט"
- R2 overlap (trip-owner-rename/same-meaning-nothing): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.dv-copy "להעתיק את הימים כטקסט"
- step not done: /api/trips/code/665179/photos 200 done 964ms (headers 964ms)
- step not done: /api/trips/code/665179 200 done 1066ms (headers 1064ms)
- step not done: renameWalk: locator.click: Timeout 30000ms exceeded.
- shots: trip-owner-rename--hint.jpg, trip-owner-rename--note.jpg, trip-owner-rename--saved-tick.jpg, trip-owner-rename--same-meaning-nothing.jpg, trip-owner-rename--far-said.jpg

## trip-owner-toggle `/trip/665179`
- R2 mixed-row (trip-owner-toggle/toggle-tap-max-8ms_lit-at-once): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-toggle/toggle-tap-max-8ms_lit-at-once): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-toggle/toggle-tap-max-8ms_lit-at-once): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/665179 200 done 1273ms (headers 1273ms)
- step not done: /api/trips/code/665179/photos 200 done 1512ms (headers 1511ms)
- shots: trip-owner-toggle--toggle-tap-max-8ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-share `/trip/665179`
- R2 mixed-row (trip-owner-share/1.8s): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-share/1.8s): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-share/1.8s): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/665179/photos 200 done 1157ms (headers 1155ms)
- step not done: /api/trips/code/665179 200 done 1425ms (headers 1424ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/665179`
- R2 mixed-row (trip-owner-fast-recs/5s): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-fast-recs/5s): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-fast-recs/5s): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/665179/photos 200 done 942ms (headers 942ms)
- step not done: /api/trips/code/665179 200 done 1435ms (headers 1435ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/665179`
- step not done: /api/trips/code/665179/photos 200 done 1464ms (headers 1461ms)
- step not done: /api/trips/code/665179 200 done 2287ms (headers 2287ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/665179#recs`
- R2 mixed-row (trip-owner-hash-recs): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-hash-recs): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-hash-recs): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/665179 200 done 1506ms (headers 1502ms)
- step not done: /api/trips/code/665179/photos 200 done 1539ms (headers 1539ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- R2 mixed-row (trip-visitor): a.crumb "🧭 מסלול שנבנה בטריפ מייקר · לתכנן טיול " | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- step not done: /api/trips/code/590346 200 done 967ms (headers 967ms)
- step not done: /api/trips/code/590346/photos 200 done 2015ms (headers 2015ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- R2 mixed-row (trip-visitor-film): a.crumb "🧭 מסלול שנבנה בטריפ מייקר · לתכנן טיול " | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- step not done: /api/trips/code/590346 200 done 1632ms (headers 1632ms)
- step not done: /api/trips/code/590346/photos 200 done 2178ms (headers 2178ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- R2 mixed-row (trip-visitor-film-warm): a.crumb "🧭 מסלול שנבנה בטריפ מייקר · לתכנן טיול " | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- step not done: /api/trips/code/590346/photos 200 done 1059ms (headers 1059ms)
- step not done: /api/trips/code/590346 200 done 1753ms (headers 1753ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- R2 overlap (my-trips): a.my-next "🍕 30 ימים ליציאה ✍️ הטיול הבא · בתכנון " ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים"
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- R10 tiny-target (app-home): button.dw-x.nt-x "✕" 26×26
- shots: app-home--t1500ms.jpg

## app-trip `/trip/665179`
- R2 mixed-row (app-trip): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- step not done: /api/trips/code/665179/photos 200 done 1070ms (headers 1070ms)
- step not done: /api/trips/code/665179 200 done 2440ms (headers 2440ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- R2 overlap (app-my): a.my-next "🍕 30 ימים ליציאה ✍️ הטיול הבא · בתכנון " ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים"
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- R2 overlap (app-plan): input#f-dest-search ⟷ input "הודעה לצפי"
- R2 overlap (app-plan): input#f-dest-search ⟷ button.pc-send "שליחה לצפי"
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- R10 tiny-target (web-home): button.dw-x.nt-x "✕" 26×26
- shots: web-home--t1500ms.jpg

## web-trip `/trip/665179`
- R2 overlap (web-trip): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-trip): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-trip): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר תחזית לכל יום"
- R2 overlap (web-trip): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (web-trip): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (web-trip): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 overlap (web-trip/scroll01): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.item-del "✕"
- R2 mixed-row (web-trip/scroll01): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-trip/scroll01): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-trip/scroll01): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (web-trip/scroll01): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R10 tiny-target (web-trip/scroll01): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (web-trip/scroll01): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- R15 under-status-bar (web-trip/scroll01): button#draft-share-btn.btn.draft-share "לשלוח את המסלול לחברים בוואטסאפ" top -17 < 59
- R15 under-status-bar (web-trip/scroll01): button.tt-head "לפני הטיול מה לסדר לפני היציאה" top 50 < 59
- R15 under-status-bar (web-trip/scroll01): button.tt-head "מזג אוויר תחזית לכל יום" top 50 < 59
- R15 under-status-bar (web-trip/scroll01): button.tt-head "מפה 8/10 על המפה" top 50 < 59
- step not done: /api/trips/code/665179 200 done 1066ms (headers 1065ms)
- step not done: /api/trips/code/665179/photos 200 done 2153ms (headers 2152ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- R2 overlap (web-my): a.my-next "🍕 30 ימים ליציאה ✍️ הטיול הבא · בתכנון " ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים"
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/665179`
- R2 overlap (web-tabs): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-tabs): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-tabs): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר תחזית לכל יום"
- R2 overlap (web-tabs): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (web-tabs): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (web-tabs): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 overlap (web-tabs/tab0-1.8s): a.btn.btn-ghost "הטיולים שלי" ⟷ button.cds-btn "ב׳ 4"
- R15 under-status-bar (web-tabs/tab4-1.8s): button#clw-foot.clw-foot.muted "הרשימה המלאה — מסמכים, הזמנות מראש, אריז" top -29 < 59
- R15 under-status-bar (web-tabs/tab4-1.8s): button.active "לפי יום" top 56 < 59
- R15 under-status-bar (web-tabs/tab4-1.8s): button "כל הימים" top 56 < 59
- R2 mixed-row (web-tabs/tab2-1.8s): button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed
- R8 english (web-tabs/tab2-1.8s): div.nc-name "Donna Camilla Savelli - VRetreats": "Donna Camilla Savelli - VRetreats"
- R8 english (web-tabs/tab2-1.8s): div.nc-name "Palazzo Navona Hotel": "Palazzo Navona Hotel"
- R8 english (web-tabs/tab2-1.8s): div.nc-name "Hotel Nazionale": "Hotel Nazionale"
- R10 tiny-target (web-tabs/tab2-1.8s): button.nc-save "שמירת Donna Camilla Savelli - VRetreats " 26×25
- R10 tiny-target (web-tabs/tab2-1.8s): button.nc-save "שמירת Palazzo Navona Hotel כרעיון ללילה " 26×25
- R2 overlap (web-tabs/all-days): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)"
- R2 mixed-row (web-tabs/all-days): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-tabs/all-days): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-tabs/all-days): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-tabs/all-days): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (web-tabs/all-days): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (web-tabs/all-days): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (web-tabs/all-days-end): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "לפתוח את יום 4" — heights 64/64, radius 0px vs 12px, bare
- R10 tiny-target (web-tabs/all-days): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- … 10 more in report.json
- step not done: /api/trips/code/665179/photos 200 done 874ms (headers 874ms)
- step not done: /api/trips/code/665179 200 done 1448ms (headers 1448ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/665179`
- R2 overlap (web-glow/glow-0): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-glow/glow-0): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-glow/glow-0): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר תחזית לכל יום"
- R2 overlap (web-glow/glow-0): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (web-glow/glow-0): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (web-glow/glow-0): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 overlap (web-glow/scrolled): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.item-del "✕"
- R2 mixed-row (web-glow/scrolled): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-glow/scrolled): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-glow/scrolled): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (web-glow/scrolled): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R10 tiny-target (web-glow/scrolled): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (web-glow/scrolled): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- R15 under-status-bar (web-glow/scrolled): button#draft-share-btn.btn.draft-share "לשלוח את המסלול לחברים בוואטסאפ" top -17 < 59
- R15 under-status-bar (web-glow/scrolled): button.tt-head "לפני הטיול מה לסדר לפני היציאה" top 50 < 59
- R15 under-status-bar (web-glow/scrolled): button.tt-head "מזג אוויר תחזית לכל יום" top 50 < 59
- R15 under-status-bar (web-glow/scrolled): button.tt-head "מפה 8/10 על המפה" top 50 < 59
- step not done: /api/trips/code/665179/photos 200 done 1610ms (headers 1610ms)
- step not done: /api/trips/code/665179 200 done 2175ms (headers 2172ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/665179?ask=flag`
- R2 overlap (ask-flag): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (ask-flag): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (ask-flag): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר תחזית לכל יום"
- R2 overlap (ask-flag): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (ask-flag): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (ask-flag): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (ask-flag/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (ask-flag/bubble): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (ask-flag/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (ask-flag/bubble): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- R15 under-status-bar (ask-flag/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" top 13 < 59
- R15 under-status-bar (ask-flag/bubble): a.clw-link "להצעת ביטוח" top 15 < 59
- step not done: /api/trips/code/665179/photos 200 done 2005ms (headers 2005ms)
- step not done: /api/trips/code/665179 200 done 2584ms (headers 2584ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/665179?ask=ear`
- R2 overlap (ask-ear): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (ask-ear): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (ask-ear): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר תחזית לכל יום"
- R2 overlap (ask-ear): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (ask-ear): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (ask-ear): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (ask-ear/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (ask-ear/bubble): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (ask-ear/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (ask-ear/bubble): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- R15 under-status-bar (ask-ear/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" top 13 < 59
- R15 under-status-bar (ask-ear/bubble): a.clw-link "להצעת ביטוח" top 15 < 59
- step not done: /api/trips/code/665179/photos 200 done 920ms (headers 918ms)
- step not done: /api/trips/code/665179 200 done 1102ms (headers 1101ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/665179?ask=tail`
- R2 overlap (ask-tail): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 1 דחופים"
- R2 overlap (ask-tail): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 1 דחופים"
- R2 overlap (ask-tail): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר קריר"
- R2 overlap (ask-tail): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (ask-tail): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (ask-tail): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (ask-tail/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (ask-tail/bubble): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (ask-tail/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (ask-tail/bubble): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- R15 under-status-bar (ask-tail/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" top 13 < 59
- R15 under-status-bar (ask-tail/bubble): a.clw-link "להצעת ביטוח" top 15 < 59
- step not done: /api/trips/code/665179 200 done 2046ms (headers 2046ms)
- step not done: /api/trips/code/665179/photos 200 done 2056ms (headers 2056ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/665179?ask=old`
- R2 overlap (ask-old): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 1 דחופים"
- R2 overlap (ask-old): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 1 דחופים"
- R2 overlap (ask-old): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר קריר"
- R2 overlap (ask-old): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (ask-old): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (ask-old): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (ask-old/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (ask-old/bubble): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (ask-old/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (ask-old/bubble): button.cl-check "סימון כבוצע: כרטיסים מראש לקולוסיאום ולו" 26×26
- R15 under-status-bar (ask-old/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" top 13 < 59
- R15 under-status-bar (ask-old/bubble): a.clw-link "להצעת ביטוח" top 15 < 59
- step not done: /api/trips/code/665179/photos 200 done 1084ms (headers 1084ms)
- step not done: /api/trips/code/665179 200 done 1460ms (headers 1460ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- R2 overlap (destinations/scroll03): a.logo "TRIP MAKER" ⟷ a.dest-card.glass "טיול לבוקרשט רומניה · 3–4 ימים"
- R2 overlap (destinations/scroll03): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ a.dest-card.glass "טיול לבוקרשט רומניה · 3–4 ימים"
- R2 overlap (destinations/scroll03): a.btn.btn-amber "טיול חדש" ⟷ a.dest-card.glass "טיול לבוקרשט רומניה · 3–4 ימים"
- R2 overlap (destinations/scroll04): a.logo "TRIP MAKER" ⟷ a.dest-card.glass "טיול לשווייץ 7–10 ימים"
- R2 overlap (destinations/scroll04): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ a.dest-card.glass "טיול לשווייץ 7–10 ימים"
- R2 overlap (destinations/scroll04): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ a.dest-card.glass "טיול ליער השחור גרמניה · 5–7 ימים"
- R2 overlap (destinations/scroll04): a.btn.btn-amber "טיול חדש" ⟷ a.dest-card.glass "טיול לשווייץ 7–10 ימים"
- R2 overlap (destinations/scroll04): a.btn.btn-amber "טיול חדש" ⟷ a.dest-card.glass "טיול ליער השחור גרמניה · 5–7 ימים"
- R2 overlap (destinations/scroll05): a.logo "TRIP MAKER" ⟷ a.dest-card.glass "טיול לסנטוריני יוון · 3–4 ימים"
- R2 overlap (destinations/scroll05): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ a.dest-card.glass "טיול לסנטוריני יוון · 3–4 ימים"
- R2 overlap (destinations/scroll05): a.btn.btn-amber "טיול חדש" ⟷ a.dest-card.glass "טיול לסנטוריני יוון · 3–4 ימים"
- R2 overlap (destinations/scroll06): a.logo "TRIP MAKER" ⟷ a.dest-card.glass "טיול למונטנגרו 5–7 ימים"
- R2 overlap (destinations/scroll06): a.logo "TRIP MAKER" ⟷ a.dest-card.glass "טיול לאלבניה 7–10 ימים"
- R2 overlap (destinations/scroll06): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ a.dest-card.glass "טיול למונטנגרו 5–7 ימים"
- R2 overlap (destinations/scroll06): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ a.dest-card.glass "טיול לאלבניה 7–10 ימים"
- R2 overlap (destinations/scroll06): a.btn.btn-amber "טיול חדש" ⟷ a.dest-card.glass "טיול למונטנגרו 5–7 ימים"
- R2 overlap (destinations/scroll06): a.btn.btn-amber "טיול חדש" ⟷ a.dest-card.glass "טיול לאלבניה 7–10 ימים"
- R2 overlap (destinations/scroll07): a.logo "TRIP MAKER" ⟷ a.dest-card.glass "טיול לבטומי גאורגיה · 3–5 ימים"
- R2 overlap (destinations/scroll07): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ a.dest-card.glass "טיול לבטומי גאורגיה · 3–5 ימים"
- R2 overlap (destinations/scroll07): a.btn.btn-amber "טיול חדש" ⟷ a.dest-card.glass "טיול לבטומי גאורגיה · 3–5 ימים"
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/665179`
- R2 mixed-row (swipe-drag): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (swipe-drag): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (swipe-drag): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/665179/photos 200 done 1491ms (headers 1491ms)
- step not done: /api/trips/code/665179 200 done 2433ms (headers 2433ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/665179`
- R2 mixed-row (swipe-drag-textbefore): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (swipe-drag-textbefore): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (swipe-drag-textbefore): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R15 below-dock (swipe-drag-textbefore): 10px of page below the dock, the floor covers 0px of 44
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- step not done: /api/trips/code/665179 200 done 1006ms (headers 999ms)
- step not done: /api/trips/code/665179/photos 200 done 2090ms (headers 2089ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/665179`
- R2 mixed-row (swipe-drag-old): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (swipe-drag-old): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (swipe-drag-old): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/665179/photos 200 done 1527ms (headers 1527ms)
- step not done: /api/trips/code/665179 200 done 2303ms (headers 2302ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
