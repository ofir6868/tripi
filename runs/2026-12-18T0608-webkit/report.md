# QA walk · 2026-12-18 05:41 UTC

site https://tripmaker.co.il · engine webkit · owner trip 894482 (deleted after)

**399 findings**: overlap 94, mixed-row 158, tiny-target 89, dashed 10, english 7, under-status-bar 40, below-dock 1

## home `/`
- shots: home--t300ms.jpg, home--t900ms.jpg, home--t2000ms.jpg, home--full.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- R2 overlap (plan-type-dest): button.mg-postcard "🇮🇹 רומאאיטליה" ⟷ button.pc-send "שליחה לצפי"
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/894482`
- R2 mixed-row (trip-owner): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner/scroll01): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner/scroll01): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner/scroll01): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner/scroll01): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner/scroll01): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner/scroll01): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R2 dashed (trip-owner/scroll03): button.dr-more "✨ עוד רעיונות ליום 1"
- step not done: /api/trips/code/894482 200 done 2538ms (headers 2530ms)
- step not done: /api/trips/code/894482/photos 200 done 3318ms (headers 3318ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/894482`
- R2 mixed-row (trip-owner-tabs): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-tabs): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-tabs): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-tabs/tab2-1.8s): button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed
- R8 english (trip-owner-tabs/tab2-1.8s): div.nc-name "Donna Camilla Savelli - VRetreats": "Donna Camilla Savelli - VRetreats"
- R8 english (trip-owner-tabs/tab2-1.8s): div.nc-name "Palazzo Navona Hotel": "Palazzo Navona Hotel"
- R8 english (trip-owner-tabs/tab2-1.8s): div.nc-name "Hotel Nazionale": "Hotel Nazionale"
- R10 tiny-target (trip-owner-tabs/tab2-1.8s): button.nc-save "שמירת Donna Camilla Savelli - VRetreats " 26×25
- R10 tiny-target (trip-owner-tabs/tab2-1.8s): button.nc-save "שמירת Palazzo Navona Hotel כרעיון ללילה " 26×25
- step not done: /api/trips/code/894482/photos 200 done 2136ms (headers 2136ms)
- step not done: /api/trips/code/894482 200 done 2819ms (headers 2819ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/894482`
- R2 mixed-row (en-trip-owner): a.crumb "‹ Back to all trips" | button#tt-gear.tt-gear "Trip actions: sharing and settings" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (en-trip-owner): button.cl-check "Mark as done: eSIM for abroad" | a.clw-link "Get an eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (en-trip-owner): button.cl-check "Mark as done: eSIM for abroad" 26×26
- step not done: /api/trips/code/894482 200 done 2036ms (headers 2035ms)
- step not done: /api/trips/code/894482/photos 200 done 2040ms (headers 2040ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/894482`
- R2 mixed-row (en-trip-owner-tabs): a.crumb "‹ Back to all trips" | button#tt-gear.tt-gear "Trip actions: sharing and settings" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (en-trip-owner-tabs): button.cl-check "Mark as done: eSIM for abroad" | a.clw-link "Get an eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (en-trip-owner-tabs): button.cl-check "Mark as done: eSIM for abroad" 26×26
- R2 mixed-row (en-trip-owner-tabs/tab2-1.8s): button.hg-have "Already booked" | a.hg-search "Book on Booking.com" — heights 46/46, radius 999px, bare+boxed
- R10 tiny-target (en-trip-owner-tabs/tab2-1.8s): button.nc-save "Save Donna Camilla Savelli - VRetreats a" 26×25
- R10 tiny-target (en-trip-owner-tabs/tab2-1.8s): button.nc-save "Save Palazzo Navona Hotel as an idea for" 26×25
- step not done: /api/trips/code/894482 200 done 2353ms (headers 2352ms)
- step not done: /api/trips/code/894482/photos 200 done 3183ms (headers 3180ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/894482`
- step not done: /api/trips/code/894482 200 done 2249ms (headers 2249ms)
- step not done: /api/trips/code/894482/photos 200 done 5167ms (headers 5166ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/894482`
- R2 mixed-row (trip-owner-globe-zoom/zoomed-in): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-globe-zoom/zoomed-in): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-globe-zoom/zoomed-in): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/894482 200 done 2513ms (headers 2513ms)
- step not done: /api/trips/code/894482/photos 200 done 2592ms (headers 2592ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/894482`
- R2 mixed-row (trip-owner-transit): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-transit): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-transit): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-transit/other-phone): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-transit/other-phone): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R2 dashed (trip-owner-transit/sheet): div.tr-clock "המראה 06:10 נחיתה 09:20 מספר טיסה"
- R10 tiny-target (trip-owner-transit/other-phone): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-transit/other-phone): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R2 dashed (trip-owner-transit/other-phone): div.tr-clock "המראה 06:10 נחיתה 09:20 אל על"
- R10 tiny-target (trip-owner-transit/other-phone): button.tr-tik-x "✕" 20×20
- step not done: /api/trips/code/894482 200 done 2162ms (headers 2162ms)
- step not done: /api/trips/code/894482/photos 200 done 2832ms (headers 2188ms)
- step not done: /api/trips/code/894482/photos 200 done 19532ms (headers 19532ms)
- step not done: files POST 200 {"id":17,"name":"boarding-pass.png","type":"image/png","size":70}
- step not done: /api/trips/code/894482/photos 200 done 23451ms (headers 23451ms)
- step not done: /api/trips/code/894482 200 done 30086ms (headers 30086ms)
- step not done: /api/trips/code/894482/photos 200 done 30883ms (headers 30883ms)
- step not done: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/894482`
- R2 mixed-row (trip-owner-rain): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-rain): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-rain): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- step not done: /api/trips/code/894482/photos 200 done 1077ms (headers 1073ms)
- step not done: /api/trips/code/894482 200 done 1234ms (headers 1234ms)
- step not done: /api/trips/code/894482 200 done 16009ms (headers 16008ms)
- step not done: /api/trips/code/894482/photos 200 done 16938ms (headers 16938ms)
- step not done: rainDay: locator.waitFor: Timeout 12000ms exceeded.
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg

