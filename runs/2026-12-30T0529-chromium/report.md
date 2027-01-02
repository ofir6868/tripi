# QA walk · 2026-12-30 04:49 UTC

site https://tripmaker.co.il · engine chromium · owner trip 342750 (deleted after)

## ✗ 1 failed steps
- **trip-owner-motion**: motionWalk: locator.click: Timeout 30000ms exceeded.

**44 different findings** (90 sightings): overlap 11, too-many-choices 1, same-action-twice 2, empty-fold 5, two-accents 1, cut-text 3, english 2, route-buried 3, below-dock 3, under-status-bar 13

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone

### R2 two-accents
- button#draft-finish-btn.btn.btn-amber "שמירת הטיול" | button.btn.btn-amber "✓ סיום סידור" — trip-owner-strip/f3

### R12 same-action-twice
- "פעולות לבדיקת מזג אוויר" ×2 — lands and 4 more scenes
- "כל הימים" ×2 — trip-owner-dayask/opened-from-list

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Gracery Shinjuku": "צ'ק-אין · Hotel Gracery Shinjuku" — trip-owner-ready/first-screen
- span.md-place "Vatican Museums": "Vatican Museums" — trip-owner-map/stop

### R12 cut-text
- b "רומא בארבעה ימים" — trip-owner-ready and 2 more scenes
- span.ms-title "נחיתה ברומא ← ערב בטרסטוורה" — trip-owner-map/all-days
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.5 screens down — map-wide/first-screen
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
- button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.nc-save "שמירת Palazzo Navona Hotel כרעיון ללילה " — web-tabs/tab2-1.8s

### R15 under-status-bar
- h1 "מתכננים עם צפי" top 52 < 59 — app-plan
- button.item-del "✕" top -37 < 59 — web-trip/scroll01 and 1 more scenes
- button.item-del "✕" top 57 < 59 — web-trip/scroll02
- a.sc-map "מפה" top 18 < 59 — web-trip/scroll03 and 1 more scenes
- button.item-del "✕" top -39 < 59 — web-trip/scroll03 and 1 more scenes
- button.tt-head "לפני הטיול" top 6 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 6 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 56 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 56 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 56 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 51 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top 25 < 59 — ask-flag/bubble and 3 more scenes
- button.item-del "✕" top -33 < 59 — ask-flag/bubble and 3 more scenes

## screens `/my`
- shots: 

## home `/`
- shots: home--t300ms.jpg, home--t900ms.jpg, home--t2000ms.jpg, home--full.jpg

## asks-ai `/plan`
- console: Failed to load resource: the server responded with a status of 428 ()
- request: 428 /api/ai/plan-chat-read
- shots: asks-ai--question.jpg

## asks-leave `/`
- shots: asks-leave--settings.jpg, asks-leave--confirm.jpg, asks-leave--after.jpg

