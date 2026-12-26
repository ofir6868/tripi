# QA walk · 2026-12-24 06:30 UTC

site https://tripmaker.co.il · engine chromium · owner trip 862500 (deleted after)

## ✓ every step was done

**45 different findings** (92 sightings): overlap 10, too-many-choices 1, cut-text 4, same-action-twice 2, empty-fold 5, two-accents 1, english 2, route-buried 3, mixed-row 1, below-dock 3, under-status-bar 13

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone and 1 more scenes

### R2 two-accents
- button#draft-finish-btn.btn.btn-amber "שמירת הטיול" | button.btn.btn-amber "✓ סיום סידור" — trip-owner-strip/f3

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
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days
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
- button.item-del "✕" top 58 < 59 — web-trip/scroll02
- a.sc-map "מפה" top 18 < 59 — web-trip/scroll03 and 1 more scenes
- button.item-del "✕" top -39 < 59 — web-trip/scroll03 and 1 more scenes
- button.tt-head "לפני הטיול" top 6 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 6 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 56 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 56 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 56 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 51 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top 26 < 59 — ask-flag/bubble and 2 more scenes
- button.item-del "✕" top -32 < 59 — ask-flag/bubble and 2 more scenes
- a.sc-map "מפה" top -7 < 59 — ask-tail/bubble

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
- trace: /api/trips/code/261427 200 done 10879ms (headers 10828ms)
- trace: /api/trips/code/261427/photos 200 done 11222ms (headers 11221ms)
- trace: /api/trips/code/261427 200 done 11849ms (headers 11848ms)
- trace: /api/trips/code/261427/photos 200 done 13132ms (headers 13127ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 704ms (headers 697ms)
- trace: /api/trips/code/731502/photos 200 done 974ms (headers 973ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/862500`
- trace: /api/trips/code/862500 200 done 1342ms (headers 1339ms)
- trace: /api/trips/code/862500/photos 200 done 2567ms (headers 2558ms)
- trace: /api/trips/code/862500 200 done 10804ms (headers 10803ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/862500`
- trace: /api/trips/code/862500 200 done 1260ms (headers 1258ms)
- trace: /api/trips/code/862500/photos 200 done 1526ms (headers 1524ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/862500`
- trace: /api/trips/code/862500 200 done 1941ms (headers 1941ms)
- trace: /api/trips/code/862500/photos 200 done 2249ms (headers 2244ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/862500`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/862500 200 done 728ms (headers 721ms)
- trace: /api/trips/code/862500/photos 200 done 978ms (headers 976ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/862500`
- trace: /api/trips/code/862500 200 done 1394ms (headers 1393ms)
- trace: /api/trips/code/862500/photos 200 done 5152ms (headers 5150ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/862500`
- trace: /api/trips/code/862500 200 done 704ms (headers 703ms)
- trace: /api/trips/code/862500/photos 200 done 940ms (headers 938ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/862500`
- trace: /api/trips/code/862500 200 done 924ms (headers 924ms)
- trace: /api/trips/code/862500/photos 200 done 1164ms (headers 1155ms)
- trace: /api/trips/code/862500/photos 200 done 18604ms (headers 18600ms)
- trace: /api/trips/code/862500 200 done 19880ms (headers 19878ms)
- trace: files POST 200 {"id":45,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/862500/photos 200 done 25801ms (headers 25799ms)
- trace: /api/trips/code/862500 200 done 27524ms (headers 27524ms)
- trace: /api/trips/code/862500 200 done 37759ms (headers 37755ms)
- trace: /api/trips/code/862500/photos 200 done 37930ms (headers 37923ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/862500`
- trace: /api/trips/code/862500 200 done 718ms (headers 718ms)
- trace: /api/trips/code/862500/photos 200 done 941ms (headers 937ms)
- trace: /api/trips/code/862500/photos 200 done 9115ms (headers 9114ms)
- trace: /api/trips/code/862500 200 done 9202ms (headers 9201ms)
- trace: /api/trips/code/862500 200 done 21020ms (headers 21020ms)
- trace: /api/trips/code/862500 200 done 24820ms (headers 24817ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/448978 200 done 4568ms (headers 4567ms)
- trace: /api/trips/code/448978/photos 200 done 5060ms (headers 5057ms)
- trace: /api/trips/code/448978 200 done 12165ms (headers 12163ms)
- trace: /api/trips/code/395417 200 done 29005ms (headers 29003ms)
- trace: /api/trips/code/395417/photos 200 done 30348ms (headers 30340ms)
- trace: /api/trips/code/395417 200 done 38453ms (headers 38451ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- trace: /api/trips/code/423148 200 done 4019ms (headers 4010ms)
- trace: /api/trips/code/423148/photos 200 done 5440ms (headers 5424ms)
- trace: /api/trips/code/423148 200 done 11907ms (headers 11906ms)
- trace: /api/trips/code/423148 200 done 36171ms (headers 36156ms)
- trace: /api/trips/code/423148 200 done 43769ms (headers 43769ms)
- trace: /api/trips/code/423148 200 done 48817ms (headers 48817ms)
- trace: /api/trips/code/423148 200 done 57761ms (headers 57760ms)
- trace: /api/trips/code/828621/photos 200 done 105468ms (headers 105467ms)
- trace: /api/trips/code/828621 200 done 105590ms (headers 105583ms)
- trace: /api/trips/code/828621 200 done 114579ms (headers 114577ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/862500`
- trace: /api/trips/code/862500 200 done 700ms (headers 700ms)
- trace: /api/trips/code/862500/photos 200 done 986ms (headers 981ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/862500`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/862500 200 done 670ms (headers 667ms)
- trace: /api/trips/code/862500/photos 200 done 1960ms (headers 1950ms)
- trace: files GET 200 
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/862500`
- trace: /api/trips/code/862500 200 done 812ms (headers 806ms)
- trace: /api/trips/code/862500/photos 200 done 1195ms (headers 1194ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/862500`
- trace: /api/trips/code/862500 200 done 948ms (headers 948ms)
- trace: /api/trips/code/862500/photos 200 done 1227ms (headers 1224ms)
- trace: /api/trips/code/862500 200 done 18737ms (headers 18736ms)
- trace: /api/trips/code/862500 200 done 22747ms (headers 22747ms)
- trace: /api/trips/code/862500 200 done 32599ms (headers 32596ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/959407 200 done 5706ms (headers 5706ms)
- trace: /api/trips/code/959407/photos 200 done 5989ms (headers 5989ms)
- trace: /api/trips/code/959407 200 done 14316ms (headers 14314ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/862500`
- trace: /api/trips/code/862500/photos 200 done 1086ms (headers 1085ms)
- trace: /api/trips/code/862500 200 done 1415ms (headers 1412ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/862500`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/862500 200 done 848ms (headers 845ms)
- trace: /api/trips/code/862500/photos 200 done 2297ms (headers 2285ms)
- shots: trip-owner-toggle--toggle-tap-max-5ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/862500`
- trace: /api/trips/code/862500/photos 200 done 1694ms (headers 1691ms)
- trace: /api/trips/code/862500 200 done 2089ms (headers 2086ms)
- trace: /api/trips/code/862500 200 done 77434ms (headers 77433ms)
- trace: /api/trips/code/862500/photos 200 done 77788ms (headers 77788ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/862500`
- trace: /api/trips/code/862500 200 done 959ms (headers 959ms)
- trace: /api/trips/code/862500/photos 200 done 1211ms (headers 1198ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 823ms (headers 822ms)
- trace: /api/trips/code/590346/photos 200 done 2014ms (headers 2006ms)
- trace: /api/trips/code/590346 200 done 8959ms (headers 8958ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/862500`
- trace: /api/trips/code/862500 200 done 658ms (headers 654ms)
- trace: /api/trips/code/862500/photos 200 done 887ms (headers 882ms)
- trace: /api/trips/code/862500 200 done 7779ms (headers 7777ms)
- trace: /api/trips/code/862500/photos 200 done 8058ms (headers 8058ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/322082 200 done 7193ms (headers 7190ms)
- trace: /api/trips/code/322082/photos 200 done 8459ms (headers 8451ms)
- trace: /api/trips/code/322082 200 done 15472ms (headers 15471ms)
- trace: /api/trips/code/946988/photos 200 done 22474ms (headers 22470ms)
- trace: /api/trips/code/946988 200 done 22861ms (headers 22861ms)
- trace: /api/trips/code/946988 200 done 30831ms (headers 30831ms)
- trace: /api/trips/code/376792/photos 200 done 39720ms (headers 39719ms)
- trace: /api/trips/code/376792 200 done 39912ms (headers 39906ms)
- trace: /api/trips/code/376792 200 done 47277ms (headers 47277ms)
- trace: /api/trips/code/663445 200 done 55196ms (headers 55196ms)
- trace: /api/trips/code/663445/photos 200 done 56840ms (headers 56194ms)
- trace: /api/trips/code/663445 200 done 63934ms (headers 63929ms)
- trace: /api/trips/code/799193 200 done 93334ms (headers 93327ms)
- trace: /api/trips/code/799193/photos 200 done 94816ms (headers 94805ms)
- trace: /api/trips/code/799193 200 done 103639ms (headers 103639ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/862500`
- trace: /api/trips/code/862500/photos 200 done 3065ms (headers 3065ms)
- trace: /api/trips/code/862500 200 done 3263ms (headers 3257ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/862500`
- trace: /api/trips/code/862500 200 done 1488ms (headers 1487ms)
- trace: /api/trips/code/862500/photos 200 done 2762ms (headers 2744ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/862500`
- trace: /api/trips/code/862500 200 done 661ms (headers 659ms)
- trace: /api/trips/code/862500/photos 200 done 1996ms (headers 1995ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/862500#recs`
- trace: /api/trips/code/862500 200 done 1638ms (headers 1634ms)
- trace: /api/trips/code/862500/photos 200 done 1913ms (headers 1910ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 899ms (headers 897ms)
- trace: /api/trips/code/590346/photos 200 done 1950ms (headers 1948ms)
- trace: /api/trips/code/590346 200 done 5335ms (headers 5334ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 753ms (headers 749ms)
- trace: /api/trips/code/590346/photos 200 done 969ms (headers 959ms)
- trace: /api/trips/code/590346 200 done 5069ms (headers 5065ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 847ms (headers 845ms)
- trace: /api/trips/code/590346 200 done 1447ms (headers 1446ms)
- trace: /api/trips/code/590346 200 done 5042ms (headers 5038ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/862500`
- trace: /api/trips/code/862500 200 done 1085ms (headers 1084ms)
- trace: /api/trips/code/862500/photos 200 done 2352ms (headers 2341ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/862500`
- trace: /api/trips/code/862500 200 done 886ms (headers 875ms)
- trace: /api/trips/code/862500/photos 200 done 1146ms (headers 1146ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/862500`
- trace: /api/trips/code/862500 200 done 660ms (headers 660ms)
- trace: /api/trips/code/862500/photos 200 done 931ms (headers 930ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/862500`
- trace: /api/trips/code/862500 200 done 630ms (headers 628ms)
- trace: /api/trips/code/862500/photos 200 done 1885ms (headers 1879ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/862500?ask=flag`
- trace: /api/trips/code/862500 200 done 831ms (headers 822ms)
- trace: /api/trips/code/862500/photos 200 done 2182ms (headers 2173ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/862500?ask=ear`
- trace: /api/trips/code/862500 200 done 838ms (headers 836ms)
- trace: /api/trips/code/862500/photos 200 done 2320ms (headers 2317ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/862500?ask=tail`
- trace: /api/trips/code/862500 200 done 806ms (headers 806ms)
- trace: /api/trips/code/862500/photos 200 done 2116ms (headers 2108ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/862500?ask=old`
- trace: /api/trips/code/862500 200 done 661ms (headers 659ms)
- trace: /api/trips/code/862500/photos 200 done 900ms (headers 886ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/862500`
- trace: /api/trips/code/862500 200 done 643ms (headers 641ms)
- trace: /api/trips/code/862500/photos 200 done 950ms (headers 947ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/862500`
- trace: /api/trips/code/862500/photos 200 done 1866ms (headers 1865ms)
- trace: /api/trips/code/862500 200 done 2161ms (headers 2161ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/862500`
- trace: /api/trips/code/862500/photos 200 done 1654ms (headers 1653ms)
- trace: /api/trips/code/862500 200 done 1964ms (headers 1962ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