## trip-owner-add-stop `/trip/894482`
- R2 mixed-row (trip-owner-add-stop): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-add-stop): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-add-stop): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 dashed (trip-owner-add-stop/1.8s): button.dr-more "✨ עוד רעיונות ליום 1"
- step not done: /api/trips/code/894482 200 done 1195ms (headers 1192ms)
- step not done: /api/trips/code/894482/photos 200 done 2228ms (headers 2227ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/894482`
- R2 mixed-row (trip-owner-motion): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-motion): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-motion): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 dashed (trip-owner-motion/leg): div.tr-clock "המראה 06:10 נחיתה 09:20 אל על"
- R10 tiny-target (trip-owner-motion/leg): button.tr-tik-x "✕" 20×20
- step not done: /api/trips/code/894482 200 done 2060ms (headers 2060ms)
- step not done: /api/trips/code/894482/photos 200 done 2740ms (headers 2739ms)
- step not done: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/894482`
- R2 mixed-row (trip-owner-strip): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-strip/b3): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-strip/b3): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 overlap (trip-owner-strip/b3): a.logo "TRIP MAKER" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 2 דחופים"
- R2 overlap (trip-owner-strip/b3): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (trip-owner-strip/b3): a.btn.btn-amber "טיול חדש" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (trip-owner-strip/b3): a.btn.btn-ghost "הטיולים שלי" ⟷ button.tt-head "מזג אוויר תחזית לכל יום"
- R2 mixed-row (trip-owner-strip/b3): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-strip/b3): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-strip/b3): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-strip/b3): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R2 dashed (trip-owner-strip/f3): button.dr-more "✨ עוד רעיונות ליום 4"
- step not done: /api/trips/code/894482/photos 200 done 1162ms (headers 1162ms)
- step not done: /api/trips/code/894482 200 done 1829ms (headers 1811ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/894482`
- R2 mixed-row (trip-owner-days): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-days/day-open-in-place): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/day-open-in-place): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/day-open-in-place): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/day-open-in-place): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 4" — heights 64/64, radius 0px vs 12px, bare
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- step not done: /api/trips/code/894482 200 done 1352ms (headers 1351ms)
- step not done: /api/trips/code/894482/photos 200 done 1401ms (headers 1401ms)
- step not done: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- step not done: daysWalk: locator.waitFor: Timeout 5000ms exceeded.
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg

## trip-owner-build `/`
- R10 tiny-target (trip-owner-build): button.dw-x.nt-x "✕" 26×26
- shots: 

## trip-owner-dayask `/trip/894482`
- R2 mixed-row (trip-owner-dayask): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-dayask): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-dayask): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 4" — heights 64/64, radius 0px vs 12px, bare
- step not done: /api/trips/code/894482 200 done 1261ms (headers 1261ms)
- step not done: /api/trips/code/894482/photos 200 done 1824ms (headers 1824ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-rename `/trip/894482`
- R2 mixed-row (trip-owner-rename): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-rename/same-meaning-nothing): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-rename/same-meaning-nothing): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-rename/same-meaning-nothing): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-rename/far-said): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-rename/far-said): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-rename/far-said): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-rename/far-said): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-rename/far-said): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 4" — heights 64/64, radius 0px vs 12px, bare
- R10 tiny-target (trip-owner-rename/same-meaning-nothing): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-rename/far-said): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R2 overlap (trip-owner-rename/same-meaning-nothing): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.dv-copy "להעתיק את הימים כטקסט"
- R2 overlap (trip-owner-rename/same-meaning-nothing): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.dv-copy "להעתיק את הימים כטקסט"
- R2 overlap (trip-owner-rename/same-meaning-nothing): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.dv-copy "להעתיק את הימים כטקסט"
- R2 overlap (trip-owner-rename/same-meaning-nothing): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.dv-copy "להעתיק את הימים כטקסט"
- R2 overlap (trip-owner-rename/same-meaning-nothing): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.dv-copy "להעתיק את הימים כטקסט"
- step not done: /api/trips/code/894482 200 done 2135ms (headers 2093ms)
- step not done: /api/trips/code/894482/photos 200 done 2135ms (headers 2111ms)
- step not done: renameWalk: locator.click: Timeout 30000ms exceeded.
- shots: trip-owner-rename--hint.jpg, trip-owner-rename--note.jpg, trip-owner-rename--saved-tick.jpg, trip-owner-rename--same-meaning-nothing.jpg, trip-owner-rename--far-said.jpg

## trip-owner-toggle `/trip/894482`
- R2 mixed-row (trip-owner-toggle/toggle-tap-max-19ms_lit-at-once): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-toggle/toggle-tap-max-19ms_lit-at-once): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-toggle/toggle-tap-max-19ms_lit-at-once): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/894482/photos 200 done 1547ms (headers 1527ms)
- step not done: /api/trips/code/894482 200 done 1775ms (headers 1775ms)
- shots: trip-owner-toggle--toggle-tap-max-19ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-share `/trip/894482`
- R2 mixed-row (trip-owner-share/1.8s): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-share/1.8s): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-share/1.8s): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/894482/photos 200 done 1127ms (headers 1127ms)
- step not done: /api/trips/code/894482 200 done 1322ms (headers 1320ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/894482`
- R2 mixed-row (trip-owner-fast-recs/5s): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-fast-recs/5s): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-fast-recs/5s): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/894482/photos 200 done 1253ms (headers 1253ms)
- step not done: /api/trips/code/894482 200 done 1960ms (headers 1957ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/894482`
- step not done: /api/trips/code/894482/photos 200 done 2202ms (headers 2201ms)
- step not done: /api/trips/code/894482 200 done 2761ms (headers 2760ms)
- step not done: fastAddStop: locator.click: Timeout 6000ms exceeded.
- shots: 

## trip-owner-hash-recs `/trip/894482#recs`
- R2 mixed-row (trip-owner-hash-recs): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-hash-recs): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-hash-recs): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/894482 200 done 1198ms (headers 1198ms)
- step not done: /api/trips/code/894482/photos 200 done 1590ms (headers 1590ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- R2 mixed-row (trip-visitor): a.crumb "🧭 מסלול שנבנה בטריפ מייקר · לתכנן טיול " | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- step not done: /api/trips/code/590346 200 done 1688ms (headers 1688ms)
- step not done: /api/trips/code/590346/photos 200 done 2887ms (headers 2873ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- R2 mixed-row (trip-visitor-film): a.crumb "🧭 מסלול שנבנה בטריפ מייקר · לתכנן טיול " | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- step not done: /api/trips/code/590346/photos 200 done 1336ms (headers 1336ms)
- step not done: /api/trips/code/590346 200 done 1673ms (headers 1673ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- R2 mixed-row (trip-visitor-film-warm): a.crumb "🧭 מסלול שנבנה בטריפ מייקר · לתכנן טיול " | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- step not done: /api/trips/code/590346/photos 200 done 3337ms (headers 3336ms)
- step not done: /api/trips/code/590346 200 done 3337ms (headers 3337ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- R2 overlap (my-trips): a.my-next "🍕 30 ימים ליציאה ✍️ הטיול הבא · בתכנון " ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים"
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- R10 tiny-target (app-home): button.dw-x.nt-x "✕" 26×26
- shots: app-home--t1500ms.jpg

## app-trip `/trip/894482`
- R2 mixed-row (app-trip): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- step not done: /api/trips/code/894482/photos 200 done 2742ms (headers 2742ms)
- step not done: /api/trips/code/894482 200 done 3074ms (headers 3071ms)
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

## web-trip `/trip/894482`
- R2 overlap (web-trip): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-trip): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-trip): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר תחזית לכל יום"
- R2 overlap (web-trip): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (web-trip): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (web-trip): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (web-trip/scroll01): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-trip/scroll01): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-trip/scroll01): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (web-trip/scroll01): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R10 tiny-target (web-trip/scroll01): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (web-trip/scroll01): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R15 under-status-bar (web-trip/scroll01): button#draft-share-btn.btn.draft-share "לשלוח את המסלול לחברים בוואטסאפ" top -17 < 59
- R15 under-status-bar (web-trip/scroll01): button.tt-head "לפני הטיול מה לסדר לפני היציאה" top 50 < 59
- R15 under-status-bar (web-trip/scroll01): button.tt-head "מזג אוויר תחזית לכל יום" top 50 < 59
- R15 under-status-bar (web-trip/scroll01): button.tt-head "מפה 8/10 על המפה" top 50 < 59
- R2 dashed (web-trip/scroll03): button.dr-more "✨ עוד רעיונות ליום 1"
- R15 under-status-bar (web-trip/scroll02): button.item-del "✕" top 42 < 59
- step not done: /api/trips/code/894482 200 done 2429ms (headers 2428ms)
- step not done: /api/trips/code/894482/photos 200 done 2441ms (headers 2441ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- R2 overlap (web-my): a.my-next "🍕 30 ימים ליציאה ✍️ הטיול הבא · בתכנון " ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים"
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/894482`
- R2 overlap (web-tabs): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-tabs): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-tabs): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר תחזית לכל יום"
- R2 overlap (web-tabs): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (web-tabs): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (web-tabs): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 overlap (web-tabs/tab0-1.8s): a.btn.btn-ghost "הטיולים שלי" ⟷ button.cds-btn "ד׳ 4"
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
- R2 mixed-row (web-tabs/all-days): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-tabs/all-days): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (web-tabs/all-days): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (web-tabs/all-days): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (web-tabs/all-days-end): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 4" — heights 64/64, radius 0px vs 12px, bare
- R10 tiny-target (web-tabs/all-days): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- … 11 more in report.json
- step not done: /api/trips/code/894482 200 done 1817ms (headers 1817ms)
- step not done: /api/trips/code/894482/photos 200 done 2014ms (headers 2014ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/894482`
- R2 overlap (web-glow/glow-0): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-glow/glow-0): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול מה לסדר לפני היציאה"
- R2 overlap (web-glow/glow-0): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר תחזית לכל יום"
- R2 overlap (web-glow/glow-0): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (web-glow/glow-0): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (web-glow/glow-0): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (web-glow/scrolled): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-glow/scrolled): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (web-glow/scrolled): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (web-glow/scrolled): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R10 tiny-target (web-glow/scrolled): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (web-glow/scrolled): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R15 under-status-bar (web-glow/scrolled): button#draft-share-btn.btn.draft-share "לשלוח את המסלול לחברים בוואטסאפ" top -17 < 59
- R15 under-status-bar (web-glow/scrolled): button.tt-head "לפני הטיול מה לסדר לפני היציאה" top 50 < 59
- R15 under-status-bar (web-glow/scrolled): button.tt-head "מזג אוויר תחזית לכל יום" top 50 < 59
- R15 under-status-bar (web-glow/scrolled): button.tt-head "מפה 8/10 על המפה" top 50 < 59
- R2 dashed (web-glow/page-end): button.dr-more "✨ עוד רעיונות ליום 1"
- step not done: /api/trips/code/894482 200 done 1335ms (headers 1335ms)
- step not done: /api/trips/code/894482/photos 200 done 1704ms (headers 1703ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/894482?ask=flag`
- R2 overlap (ask-flag): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 2 דחופים"
- R2 overlap (ask-flag): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 2 דחופים"
- R2 overlap (ask-flag): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר קריר וגשום"
- R2 overlap (ask-flag): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (ask-flag): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (ask-flag): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (ask-flag/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (ask-flag/bubble): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (ask-flag/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (ask-flag/bubble): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R15 under-status-bar (ask-flag/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" top 13 < 59
- R15 under-status-bar (ask-flag/bubble): a.clw-link "להצעת ביטוח" top 15 < 59
- step not done: /api/trips/code/894482/photos 200 done 2193ms (headers 2190ms)
- step not done: /api/trips/code/894482 200 done 2245ms (headers 2245ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/894482?ask=ear`
- R2 overlap (ask-ear): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 2 דחופים"
- R2 overlap (ask-ear): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 2 דחופים"
- R2 overlap (ask-ear): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר קריר וגשום"
- R2 overlap (ask-ear): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (ask-ear): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (ask-ear): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (ask-ear/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (ask-ear/bubble): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (ask-ear/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (ask-ear/bubble): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R15 under-status-bar (ask-ear/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" top 13 < 59
- R15 under-status-bar (ask-ear/bubble): a.clw-link "להצעת ביטוח" top 15 < 59
- step not done: /api/trips/code/894482/photos 200 done 979ms (headers 979ms)
- step not done: /api/trips/code/894482 200 done 1548ms (headers 1548ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/894482?ask=tail`
- R2 overlap (ask-tail): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 2 דחופים"
- R2 overlap (ask-tail): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 2 דחופים"
- R2 overlap (ask-tail): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר קריר וגשום"
- R2 overlap (ask-tail): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (ask-tail): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (ask-tail): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (ask-tail/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (ask-tail/bubble): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (ask-tail/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (ask-tail/bubble): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R15 under-status-bar (ask-tail/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" top 13 < 59
- R15 under-status-bar (ask-tail/bubble): a.clw-link "להצעת ביטוח" top 15 < 59
- step not done: /api/trips/code/894482 200 done 1896ms (headers 1878ms)
- step not done: /api/trips/code/894482/photos 200 done 1896ms (headers 1879ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/894482?ask=old`
- R2 overlap (ask-old): button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 2 דחופים"
- R2 overlap (ask-old): button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.tt-head "לפני הטיול 0/3 בוצעו · 2 דחופים"
- R2 overlap (ask-old): button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.tt-head "מזג אוויר קריר וגשום"
- R2 overlap (ask-old): button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 overlap (ask-old): button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.tt-head "מפה 8/10 על המפה"
- R2 mixed-row (ask-old): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (ask-old/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (ask-old/bubble): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (ask-old/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (ask-old/bubble): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R15 under-status-bar (ask-old/bubble): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" top 13 < 59
- R15 under-status-bar (ask-old/bubble): a.clw-link "להצעת ביטוח" top 15 < 59
- step not done: /api/trips/code/894482/photos 200 done 1068ms (headers 1067ms)
- step not done: /api/trips/code/894482 200 done 1938ms (headers 1938ms)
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

## swipe-drag `/trip/894482`
- R2 mixed-row (swipe-drag): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (swipe-drag): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (swipe-drag): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/894482/photos 200 done 1173ms (headers 1173ms)
- step not done: /api/trips/code/894482 200 done 1321ms (headers 1321ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/894482`
- R2 mixed-row (swipe-drag-textbefore): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (swipe-drag-textbefore): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (swipe-drag-textbefore): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R15 below-dock (swipe-drag-textbefore): 10px of page below the dock, the floor covers 0px of 44
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- step not done: /api/trips/code/894482/photos 200 done 1135ms (headers 1135ms)
- step not done: /api/trips/code/894482 200 done 1298ms (headers 1297ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/894482`
- R2 mixed-row (swipe-drag-old): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (swipe-drag-old): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (swipe-drag-old): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/894482/photos 200 done 1209ms (headers 1208ms)
- step not done: /api/trips/code/894482 200 done 1925ms (headers 1920ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
