# QA walk · 2026-12-26 04:49 UTC

site https://tripmaker.co.il · engine chromium · owner trip 464192 (deleted after)

## ✗ 1 failed steps
- **trip-owner-motion**: motionWalk: locator.scrollIntoViewIfNeeded: Timeout 7993.149999999907ms exceeded.

**45 different findings** (98 sightings): overlap 10, empty-fold 6, too-many-choices 1, cut-text 5, same-action-twice 2, two-accents 1, english 2, route-buried 3, mixed-row 1, below-dock 3, under-status-bar 11

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone

### R2 two-accents
- button#draft-finish-btn.btn.btn-amber "שמירת הטיול" | button.btn.btn-amber "✓ סיום סידור" — trip-owner-motion/swiped and 1 more scenes

### R2 mixed-row
- button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed — trip-owner-ready/next-tapped and 1 more scenes

### R12 same-action-twice
- "פעולות לבדיקת מזג אוויר" ×2 — lands and 4 more scenes
- "כל הימים" ×2 — trip-owner-dayask/opened-from-list

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Gracery Shinjuku": "צ'ק-אין · Hotel Gracery Shinjuku" — trip-owner-ready/first-screen
- span.md-place "Vatican Museums": "Vatican Museums" — trip-owner-map/stop

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.4 screens down — map-wide/first-screen
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R15 below-dock
- 94px of page below the dock, the floor covers 0px of 119 — map-wide/first-screen
- 612px of page below the dock, the floor covers 0px of 637 — map-wide/map
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R12 cut-text
- span.mt-when "27 בדצמ׳ – 1 בינו׳ 2027 · 6 ימים" — lands and 4 more scenes
- span.mt-title "רומא בארבעה ימים" — lands and 2 more scenes
- b "רומא בארבעה ימים" — trip-owner-ready and 2 more scenes
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days

### R4 empty-fold
- only 0% of the first screen has content — trip-owner-transit/row-after
- only 30% of the first screen has content — lands/map-day and 2 more scenes
- only 25% of the first screen has content — lands/map and 1 more scenes
- only 35% of the first screen has content — web-map/map
- only 32% of the first screen has content — map-wide/first-screen
- only 15% of the first screen has content — map-odd/empty

### R2 overlap
- a.my-next "30 ימים ליציאה הטיול הבא · בתכנון רומא ב" ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים" — screens and 1 more scenes
- a.my-next "🧭 120 ימים ליציאה הטיול הבא · בתכנון טי" ⟷ button.mt-more.mn-more "פעולות לטיול שחיכה" — long-away/my
- a.my-next "🧭 1 יום ליציאה הטיול הבא · בתכנון בדיקת" ⟷ button.mt-more.mn-more "פעולות לבדיקת מזג אוויר" — lands and 4 more scenes
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.dv-stay-btn "יום אחד פחות בוייטנאם" — lands/scrolled-day4
- button#recs-btn.action-btn.tab-btn "תכנון" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.dv-stay-btn "יום אחד יותר בוייטנאם" — lands/scrolled-day4

### R15 under-status-bar
- button.item-del "✕" top 58 < 59 — web-trip/scroll02
- a.sc-map "מפה" top 18 < 59 — web-trip/scroll03 and 1 more scenes
- button.item-del "✕" top -39 < 59 — web-trip/scroll03 and 1 more scenes
- button.tt-head "לפני הטיול" top 6 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 6 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 56 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 56 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 56 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 51 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top 26 < 59 — ask-flag/bubble and 3 more scenes
- button.item-del "✕" top -32 < 59 — ask-flag/bubble and 3 more scenes

## screens `/my`
- shots: 

## home `/`
- shots: home--t300ms.jpg, home--t900ms.jpg, home--t2000ms.jpg, home--full.jpg

