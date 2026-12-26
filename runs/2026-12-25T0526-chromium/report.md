# QA walk · 2026-12-25 04:49 UTC

site https://tripmaker.co.il · engine chromium · owner trip 639109 (deleted after)

## ✗ 1 failed steps
- **trip-owner-motion**: motionWalk: locator.click: Timeout 30000ms exceeded.

**43 different findings** (89 sightings): overlap 10, too-many-choices 1, cut-text 4, same-action-twice 2, empty-fold 5, two-accents 1, english 2, route-buried 3, mixed-row 1, below-dock 3, under-status-bar 11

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
- span.mt-title "רומא בארבעה ימים" — lands and 2 more scenes
- b "רומא בארבעה ימים" — trip-owner-ready and 2 more scenes
- span.ms-title "נחיתה ברומא ← ערב בטרסטוורה" — trip-owner-map/all-days
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days

### R4 empty-fold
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
- h1 "מתכננים עם צפי" top 52 < 59 — app-plan
- button.item-del "✕" top 42 < 59 — web-trip/scroll02
- a.sc-map "מפה" top 18 < 59 — web-trip/scroll03 and 1 more scenes
- button.item-del "✕" top -39 < 59 — web-trip/scroll03 and 1 more scenes
- button.tt-head "לפני הטיול" top 6 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 6 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 56 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 56 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 56 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 51 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top 10 < 59 — ask-flag/bubble and 3 more scenes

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
- trace: /api/trips/code/845966 200 done 17502ms (headers 17502ms)
- trace: /api/trips/code/845966 200 done 18614ms (headers 18612ms)
- trace: /api/trips/code/845966/photos 200 done 20034ms (headers 20025ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 678ms (headers 677ms)
- trace: /api/trips/code/731502/photos 200 done 1971ms (headers 1971ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/639109`
- trace: /api/trips/code/639109 200 done 775ms (headers 775ms)
- trace: /api/trips/code/639109/photos 200 done 1086ms (headers 1080ms)
- trace: /api/trips/code/639109 200 done 11012ms (headers 10971ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/639109`
- trace: /api/trips/code/639109 200 done 685ms (headers 677ms)
- trace: /api/trips/code/639109/photos 200 done 951ms (headers 951ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/639109`
- trace: /api/trips/code/639109 200 done 1408ms (headers 1406ms)
- trace: /api/trips/code/639109/photos 200 done 1663ms (headers 1660ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/639109`
- trace: /api/trips/code/639109/photos 200 done 910ms (headers 909ms)
- trace: /api/trips/code/639109 200 done 1423ms (headers 1423ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/639109`
- trace: /api/trips/code/639109 200 done 673ms (headers 672ms)
- trace: /api/trips/code/639109/photos 200 done 4735ms (headers 4698ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/639109`
- trace: /api/trips/code/639109 200 done 670ms (headers 669ms)
- trace: /api/trips/code/639109/photos 200 done 925ms (headers 913ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/639109`
- trace: /api/trips/code/639109 200 done 1300ms (headers 1300ms)
- trace: /api/trips/code/639109/photos 200 done 1623ms (headers 1620ms)
- trace: /api/trips/code/639109/photos 200 done 20460ms (headers 20459ms)
- trace: /api/trips/code/639109 200 done 22236ms (headers 22236ms)
- trace: files POST 200 {"id":47,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/639109/photos 200 done 30630ms (headers 30628ms)
- trace: /api/trips/code/639109 200 done 32354ms (headers 32354ms)
- trace: /api/trips/code/639109 200 done 44667ms (headers 44667ms)
- trace: /api/trips/code/639109/photos 200 done 44847ms (headers 44846ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/639109`
- trace: /api/trips/code/639109 200 done 734ms (headers 734ms)
- trace: /api/trips/code/639109/photos 200 done 834ms (headers 834ms)
- trace: /api/trips/code/639109 200 done 8743ms (headers 8743ms)
- trace: /api/trips/code/639109/photos 200 done 9946ms (headers 9939ms)
- trace: /api/trips/code/639109 200 done 31815ms (headers 31815ms)
- trace: /api/trips/code/639109 200 done 35794ms (headers 35794ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/369363 200 done 6946ms (headers 6944ms)
- trace: /api/trips/code/369363/photos 200 done 8130ms (headers 8128ms)
- trace: /api/trips/code/369363 200 done 14656ms (headers 14655ms)
- trace: /api/trips/code/173013 200 done 34820ms (headers 34819ms)
- trace: /api/trips/code/173013/photos 200 done 36826ms (headers 36017ms)
- trace: /api/trips/code/173013 200 done 41718ms (headers 41717ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/540032 200 done 4577ms (headers 4570ms)
- trace: /api/trips/code/540032/photos 200 done 6102ms (headers 6091ms)
- trace: /api/trips/code/540032 200 done 12874ms (headers 12871ms)
- trace: /api/trips/code/540032 200 done 41030ms (headers 41028ms)
- trace: /api/trips/code/540032 200 done 49231ms (headers 49230ms)
- trace: /api/trips/code/540032 200 done 54650ms (headers 54650ms)
- trace: /api/trips/code/540032 200 done 64803ms (headers 64800ms)
- trace: /api/trips/code/218827 200 done 117098ms (headers 117098ms)
- trace: /api/trips/code/218827/photos 200 done 118394ms (headers 118383ms)
- trace: /api/trips/code/218827 200 done 125473ms (headers 125469ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/639109`
- trace: /api/trips/code/639109/photos 200 done 1074ms (headers 1073ms)
- trace: /api/trips/code/639109 200 done 1500ms (headers 1496ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/639109`
- trace: /api/trips/code/639109/photos 200 done 885ms (headers 883ms)
- trace: /api/trips/code/639109 200 done 1429ms (headers 1428ms)
- trace: /api/trips/code/639109 200 done 94369ms (headers 94369ms)
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg

## trip-owner-strip `/trip/639109`
- trace: /api/trips/code/639109 200 done 678ms (headers 678ms)
- trace: /api/trips/code/639109/photos 200 done 971ms (headers 964ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/639109`
- trace: /api/trips/code/639109 200 done 780ms (headers 779ms)
- trace: /api/trips/code/639109/photos 200 done 2289ms (headers 2284ms)
- trace: /api/trips/code/639109 200 done 19483ms (headers 19479ms)
- trace: /api/trips/code/639109 200 done 24677ms (headers 24676ms)
- trace: /api/trips/code/639109 200 done 35244ms (headers 35237ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/334254 200 done 6066ms (headers 6064ms)
- trace: /api/trips/code/334254/photos 200 done 7311ms (headers 7301ms)
- trace: /api/trips/code/334254 200 done 15177ms (headers 15177ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/639109`
- trace: /api/trips/code/639109 200 done 799ms (headers 797ms)
- trace: /api/trips/code/639109/photos 200 done 2163ms (headers 2157ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/639109`
- trace: /api/trips/code/639109/photos 200 done 1565ms (headers 1565ms)
- trace: /api/trips/code/639109 200 done 2026ms (headers 2024ms)
- shots: trip-owner-toggle--toggle-tap-max-6ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/639109`
- trace: /api/trips/code/639109/photos 200 done 840ms (headers 839ms)
- trace: /api/trips/code/639109 200 done 1330ms (headers 1328ms)
- trace: /api/trips/code/639109 200 done 86480ms (headers 86473ms)
- trace: /api/trips/code/639109/photos 200 done 88177ms (headers 87846ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/639109`
- trace: /api/trips/code/639109 200 done 2283ms (headers 2278ms)
- trace: /api/trips/code/639109/photos 200 done 2300ms (headers 2292ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 873ms (headers 871ms)
- trace: /api/trips/code/590346/photos 200 done 2150ms (headers 2143ms)
- trace: /api/trips/code/590346 200 done 7343ms (headers 7328ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/639109`
- trace: /api/trips/code/639109/photos 200 done 1433ms (headers 1430ms)
- trace: /api/trips/code/639109 200 done 1908ms (headers 1906ms)
- trace: /api/trips/code/639109 200 done 9986ms (headers 9982ms)
- trace: /api/trips/code/639109/photos 200 done 45218ms (headers 29283ms)
- trace: shot first-screen: page.screenshot: Timeout 30000ms exceeded.
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/446825 200 done 7159ms (headers 7153ms)
- trace: /api/trips/code/446825/photos 200 done 8561ms (headers 8539ms)
- trace: /api/trips/code/446825 200 done 14867ms (headers 14867ms)
- trace: /api/trips/code/775319/photos 200 done 26145ms (headers 26142ms)
- trace: /api/trips/code/775319 200 done 26663ms (headers 26663ms)
- trace: /api/trips/code/775319 200 done 36951ms (headers 36949ms)
- trace: /api/trips/code/560672 200 done 46246ms (headers 46244ms)
- trace: /api/trips/code/560672/photos 200 done 47993ms (headers 47340ms)
- trace: /api/trips/code/560672 200 done 55321ms (headers 55316ms)
- trace: /api/trips/code/732732 200 done 64146ms (headers 64146ms)
- trace: /api/trips/code/732732/photos 200 done 65958ms (headers 65170ms)
- trace: /api/trips/code/732732 200 done 71340ms (headers 71334ms)
- trace: /api/trips/code/504883 200 done 112916ms (headers 112916ms)
- trace: /api/trips/code/504883/photos 200 done 114607ms (headers 113885ms)
- trace: /api/trips/code/504883 200 done 122084ms (headers 122082ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/639109`
- trace: /api/trips/code/639109 200 done 726ms (headers 724ms)
- trace: /api/trips/code/639109/photos 200 done 2089ms (headers 2079ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/639109`
- trace: /api/trips/code/639109/photos 200 done 1444ms (headers 1443ms)
- trace: /api/trips/code/639109 200 done 1838ms (headers 1838ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/639109`
- trace: /api/trips/code/639109 200 done 783ms (headers 782ms)
- trace: /api/trips/code/639109/photos 200 done 1069ms (headers 1068ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/639109#recs`
- trace: /api/trips/code/639109 200 done 761ms (headers 761ms)
- trace: /api/trips/code/639109/photos 200 done 2475ms (headers 2467ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 744ms (headers 744ms)
- trace: /api/trips/code/590346/photos 200 done 2090ms (headers 2085ms)
- trace: /api/trips/code/590346 200 done 5002ms (headers 5002ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 829ms (headers 824ms)
- trace: /api/trips/code/590346/photos 200 done 926ms (headers 925ms)
- trace: /api/trips/code/590346 200 done 5146ms (headers 5135ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 847ms (headers 846ms)
- trace: /api/trips/code/590346 200 done 1256ms (headers 1255ms)
- trace: /api/trips/code/590346 200 done 5876ms (headers 5870ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/639109`
- trace: /api/trips/code/639109 200 done 914ms (headers 914ms)
- trace: /api/trips/code/639109/photos 200 done 1207ms (headers 1197ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/639109`
- trace: /api/trips/code/639109 200 done 892ms (headers 892ms)
- trace: /api/trips/code/639109/photos 200 done 1191ms (headers 1191ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/639109`
- trace: /api/trips/code/639109 200 done 730ms (headers 730ms)
- trace: /api/trips/code/639109/photos 200 done 964ms (headers 961ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/639109`
- trace: /api/trips/code/639109 200 done 1244ms (headers 1244ms)
- trace: /api/trips/code/639109/photos 200 done 1993ms (headers 1990ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/639109?ask=flag`
- trace: /api/trips/code/639109/photos 200 done 1773ms (headers 1773ms)
- trace: /api/trips/code/639109 200 done 2072ms (headers 2072ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/639109?ask=ear`
- trace: /api/trips/code/639109/photos 200 done 955ms (headers 953ms)
- trace: /api/trips/code/639109 200 done 1339ms (headers 1338ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/639109?ask=tail`
- trace: /api/trips/code/639109 200 done 1368ms (headers 1368ms)
- trace: /api/trips/code/639109/photos 200 done 2583ms (headers 2577ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/639109?ask=old`
- trace: /api/trips/code/639109 200 done 671ms (headers 670ms)
- trace: /api/trips/code/639109/photos 200 done 939ms (headers 932ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/639109`
- trace: /api/trips/code/639109 200 done 1305ms (headers 1302ms)
- trace: /api/trips/code/639109/photos 200 done 2774ms (headers 2764ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/639109`
- trace: /api/trips/code/639109/photos 200 done 1379ms (headers 1379ms)
- trace: /api/trips/code/639109 200 done 1767ms (headers 1767ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/639109`
- trace: /api/trips/code/639109/photos 200 done 1400ms (headers 1399ms)
- trace: /api/trips/code/639109 200 done 2167ms (headers 2167ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
