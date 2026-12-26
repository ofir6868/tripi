# QA walk · 2026-12-25 06:38 UTC

site https://tripmaker.co.il · engine chromium · owner trip 272627 (deleted after)

## ✓ every step was done

**44 different findings** (93 sightings): overlap 10, too-many-choices 1, cut-text 4, same-action-twice 2, empty-fold 5, two-accents 1, english 2, route-buried 3, mixed-row 1, below-dock 3, under-status-bar 12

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
- trace: /api/trips/code/484214 200 done 9681ms (headers 9680ms)
- trace: /api/trips/code/484214/photos 200 done 10022ms (headers 9978ms)
- trace: /api/trips/code/484214 200 done 12918ms (headers 12911ms)
- trace: /api/trips/code/484214/photos 200 done 15138ms (headers 14270ms)
- trace: /api/trips/code/484214 200 done 21064ms (headers 21063ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 648ms (headers 648ms)
- trace: /api/trips/code/731502/photos 200 done 1927ms (headers 1925ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/272627`
- trace: /api/trips/code/272627 200 done 1556ms (headers 1556ms)
- trace: /api/trips/code/272627/photos 200 done 1825ms (headers 1815ms)
- trace: /api/trips/code/272627 200 done 10202ms (headers 10201ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/272627`
- trace: /api/trips/code/272627 200 done 1178ms (headers 1177ms)
- trace: /api/trips/code/272627/photos 200 done 1489ms (headers 1485ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/272627`
- trace: /api/trips/code/272627 200 done 1089ms (headers 1088ms)
- trace: /api/trips/code/272627/photos 200 done 1405ms (headers 1373ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/272627`
- trace: /api/trips/code/272627 200 done 582ms (headers 559ms)
- trace: /api/trips/code/272627/photos 200 done 874ms (headers 845ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/272627`
- trace: /api/trips/code/272627 200 done 1219ms (headers 1219ms)
- trace: /api/trips/code/272627/photos 200 done 5706ms (headers 5696ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/272627`
- trace: /api/trips/code/272627 200 done 629ms (headers 629ms)
- trace: /api/trips/code/272627/photos 200 done 919ms (headers 897ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/272627`
- trace: /api/trips/code/272627 200 done 528ms (headers 527ms)
- trace: /api/trips/code/272627/photos 200 done 1769ms (headers 1764ms)
- trace: /api/trips/code/272627/photos 200 done 17960ms (headers 17958ms)
- trace: /api/trips/code/272627 200 done 19685ms (headers 19683ms)
- trace: files POST 200 {"id":49,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/272627/photos 200 done 28003ms (headers 28002ms)
- trace: /api/trips/code/272627 200 done 30355ms (headers 30352ms)
- trace: /api/trips/code/272627 200 done 43101ms (headers 43096ms)
- trace: /api/trips/code/272627/photos 200 done 43286ms (headers 43283ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/272627`
- trace: /api/trips/code/272627 200 done 1245ms (headers 1245ms)
- trace: /api/trips/code/272627/photos 200 done 2558ms (headers 2551ms)
- trace: /api/trips/code/272627 200 done 8168ms (headers 8164ms)
- trace: /api/trips/code/272627/photos 200 done 8499ms (headers 8499ms)
- trace: /api/trips/code/272627 200 done 23141ms (headers 23140ms)
- trace: /api/trips/code/272627 200 done 26388ms (headers 26386ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/553916/photos 200 done 5307ms (headers 5307ms)
- trace: /api/trips/code/553916 200 done 5613ms (headers 5613ms)
- trace: /api/trips/code/553916 200 done 12678ms (headers 12678ms)
- trace: /api/trips/code/926137 200 done 32014ms (headers 32011ms)
- trace: /api/trips/code/926137/photos 200 done 32209ms (headers 32205ms)
- trace: /api/trips/code/926137 200 done 39483ms (headers 39482ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/937827 200 done 3843ms (headers 3843ms)
- trace: /api/trips/code/937827/photos 200 done 5132ms (headers 5119ms)
- trace: /api/trips/code/937827 200 done 12171ms (headers 12169ms)
- trace: /api/trips/code/937827 200 done 40889ms (headers 40889ms)
- trace: /api/trips/code/937827 200 done 49182ms (headers 49181ms)
- trace: /api/trips/code/937827 200 done 54219ms (headers 54219ms)
- trace: /api/trips/code/937827 200 done 64300ms (headers 64298ms)
- trace: /api/trips/code/293701 200 done 117244ms (headers 117244ms)
- trace: /api/trips/code/293701/photos 200 done 118728ms (headers 118718ms)
- trace: /api/trips/code/293701 200 done 124053ms (headers 124052ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/272627`
- trace: /api/trips/code/272627/photos 200 done 1677ms (headers 1676ms)
- trace: /api/trips/code/272627 200 done 2780ms (headers 2777ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/272627`
- trace: /api/trips/code/272627 200 done 561ms (headers 560ms)
- trace: /api/trips/code/272627/photos 200 done 850ms (headers 842ms)
- trace: files GET 200 
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/272627`
- trace: /api/trips/code/272627 200 done 650ms (headers 646ms)
- trace: /api/trips/code/272627/photos 200 done 939ms (headers 922ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/272627`
- trace: /api/trips/code/272627 200 done 547ms (headers 547ms)
- trace: /api/trips/code/272627/photos 200 done 1905ms (headers 1898ms)
- trace: /api/trips/code/272627 200 done 19814ms (headers 19803ms)
- trace: /api/trips/code/272627 200 done 26177ms (headers 26176ms)
- trace: /api/trips/code/272627 200 done 36782ms (headers 36782ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/247361 200 done 5317ms (headers 5317ms)
- trace: /api/trips/code/247361/photos 200 done 5657ms (headers 5657ms)
- trace: /api/trips/code/247361 200 done 14506ms (headers 14506ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/272627`
- trace: /api/trips/code/272627 200 done 626ms (headers 623ms)
- trace: /api/trips/code/272627/photos 200 done 1975ms (headers 1974ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/272627`
- trace: /api/trips/code/272627 200 done 608ms (headers 606ms)
- trace: /api/trips/code/272627/photos 200 done 836ms (headers 835ms)
- shots: trip-owner-toggle--toggle-tap-max-6ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/272627`
- trace: /api/trips/code/272627 200 done 1205ms (headers 1205ms)
- trace: /api/trips/code/272627/photos 200 done 2663ms (headers 2662ms)
- trace: /api/trips/code/272627 200 done 79775ms (headers 79774ms)
- trace: /api/trips/code/272627/photos 200 done 80147ms (headers 80131ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/272627`
- trace: /api/trips/code/272627/photos 200 done 866ms (headers 865ms)
- trace: /api/trips/code/272627 200 done 2027ms (headers 2027ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1268ms (headers 1268ms)
- trace: /api/trips/code/590346/photos 200 done 1644ms (headers 1643ms)
- trace: /api/trips/code/590346 200 done 6531ms (headers 6325ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/272627`
- trace: /api/trips/code/272627 200 done 694ms (headers 693ms)
- trace: /api/trips/code/272627/photos 200 done 2180ms (headers 2158ms)
- trace: /api/trips/code/272627 200 done 7886ms (headers 7867ms)
- trace: /api/trips/code/272627/photos 200 done 8631ms (headers 8631ms)
- trace: shot first-screen: page.screenshot: Timeout 30000ms exceeded.
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/873605 200 done 5591ms (headers 5590ms)
- trace: /api/trips/code/873605/photos 200 done 6741ms (headers 6714ms)
- trace: /api/trips/code/873605 200 done 14493ms (headers 14426ms)
- trace: /api/trips/code/266798 200 done 23766ms (headers 23764ms)
- trace: /api/trips/code/266798/photos 200 done 23862ms (headers 23861ms)
- trace: /api/trips/code/266798 200 done 32312ms (headers 32311ms)
- trace: /api/trips/code/171989 200 done 43998ms (headers 43998ms)
- trace: /api/trips/code/171989/photos 200 done 46092ms (headers 45288ms)
- trace: /api/trips/code/171989 200 done 52755ms (headers 52743ms)
- trace: /api/trips/code/437656 200 done 66985ms (headers 66982ms)
- trace: /api/trips/code/437656/photos 200 done 68784ms (headers 68059ms)
- trace: /api/trips/code/437656 200 done 76542ms (headers 76542ms)
- trace: /api/trips/code/515987 200 done 113840ms (headers 113840ms)
- trace: /api/trips/code/515987/photos 200 done 115497ms (headers 114860ms)
- trace: /api/trips/code/515987 200 done 122836ms (headers 122832ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/272627`
- trace: /api/trips/code/272627 200 done 560ms (headers 560ms)
- trace: /api/trips/code/272627/photos 200 done 1995ms (headers 1991ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/272627`
- trace: /api/trips/code/272627 200 done 784ms (headers 783ms)
- trace: /api/trips/code/272627/photos 200 done 2156ms (headers 2152ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/272627`
- trace: /api/trips/code/272627 200 done 647ms (headers 646ms)
- trace: /api/trips/code/272627/photos 200 done 2084ms (headers 2078ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/272627#recs`
- trace: /api/trips/code/272627/photos 200 done 1424ms (headers 1424ms)
- trace: /api/trips/code/272627 200 done 1850ms (headers 1847ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 654ms (headers 654ms)
- trace: /api/trips/code/590346/photos 200 done 1047ms (headers 1046ms)
- trace: /api/trips/code/590346 200 done 5072ms (headers 5070ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 546ms (headers 545ms)
- trace: /api/trips/code/590346/photos 200 done 1961ms (headers 1956ms)
- trace: /api/trips/code/590346 200 done 4654ms (headers 4653ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 1278ms (headers 1277ms)
- trace: /api/trips/code/590346/photos 200 done 2575ms (headers 2566ms)
- trace: /api/trips/code/590346 200 done 6292ms (headers 6291ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/272627`
- trace: /api/trips/code/272627 200 done 659ms (headers 657ms)
- trace: /api/trips/code/272627/photos 200 done 2043ms (headers 2034ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/272627`
- trace: /api/trips/code/272627 200 done 617ms (headers 617ms)
- trace: /api/trips/code/272627/photos 200 done 1865ms (headers 1858ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/272627`
- trace: /api/trips/code/272627 200 done 638ms (headers 638ms)
- trace: /api/trips/code/272627/photos 200 done 2343ms (headers 2342ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/272627`
- trace: /api/trips/code/272627 200 done 1309ms (headers 1308ms)
- trace: /api/trips/code/272627/photos 200 done 2904ms (headers 2898ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/272627?ask=flag`
- trace: /api/trips/code/272627 200 done 691ms (headers 690ms)
- trace: /api/trips/code/272627/photos 200 done 937ms (headers 925ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/272627?ask=ear`
- trace: /api/trips/code/272627 200 done 842ms (headers 840ms)
- trace: /api/trips/code/272627/photos 200 done 1063ms (headers 1058ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/272627?ask=tail`
- trace: /api/trips/code/272627/photos 200 done 1490ms (headers 1490ms)
- trace: /api/trips/code/272627 200 done 1900ms (headers 1897ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/272627?ask=old`
- trace: /api/trips/code/272627 200 done 537ms (headers 537ms)
- trace: /api/trips/code/272627/photos 200 done 795ms (headers 789ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/272627`
- trace: /api/trips/code/272627 200 done 546ms (headers 545ms)
- trace: /api/trips/code/272627/photos 200 done 2112ms (headers 2107ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/272627`
- trace: /api/trips/code/272627 200 done 779ms (headers 774ms)
- trace: /api/trips/code/272627/photos 200 done 1042ms (headers 1032ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/272627`
- trace: /api/trips/code/272627 200 done 772ms (headers 772ms)
- trace: /api/trips/code/272627/photos 200 done 2140ms (headers 2129ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
