# QA walk · 2026-12-24 04:49 UTC

site https://tripmaker.co.il · engine chromium · owner trip 390224 (deleted after)

## ✗ 2 failed steps
- **weather-towns**: weatherTowns: fetch failed
- **trip-owner-motion**: motionWalk: locator.click: Timeout 30000ms exceeded.

**47 different findings** (91 sightings): overlap 10, too-many-choices 1, empty-fold 5, two-accents 1, cut-text 8, english 2, route-buried 3, mixed-row 1, same-action-twice 1, below-dock 3, under-status-bar 12

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone

### R2 two-accents
- button#draft-finish-btn.btn.btn-amber "שמירת הטיול" | button.btn.btn-amber "✓ סיום סידור" — trip-owner-motion/swiped and 1 more scenes

### R2 mixed-row
- button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed — trip-owner-ready/next-tapped and 1 more scenes

### R12 same-action-twice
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

### R4 empty-fold
- only 30% of the first screen has content — lands/map-day and 2 more scenes
- only 25% of the first screen has content — lands/map and 1 more scenes
- only 35% of the first screen has content — web-map/map
- only 32% of the first screen has content — map-wide/first-screen
- only 15% of the first screen has content — map-odd/empty

### R12 cut-text
- b "רומא בארבעה ימים" — trip-owner-ready and 2 more scenes
- b "בדיקה: שלוש מדינות" — trip-owner-ready
- span.ms-title "נחיתה ברומא ← ערב בטרסטוורה" — trip-owner-map/all-days
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days
- span.mt-title "בדיקה: מדינה אחת" — map-odd
- span.mt-title "בדיקה: שלוש מדינות" — map-odd
- b "בדיקה: תשעה ימים" — app-home and 1 more scenes
- b "בדיקה: מדינה אחת" — app-home and 1 more scenes