## long-away `/`
- console: Failed to load resource: the server responded with a status of 401 ()
- request: 401 /api/auth/back
- trace: /api/trips/code/912272 200 done 9740ms (headers 9691ms)
- trace: /api/trips/code/912272 200 done 10196ms (headers 10195ms)
- trace: /api/trips/code/912272/photos 200 done 11831ms (headers 11830ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## chat-open-twice `/`
- trace: /api/trips/code/382881 200 done 11224ms (headers 11224ms)
- trace: /api/trips/code/382881/photos 200 done 11528ms (headers 11494ms)
- trace: /api/trips/code/382881 200 done 22543ms (headers 22543ms)
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 1088ms (headers 1088ms)
- trace: /api/trips/code/731502/photos 200 done 2195ms (headers 2191ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-pressed-twice `/plan`
- console: Failed to load resource: net::ERR_FAILED
- trace: /api/trips/code/653079 200 done 29861ms (headers 29859ms)
- trace: /api/trips/code/653079/photos 200 done 30122ms (headers 30121ms)
- trace: /api/trips/code/653079 200 done 42878ms (headers 42876ms)
- shots: plan-pressed-twice--before.jpg, plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-no-ai `/plan`
- trace: /api/trips/code/260640 200 done 51243ms (headers 51243ms)
- trace: /api/trips/code/260640/photos 200 done 52298ms (headers 52287ms)
- shots: plan-no-ai--ask.jpg, plan-no-ai--offer.jpg, plan-no-ai--trip.jpg

## plan-no-ai-empty `/plan`
- trace: /api/trips/code/231848 200 done 52443ms (headers 52443ms)
- trace: /api/trips/code/231848/photos 200 done 53642ms (headers 53628ms)
- shots: plan-no-ai-empty--ask.jpg, plan-no-ai-empty--offer.jpg, plan-no-ai-empty--trip.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/342750`
- trace: /api/trips/code/342750 200 done 557ms (headers 557ms)
- trace: /api/trips/code/342750/photos 200 done 861ms (headers 853ms)
- trace: /api/trips/code/342750 200 done 8347ms (headers 8346ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/342750`
- trace: /api/trips/code/342750 200 done 559ms (headers 559ms)
- trace: /api/trips/code/342750/photos 200 done 874ms (headers 871ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 1356ms (headers 1354ms)
- trace: /api/trips/code/342750 200 done 1756ms (headers 1755ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/342750`
- trace: /api/trips/code/342750 200 done 603ms (headers 600ms)
- trace: /api/trips/code/342750/photos 200 done 874ms (headers 848ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/342750`
- trace: /api/trips/code/342750 200 done 603ms (headers 602ms)
- trace: /api/trips/code/342750/photos 200 done 5307ms (headers 5296ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/342750`
- trace: /api/trips/code/342750 200 done 583ms (headers 582ms)
- trace: /api/trips/code/342750/photos 200 done 846ms (headers 840ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 1286ms (headers 1284ms)
- trace: /api/trips/code/342750 200 done 1777ms (headers 1774ms)
- trace: /api/trips/code/342750/photos 200 done 18874ms (headers 18874ms)
- trace: /api/trips/code/342750 200 done 20679ms (headers 20679ms)
- trace: files POST 200 {"id":74,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/342750/photos 200 done 29519ms (headers 29519ms)
- trace: /api/trips/code/342750 200 done 31326ms (headers 31326ms)
- trace: /api/trips/code/342750 200 done 43874ms (headers 43873ms)
- trace: /api/trips/code/342750/photos 200 done 44547ms (headers 44547ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/342750`
- trace: /api/trips/code/342750 200 done 595ms (headers 595ms)
- trace: /api/trips/code/342750/photos 200 done 2078ms (headers 2071ms)
- trace: /api/trips/code/342750 200 done 8763ms (headers 8762ms)
- trace: /api/trips/code/342750/photos 200 done 10317ms (headers 10288ms)
- trace: /api/trips/code/342750 200 done 25107ms (headers 25106ms)
- trace: /api/trips/code/342750 200 done 28365ms (headers 28365ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/380958 200 done 4637ms (headers 4636ms)
- trace: /api/trips/code/380958/photos 200 done 5886ms (headers 5879ms)
- trace: /api/trips/code/380958 200 done 12191ms (headers 12189ms)
- trace: /api/trips/code/972275 200 done 32187ms (headers 32186ms)
- trace: /api/trips/code/972275/photos 200 done 32276ms (headers 32271ms)
- trace: /api/trips/code/972275 200 done 39434ms (headers 39433ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- trace: /api/trips/code/235331 200 done 4107ms (headers 4107ms)
- trace: /api/trips/code/235331/photos 200 done 5662ms (headers 5649ms)
- trace: /api/trips/code/235331 200 done 15331ms (headers 15330ms)
- trace: /api/trips/code/235331 200 done 40421ms (headers 40420ms)
- trace: /api/trips/code/235331 200 done 48829ms (headers 48828ms)
- trace: /api/trips/code/235331 200 done 54297ms (headers 54296ms)
- trace: /api/trips/code/235331 200 done 64067ms (headers 64066ms)
- trace: /api/trips/code/662742 200 done 117256ms (headers 117255ms)
- trace: /api/trips/code/662742/photos 200 done 119530ms (headers 118581ms)
- trace: /api/trips/code/662742 200 done 125821ms (headers 125820ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 852ms (headers 852ms)
- trace: /api/trips/code/342750 200 done 1155ms (headers 1152ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 1307ms (headers 1305ms)
- trace: /api/trips/code/342750 200 done 1693ms (headers 1689ms)
- trace: /api/trips/code/342750 200 done 88427ms (headers 88426ms)
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg

## trip-owner-strip `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 759ms (headers 757ms)
- trace: /api/trips/code/342750 200 done 1152ms (headers 1151ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 890ms (headers 890ms)
- trace: /api/trips/code/342750 200 done 1366ms (headers 1362ms)
- trace: /api/trips/code/342750 200 done 19219ms (headers 19218ms)
- trace: /api/trips/code/342750 200 done 25490ms (headers 25489ms)
- trace: /api/trips/code/342750 200 done 35978ms (headers 35976ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/657237 200 done 5230ms (headers 5230ms)
- trace: /api/trips/code/657237/photos 200 done 5621ms (headers 5605ms)
- trace: /api/trips/code/657237 200 done 14209ms (headers 14209ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/342750`
- trace: /api/trips/code/342750 200 done 569ms (headers 567ms)
- trace: /api/trips/code/342750/photos 200 done 1972ms (headers 1964ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/342750`
- trace: /api/trips/code/342750 200 done 1127ms (headers 1125ms)
- trace: /api/trips/code/342750/photos 200 done 2615ms (headers 2611ms)
- shots: trip-owner-toggle--toggle-tap-max-6ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 1326ms (headers 1324ms)
- trace: /api/trips/code/342750 200 done 1815ms (headers 1814ms)
- trace: /api/trips/code/342750 200 done 84821ms (headers 84820ms)
- trace: /api/trips/code/342750/photos 200 done 86550ms (headers 85977ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/342750`
- trace: /api/trips/code/342750 200 done 759ms (headers 758ms)
- trace: /api/trips/code/342750/photos 200 done 2159ms (headers 2155ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1011ms (headers 1010ms)
- trace: /api/trips/code/590346 200 done 1510ms (headers 1509ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/342750`
- trace: /api/trips/code/342750 200 done 576ms (headers 574ms)
- trace: /api/trips/code/342750/photos 200 done 2079ms (headers 2073ms)
- trace: /api/trips/code/342750/photos 200 done 11844ms (headers 11844ms)
- trace: /api/trips/code/342750 200 done 12215ms (headers 12212ms)
- trace: shot first-screen: page.screenshot: Timeout 30000ms exceeded.
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/177855 200 done 6532ms (headers 6528ms)
- trace: /api/trips/code/177855/photos 200 done 7724ms (headers 7719ms)
- trace: /api/trips/code/547965/photos 200 done 27362ms (headers 27362ms)
- trace: /api/trips/code/547965 200 done 27850ms (headers 27849ms)
- trace: /api/trips/code/831160 200 done 47499ms (headers 47498ms)
- trace: /api/trips/code/831160/photos 200 done 49485ms (headers 48708ms)
- trace: /api/trips/code/831160 200 done 56393ms (headers 56387ms)
- trace: /api/trips/code/200985 200 done 66626ms (headers 66626ms)
- trace: /api/trips/code/200985/photos 200 done 68476ms (headers 67641ms)
- trace: /api/trips/code/200985 200 done 73287ms (headers 73286ms)
- trace: /api/trips/code/650883 200 done 115995ms (headers 115995ms)
- trace: /api/trips/code/650883/photos 200 done 116169ms (headers 116166ms)
- trace: /api/trips/code/650883 200 done 123770ms (headers 123770ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 819ms (headers 816ms)
- trace: /api/trips/code/342750 200 done 1200ms (headers 1199ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 1345ms (headers 1344ms)
- trace: /api/trips/code/342750 200 done 1843ms (headers 1837ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 1341ms (headers 1339ms)
- trace: /api/trips/code/342750 200 done 1714ms (headers 1711ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/342750#recs`
- trace: /api/trips/code/342750 200 done 561ms (headers 560ms)
- trace: /api/trips/code/342750/photos 200 done 853ms (headers 848ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 556ms (headers 556ms)
- trace: /api/trips/code/590346/photos 200 done 1555ms (headers 1548ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 540ms (headers 538ms)
- trace: /api/trips/code/590346/photos 200 done 1597ms (headers 1591ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 554ms (headers 553ms)
- trace: /api/trips/code/590346/photos 200 done 783ms (headers 778ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/342750`
- trace: /api/trips/code/342750 200 done 570ms (headers 567ms)
- trace: /api/trips/code/342750/photos 200 done 870ms (headers 867ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/342750`
- trace: /api/trips/code/342750 200 done 626ms (headers 625ms)
- trace: /api/trips/code/342750/photos 200 done 895ms (headers 894ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/342750`
- trace: /api/trips/code/342750 200 done 740ms (headers 739ms)
- trace: /api/trips/code/342750/photos 200 done 822ms (headers 821ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/342750`
- trace: /api/trips/code/342750 200 done 562ms (headers 562ms)
- trace: /api/trips/code/342750/photos 200 done 844ms (headers 824ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/342750?ask=flag`
- trace: /api/trips/code/342750/photos 200 done 1427ms (headers 1426ms)
- trace: /api/trips/code/342750 200 done 1907ms (headers 1902ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/342750?ask=ear`
- trace: /api/trips/code/342750/photos 200 done 868ms (headers 867ms)
- trace: /api/trips/code/342750 200 done 1264ms (headers 1264ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/342750?ask=tail`
- trace: /api/trips/code/342750/photos 200 done 1413ms (headers 1413ms)
- trace: /api/trips/code/342750 200 done 1791ms (headers 1790ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/342750?ask=old`
- trace: /api/trips/code/342750 200 done 691ms (headers 683ms)
- trace: /api/trips/code/342750/photos 200 done 1825ms (headers 1814ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/342750`
- trace: /api/trips/code/342750 200 done 541ms (headers 539ms)
- trace: /api/trips/code/342750/photos 200 done 799ms (headers 792ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 1322ms (headers 1322ms)
- trace: /api/trips/code/342750 200 done 1800ms (headers 1798ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/342750`
- trace: /api/trips/code/342750/photos 200 done 1361ms (headers 1342ms)
- trace: /api/trips/code/342750 200 done 1831ms (headers 1828ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