## asks-ai `/`
- console: Failed to load resource: the server responded with a status of 428 ()
- request: 428 /api/ai/plan-chat-read
- request: 428 /api/ai/resolve-trip-prompt
- shots: asks-ai--question.jpg

## asks-leave `/`
- shots: asks-leave--settings.jpg, asks-leave--confirm.jpg, asks-leave--after.jpg

## long-away `/`
- console: Failed to load resource: the server responded with a status of 401 ()
- request: 401 /api/auth/back
- trace: /api/trips/code/803205 200 done 10805ms (headers 10755ms)
- trace: /api/trips/code/803205 200 done 11127ms (headers 11120ms)
- trace: /api/trips/code/803205/photos 200 done 12646ms (headers 12641ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 657ms (headers 656ms)
- trace: /api/trips/code/731502/photos 200 done 1973ms (headers 1972ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/464192`
- trace: /api/trips/code/464192 200 done 751ms (headers 751ms)
- trace: /api/trips/code/464192/photos 200 done 1071ms (headers 1069ms)
- trace: /api/trips/code/464192 200 done 9039ms (headers 9038ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/464192`
- trace: /api/trips/code/464192/photos 200 done 1443ms (headers 1443ms)
- trace: /api/trips/code/464192 200 done 1907ms (headers 1907ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/464192`
- trace: /api/trips/code/464192/photos 200 done 1862ms (headers 1862ms)
- trace: /api/trips/code/464192 200 done 2073ms (headers 2073ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/464192`
- trace: /api/trips/code/464192 200 done 1191ms (headers 1191ms)
- trace: /api/trips/code/464192/photos 200 done 1438ms (headers 1433ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/464192`
- trace: /api/trips/code/464192 200 done 1259ms (headers 1259ms)
- trace: /api/trips/code/464192/photos 200 done 4656ms (headers 4653ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/464192`
- trace: /api/trips/code/464192 200 done 667ms (headers 665ms)
- trace: /api/trips/code/464192/photos 200 done 963ms (headers 957ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/464192`
- trace: /api/trips/code/464192 200 done 675ms (headers 674ms)
- trace: /api/trips/code/464192/photos 200 done 928ms (headers 921ms)
- trace: /api/trips/code/464192/photos 200 done 19325ms (headers 19321ms)
- trace: /api/trips/code/464192 200 done 21021ms (headers 21021ms)
- trace: files POST 200 {"id":51,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/464192/photos 200 done 29268ms (headers 29266ms)
- trace: /api/trips/code/464192 200 done 31062ms (headers 31060ms)
- trace: /api/trips/code/464192/photos 200 done 43736ms (headers 43736ms)
- trace: /api/trips/code/464192 200 done 44114ms (headers 44108ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/464192`
- trace: /api/trips/code/464192 200 done 823ms (headers 822ms)
- trace: /api/trips/code/464192/photos 200 done 1027ms (headers 1027ms)
- trace: /api/trips/code/464192 200 done 8512ms (headers 8507ms)
- trace: /api/trips/code/464192/photos 200 done 8903ms (headers 8903ms)
- trace: /api/trips/code/464192 200 done 25898ms (headers 25897ms)
- trace: /api/trips/code/464192 200 done 30738ms (headers 30736ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/751013 200 done 4069ms (headers 4069ms)
- trace: /api/trips/code/751013/photos 200 done 5462ms (headers 5454ms)
- trace: /api/trips/code/751013 200 done 12648ms (headers 12646ms)
- trace: /api/trips/code/379687 200 done 32920ms (headers 32919ms)
- trace: /api/trips/code/379687/photos 200 done 34973ms (headers 34861ms)
- trace: /api/trips/code/379687 200 done 41312ms (headers 41310ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/908255 200 done 4537ms (headers 4537ms)
- trace: /api/trips/code/908255/photos 200 done 6193ms (headers 6164ms)
- trace: /api/trips/code/908255 200 done 17116ms (headers 17104ms)
- trace: /api/trips/code/908255 200 done 43476ms (headers 43476ms)
- trace: /api/trips/code/908255 200 done 51452ms (headers 51451ms)
- trace: /api/trips/code/908255 200 done 56859ms (headers 56859ms)
- trace: /api/trips/code/908255 200 done 66688ms (headers 66687ms)
- trace: /api/trips/code/908861/photos 200 done 119715ms (headers 119715ms)
- trace: /api/trips/code/908861 200 done 119799ms (headers 119791ms)
- trace: /api/trips/code/908861 200 done 127342ms (headers 127341ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/464192`
- trace: /api/trips/code/464192/photos 200 done 937ms (headers 937ms)
- trace: /api/trips/code/464192 200 done 1243ms (headers 1243ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/464192`
- trace: /api/trips/code/464192/photos 200 done 1739ms (headers 1737ms)
- trace: /api/trips/code/464192 200 done 2830ms (headers 2829ms)
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg

## trip-owner-strip `/trip/464192`
- trace: /api/trips/code/464192 200 done 785ms (headers 784ms)
- trace: /api/trips/code/464192/photos 200 done 1041ms (headers 1041ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/464192`
- trace: /api/trips/code/464192 200 done 1387ms (headers 1386ms)
- trace: /api/trips/code/464192/photos 200 done 2786ms (headers 2779ms)
- trace: /api/trips/code/464192 200 done 20277ms (headers 20277ms)
- trace: /api/trips/code/464192 200 done 27203ms (headers 27203ms)
- trace: /api/trips/code/464192 200 done 37228ms (headers 37228ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/762097 200 done 6247ms (headers 6246ms)
- trace: /api/trips/code/762097/photos 200 done 7626ms (headers 7623ms)
- trace: /api/trips/code/762097 200 done 13400ms (headers 13396ms)
- trace: /api/trips/code/762097 200 done 14728ms (headers 14710ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/464192`
- trace: /api/trips/code/464192/photos 200 done 931ms (headers 931ms)
- trace: /api/trips/code/464192 200 done 1328ms (headers 1327ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/464192`
- trace: /api/trips/code/464192 200 done 1245ms (headers 1245ms)
- trace: /api/trips/code/464192/photos 200 done 2537ms (headers 2534ms)
- shots: trip-owner-toggle--toggle-tap-max-5ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/464192`
- trace: /api/trips/code/464192/photos 200 done 994ms (headers 994ms)
- trace: /api/trips/code/464192 200 done 2181ms (headers 2181ms)
- trace: /api/trips/code/464192 200 done 81439ms (headers 81437ms)
- trace: /api/trips/code/464192/photos 200 done 82008ms (headers 81992ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/464192`
- trace: /api/trips/code/464192 200 done 839ms (headers 836ms)
- trace: /api/trips/code/464192/photos 200 done 1234ms (headers 1233ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 741ms (headers 738ms)
- trace: /api/trips/code/590346/photos 200 done 2153ms (headers 2150ms)
- trace: /api/trips/code/590346 200 done 4900ms (headers 4893ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/464192`
- trace: /api/trips/code/464192 200 done 682ms (headers 681ms)
- trace: /api/trips/code/464192/photos 200 done 2203ms (headers 2198ms)
- trace: /api/trips/code/464192 200 done 8366ms (headers 7883ms)
- trace: /api/trips/code/464192/photos 200 done 8406ms (headers 8366ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/301279 200 done 7073ms (headers 7070ms)
- trace: /api/trips/code/301279/photos 200 done 8490ms (headers 8482ms)
- trace: /api/trips/code/744672 200 done 26795ms (headers 26794ms)
- trace: /api/trips/code/744672/photos 200 done 28060ms (headers 28059ms)
- trace: /api/trips/code/797889 200 done 45924ms (headers 45923ms)
- trace: /api/trips/code/797889/photos 200 done 47897ms (headers 47178ms)
- trace: /api/trips/code/797889 200 done 54827ms (headers 54826ms)
- trace: /api/trips/code/925534 200 done 65265ms (headers 65265ms)
- trace: /api/trips/code/925534/photos 200 done 67070ms (headers 66397ms)
- trace: /api/trips/code/925534 200 done 75118ms (headers 75116ms)
- trace: /api/trips/code/273392 200 done 113347ms (headers 113343ms)
- trace: /api/trips/code/273392/photos 200 done 115170ms (headers 114403ms)
- trace: /api/trips/code/273392 200 done 122596ms (headers 122594ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/464192`
- trace: /api/trips/code/464192 200 done 1317ms (headers 1314ms)
- trace: /api/trips/code/464192/photos 200 done 2919ms (headers 2910ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/464192`
- trace: /api/trips/code/464192/photos 200 done 875ms (headers 875ms)
- trace: /api/trips/code/464192 200 done 1264ms (headers 1264ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/464192`
- trace: /api/trips/code/464192 200 done 684ms (headers 684ms)
- trace: /api/trips/code/464192/photos 200 done 962ms (headers 962ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/464192#recs`
- trace: /api/trips/code/464192 200 done 1343ms (headers 1342ms)
- trace: /api/trips/code/464192/photos 200 done 2929ms (headers 2919ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1195ms (headers 1194ms)
- trace: /api/trips/code/590346/photos 200 done 1666ms (headers 1661ms)
- trace: /api/trips/code/590346 200 done 5733ms (headers 5724ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 1295ms (headers 1289ms)
- trace: /api/trips/code/590346/photos 200 done 1670ms (headers 1670ms)
- trace: /api/trips/code/590346 200 done 6899ms (headers 6875ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 1206ms (headers 1205ms)
- trace: /api/trips/code/590346/photos 200 done 1421ms (headers 1421ms)
- trace: /api/trips/code/590346 200 done 5310ms (headers 5302ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/464192`
- trace: /api/trips/code/464192 200 done 776ms (headers 775ms)
- trace: /api/trips/code/464192/photos 200 done 1065ms (headers 1063ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/464192`
- trace: /api/trips/code/464192 200 done 765ms (headers 764ms)
- trace: /api/trips/code/464192/photos 200 done 1057ms (headers 1053ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/464192`
- trace: /api/trips/code/464192 200 done 1097ms (headers 1095ms)
- trace: /api/trips/code/464192/photos 200 done 1186ms (headers 1180ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/464192`
- trace: /api/trips/code/464192 200 done 761ms (headers 758ms)
- trace: /api/trips/code/464192/photos 200 done 1021ms (headers 1010ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/464192?ask=flag`
- trace: /api/trips/code/464192 200 done 1451ms (headers 1451ms)
- trace: /api/trips/code/464192/photos 200 done 2894ms (headers 2888ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/464192?ask=ear`
- trace: /api/trips/code/464192 200 done 913ms (headers 900ms)
- trace: /api/trips/code/464192/photos 200 done 1146ms (headers 1140ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/464192?ask=tail`
- trace: /api/trips/code/464192/photos 200 done 1625ms (headers 1624ms)
- trace: /api/trips/code/464192 200 done 2107ms (headers 2107ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/464192?ask=old`
- trace: /api/trips/code/464192/photos 200 done 1057ms (headers 1057ms)
- trace: /api/trips/code/464192 200 done 1546ms (headers 1542ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/464192`
- trace: /api/trips/code/464192 200 done 776ms (headers 771ms)
- trace: /api/trips/code/464192/photos 200 done 2001ms (headers 1987ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/464192`
- trace: /api/trips/code/464192 200 done 1419ms (headers 1415ms)
- trace: /api/trips/code/464192/photos 200 done 3433ms (headers 3429ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/464192`
- trace: /api/trips/code/464192/photos 200 done 1582ms (headers 1581ms)
- trace: /api/trips/code/464192 200 done 1989ms (headers 1987ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