### R2 overlap
- a.my-next "30 ימים ליציאה הטיול הבא · בתכנון רומא ב" ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים" — screens and 6 more scenes
- a.my-next "🧭 120 ימים ליציאה הטיול הבא · בתכנון טי" ⟷ button.mt-more.mn-more "פעולות לטיול שחיכה" — long-away/my
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.dv-stay-btn "יום אחד פחות בוייטנאם" — lands/scrolled-day4
- button#recs-btn.action-btn.tab-btn "תכנון" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.dv-stay-btn "יום אחד יותר בוייטנאם" — lands/scrolled-day4
- a.day-route "המסלול של יום 1 בגוגל מפות (נפתח בחלון ח" ⟷ button.item-del "✕" — trip-owner-motion/leg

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
- a.sc-map "מפה" top 10 < 59 — ask-flag/bubble and 2 more scenes
- a.sc-map "מפה" top -23 < 59 — ask-tail/bubble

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
- trace: /api/trips/code/547651 200 done 13752ms (headers 13701ms)
- trace: /api/trips/code/547651/photos 200 done 14090ms (headers 14090ms)
- trace: /api/trips/code/547651 200 done 14667ms (headers 14667ms)
- trace: /api/trips/code/547651/photos 200 done 15600ms (headers 15598ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 606ms (headers 603ms)
- trace: /api/trips/code/731502/photos 200 done 893ms (headers 890ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/390224`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/390224 200 done 579ms (headers 579ms)
- trace: /api/trips/code/390224/photos 200 done 922ms (headers 915ms)
- trace: /api/trips/code/390224 200 done 8940ms (headers 8932ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/390224`
- trace: /api/trips/code/390224 200 done 608ms (headers 607ms)
- trace: /api/trips/code/390224/photos 200 done 883ms (headers 880ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/390224`
- trace: /api/trips/code/390224 200 done 1028ms (headers 1027ms)
- trace: /api/trips/code/390224/photos 200 done 1456ms (headers 1407ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/390224`
- trace: /api/trips/code/390224 200 done 587ms (headers 586ms)
- trace: /api/trips/code/390224/photos 200 done 1024ms (headers 980ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/390224`
- trace: /api/trips/code/390224 200 done 1197ms (headers 1195ms)
- trace: /api/trips/code/390224/photos 200 done 5024ms (headers 5000ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/390224`
- trace: /api/trips/code/390224 200 done 1375ms (headers 1374ms)
- trace: /api/trips/code/390224/photos 200 done 3187ms (headers 3171ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/390224`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/390224/photos 200 done 780ms (headers 778ms)
- trace: /api/trips/code/390224 200 done 1164ms (headers 1164ms)
- trace: /api/trips/code/390224/photos 200 done 32548ms (headers 32548ms)
- trace: /api/trips/code/390224 200 done 33804ms (headers 33801ms)
- trace: files POST 200 {"id":43,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/390224/photos 200 done 44848ms (headers 44847ms)
- trace: /api/trips/code/390224 200 done 46684ms (headers 46678ms)
- trace: /api/trips/code/390224 200 done 68217ms (headers 68216ms)
- trace: /api/trips/code/390224/photos 200 done 68698ms (headers 68695ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/390224`
- trace: /api/trips/code/390224 200 done 559ms (headers 558ms)
- trace: /api/trips/code/390224/photos 200 done 910ms (headers 881ms)
- trace: /api/trips/code/390224 200 done 11284ms (headers 11283ms)
- trace: /api/trips/code/390224/photos 200 done 11688ms (headers 11684ms)
- trace: /api/trips/code/390224 200 done 43501ms (headers 43501ms)
- trace: /api/trips/code/390224 200 done 48241ms (headers 48240ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- shots: 

## lands `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/549945 200 done 5518ms (headers 5474ms)
- trace: /api/trips/code/549945/photos 200 done 6103ms (headers 6101ms)
- trace: /api/trips/code/549945 200 done 18820ms (headers 18816ms)
- trace: /api/trips/code/549945 200 done 56344ms (headers 56343ms)
- trace: /api/trips/code/549945 200 done 65399ms (headers 65399ms)
- trace: /api/trips/code/549945 200 done 71560ms (headers 71559ms)
- trace: /api/trips/code/549945 200 done 83467ms (headers 83466ms)
- trace: /api/trips/code/593598/photos 200 done 153212ms (headers 153210ms)
- trace: /api/trips/code/593598 200 done 153321ms (headers 153313ms)
- trace: /api/trips/code/593598 200 done 161961ms (headers 161953ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/390224`
- trace: /api/trips/code/390224 200 done 565ms (headers 565ms)
- trace: /api/trips/code/390224/photos 200 done 865ms (headers 863ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/390224`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/390224 200 done 586ms (headers 586ms)
- trace: /api/trips/code/390224/photos 200 done 886ms (headers 886ms)
- trace: /api/trips/code/390224 200 done 169712ms (headers 169712ms)
- trace: /api/trips/code/390224 200 done 257894ms (headers 257892ms)
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg

## trip-owner-strip `/trip/390224`
- trace: /api/trips/code/390224 200 done 700ms (headers 700ms)
- trace: /api/trips/code/390224/photos 200 done 1063ms (headers 1052ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/390224`
- trace: /api/trips/code/390224 200 done 743ms (headers 732ms)
- trace: /api/trips/code/390224/photos 200 done 1003ms (headers 1003ms)
- trace: /api/trips/code/390224 200 done 23654ms (headers 23651ms)
- trace: /api/trips/code/390224 200 done 35152ms (headers 35147ms)
- trace: /api/trips/code/390224 200 done 48425ms (headers 48421ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/784605 200 done 5792ms (headers 5792ms)
- trace: /api/trips/code/784605/photos 200 done 6139ms (headers 6138ms)
- trace: /api/trips/code/784605 200 done 15610ms (headers 15609ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/390224`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/390224 200 done 1222ms (headers 1221ms)
- trace: /api/trips/code/390224/photos 200 done 1495ms (headers 1486ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/390224`
- trace: /api/trips/code/390224 200 done 1261ms (headers 1254ms)
- trace: /api/trips/code/390224/photos 200 done 2068ms (headers 2067ms)
- shots: trip-owner-toggle--toggle-tap-max-5ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/390224`
- trace: /api/trips/code/390224 200 done 1165ms (headers 1164ms)
- trace: /api/trips/code/390224/photos 200 done 1909ms (headers 1906ms)
- trace: /api/trips/code/390224 200 done 116751ms (headers 116749ms)
- trace: /api/trips/code/390224/photos 200 done 117463ms (headers 117427ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/390224`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/390224 200 done 759ms (headers 755ms)
- trace: /api/trips/code/390224/photos 200 done 1098ms (headers 1074ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1244ms (headers 1243ms)
- trace: /api/trips/code/590346/photos 200 done 3682ms (headers 3675ms)
- trace: /api/trips/code/590346 200 done 8188ms (headers 8175ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/390224`
- trace: /api/trips/code/390224 200 done 736ms (headers 734ms)
- trace: /api/trips/code/390224/photos 200 done 1030ms (headers 1027ms)
- trace: /api/trips/code/390224 200 done 19557ms (headers 19551ms)
- trace: shot first-screen: page.screenshot: Timeout 30000ms exceeded.
- trace: /api/trips/code/390224/photos 200 done 53981ms (headers 53962ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/726048/photos 200 done 7513ms (headers 7511ms)
- trace: /api/trips/code/726048 200 done 7532ms (headers 7528ms)
- trace: /api/trips/code/726048 200 done 16311ms (headers 16308ms)
- trace: /api/trips/code/820819 200 done 31591ms (headers 31589ms)
- trace: /api/trips/code/820819/photos 200 done 31799ms (headers 31799ms)
- trace: /api/trips/code/820819 200 done 41224ms (headers 41217ms)
- trace: /api/trips/code/711629 200 done 60871ms (headers 60869ms)
- trace: /api/trips/code/711629/photos 200 done 61259ms (headers 61259ms)
- trace: /api/trips/code/711629 200 done 74591ms (headers 74591ms)
- trace: /api/trips/code/703645 200 done 93549ms (headers 93549ms)
- trace: /api/trips/code/703645/photos 200 done 93772ms (headers 93765ms)
- trace: /api/trips/code/703645 200 done 113118ms (headers 113118ms)
- trace: /api/trips/code/192426 200 done 167569ms (headers 167566ms)
- trace: /api/trips/code/192426/photos 200 done 170123ms (headers 169133ms)
- trace: /api/trips/code/192426 200 done 175814ms (headers 175813ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/390224`
- trace: /api/trips/code/390224 200 done 1204ms (headers 1203ms)
- trace: /api/trips/code/390224/photos 200 done 3066ms (headers 3064ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/390224`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/390224 200 done 1179ms (headers 1179ms)
- trace: /api/trips/code/390224/photos 200 done 3521ms (headers 3517ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/390224`
- trace: /api/trips/code/390224 200 done 1166ms (headers 1163ms)
- trace: /api/trips/code/390224/photos 200 done 1891ms (headers 1890ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/390224#recs`
- trace: /api/trips/code/390224 200 done 1168ms (headers 1166ms)
- trace: /api/trips/code/390224/photos 200 done 3405ms (headers 3401ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1256ms (headers 1252ms)
- trace: /api/trips/code/590346/photos 200 done 3313ms (headers 3305ms)
- trace: /api/trips/code/590346 200 done 8904ms (headers 8620ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 1228ms (headers 1228ms)
- trace: /api/trips/code/590346/photos 200 done 1517ms (headers 1507ms)
- trace: /api/trips/code/590346 200 done 8318ms (headers 8317ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1626ms (headers 1626ms)
- trace: /api/trips/code/590346 200 done 1721ms (headers 1719ms)
- trace: /api/trips/code/590346 200 done 7156ms (headers 7142ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/390224`
- trace: /api/trips/code/390224 200 done 677ms (headers 656ms)
- trace: /api/trips/code/390224/photos 200 done 1012ms (headers 984ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/390224`
- trace: /api/trips/code/390224 200 done 677ms (headers 676ms)
- trace: /api/trips/code/390224/photos 200 done 2735ms (headers 2715ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/390224`
- trace: /api/trips/code/390224 200 done 637ms (headers 636ms)
- trace: /api/trips/code/390224/photos 200 done 2924ms (headers 2917ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/390224`
- trace: /api/trips/code/390224 200 done 1344ms (headers 1340ms)
- trace: /api/trips/code/390224/photos 200 done 3395ms (headers 3368ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/390224?ask=flag`
- trace: /api/trips/code/390224 200 done 1272ms (headers 1267ms)
- trace: /api/trips/code/390224/photos 200 done 3202ms (headers 3189ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/390224?ask=ear`
- trace: /api/trips/code/390224/photos 200 done 1560ms (headers 1560ms)
- trace: /api/trips/code/390224 200 done 1956ms (headers 1956ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/390224?ask=tail`
- trace: /api/trips/code/390224 200 done 1372ms (headers 1372ms)
- trace: /api/trips/code/390224/photos 200 done 2271ms (headers 2268ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/390224?ask=old`
- trace: /api/trips/code/390224 200 done 1268ms (headers 1261ms)
- trace: /api/trips/code/390224/photos 200 done 3817ms (headers 3814ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/390224`
- trace: /api/trips/code/390224/photos 200 done 1315ms (headers 1315ms)
- trace: /api/trips/code/390224 200 done 1702ms (headers 1702ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/390224`
- trace: /api/trips/code/390224 200 done 1146ms (headers 1144ms)
- trace: /api/trips/code/390224/photos 200 done 1955ms (headers 1955ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/390224`
- trace: /api/trips/code/390224 200 done 1255ms (headers 1243ms)
- trace: /api/trips/code/390224/photos 200 done 1949ms (headers 1949ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
