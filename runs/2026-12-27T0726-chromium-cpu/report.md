# QA walk · 2026-12-27 06:56 UTC

site https://tripmaker.co.il · engine chromium · owner trip 375993 (deleted after)

## ✓ every step was done

**43 different findings** (88 sightings): overlap 11, too-many-choices 1, cut-text 5, same-action-twice 2, empty-fold 5, two-accents 1, english 2, route-buried 3, below-dock 3, under-status-bar 10

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone and 1 more scenes

### R2 two-accents
- button#draft-finish-btn.btn.btn-amber "שמירת הטיול" | button.btn.btn-amber "✓ סיום סידור" — trip-owner-strip/b2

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
- span.mt-when "28 בדצמ׳ – 2 בינו׳ 2027 · 6 ימים" — lands and 4 more scenes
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

### R15 under-status-bar
- h1 "מתכננים עם צפי" top 52 < 59 — app-plan
- button.item-del "✕" top 25 < 59 — web-trip/scroll02
- a.sc-map "מפה" top 18 < 59 — web-trip/scroll03 and 1 more scenes
- button.item-del "✕" top -39 < 59 — web-trip/scroll03 and 1 more scenes
- button.tt-head "לפני הטיול" top 6 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 6 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 56 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 56 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 56 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 51 < 59 — web-tabs/all-days-end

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
- trace: /api/trips/code/844244 200 done 9087ms (headers 9087ms)
- trace: /api/trips/code/844244 200 done 9476ms (headers 9474ms)
- trace: /api/trips/code/844244/photos 200 done 10872ms (headers 10860ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 741ms (headers 741ms)
- trace: /api/trips/code/731502/photos 200 done 927ms (headers 926ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner-tabs `/trip/375993`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/375993 200 done 655ms (headers 654ms)
- trace: /api/trips/code/375993/photos 200 done 893ms (headers 892ms)
- trace: /api/trips/code/375993 200 done 7512ms (headers 7511ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/375993`
- trace: /api/trips/code/375993 200 done 1234ms (headers 1227ms)
- trace: /api/trips/code/375993/photos 200 done 1567ms (headers 1540ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/375993`
- trace: /api/trips/code/375993 200 done 619ms (headers 612ms)
- trace: /api/trips/code/375993/photos 200 done 883ms (headers 878ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/375993`
- trace: /api/trips/code/375993 200 done 918ms (headers 917ms)
- trace: /api/trips/code/375993/photos 200 done 4611ms (headers 4597ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/375993`
- trace: /api/trips/code/375993 200 done 651ms (headers 650ms)
- trace: /api/trips/code/375993/photos 200 done 964ms (headers 946ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/375993`
- trace: /api/trips/code/375993 200 done 883ms (headers 883ms)
- trace: /api/trips/code/375993/photos 200 done 1116ms (headers 1109ms)
- trace: /api/trips/code/375993/photos 200 done 17905ms (headers 17904ms)
- trace: /api/trips/code/375993 200 done 19631ms (headers 19628ms)
- trace: files POST 200 {"id":60,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/375993/photos 200 done 26128ms (headers 26128ms)
- trace: /api/trips/code/375993 200 done 27939ms (headers 27938ms)
- trace: /api/trips/code/375993 200 done 37659ms (headers 37659ms)
- trace: /api/trips/code/375993/photos 200 done 37912ms (headers 37898ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/375993`
- trace: /api/trips/code/375993 200 done 1024ms (headers 1017ms)
- trace: /api/trips/code/375993/photos 200 done 1326ms (headers 1326ms)
- trace: /api/trips/code/375993 200 done 7505ms (headers 7501ms)
- trace: /api/trips/code/375993/photos 200 done 7933ms (headers 7901ms)
- trace: /api/trips/code/375993 200 done 21407ms (headers 21406ms)
- trace: /api/trips/code/375993 200 done 24791ms (headers 24790ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/819165 200 done 4227ms (headers 4219ms)
- trace: /api/trips/code/819165/photos 200 done 5301ms (headers 5294ms)
- trace: /api/trips/code/819165 200 done 12232ms (headers 12232ms)
- trace: /api/trips/code/727378 200 done 29053ms (headers 29051ms)
- trace: /api/trips/code/727378/photos 200 done 31282ms (headers 30518ms)
- trace: /api/trips/code/727378 200 done 36143ms (headers 36141ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- trace: /api/trips/code/864582 200 done 4431ms (headers 4429ms)
- trace: /api/trips/code/864582/photos 200 done 5660ms (headers 5647ms)
- trace: /api/trips/code/864582 200 done 13121ms (headers 13108ms)
- trace: /api/trips/code/864582 200 done 35152ms (headers 35148ms)
- trace: /api/trips/code/864582 200 done 43200ms (headers 43198ms)
- trace: /api/trips/code/864582 200 done 48182ms (headers 48180ms)
- trace: /api/trips/code/864582 200 done 57392ms (headers 57392ms)
- trace: /api/trips/code/573745/photos 200 done 105005ms (headers 105004ms)
- trace: /api/trips/code/573745 200 done 105192ms (headers 105192ms)
- trace: /api/trips/code/573745 200 done 113149ms (headers 113144ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/375993`
- trace: /api/trips/code/375993 200 done 608ms (headers 606ms)
- trace: /api/trips/code/375993/photos 200 done 864ms (headers 847ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/375993`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/375993 200 done 1275ms (headers 1274ms)
- trace: /api/trips/code/375993/photos 200 done 2413ms (headers 2367ms)
- trace: files GET 200 
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/375993`
- trace: /api/trips/code/375993 200 done 593ms (headers 593ms)
- trace: /api/trips/code/375993/photos 200 done 862ms (headers 861ms)
- trace: /api/trips/code/375993 200 done 44719ms (headers 44718ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/375993`
- trace: /api/trips/code/375993 200 done 595ms (headers 593ms)
- trace: /api/trips/code/375993/photos 200 done 858ms (headers 845ms)
- trace: /api/trips/code/375993 200 done 17975ms (headers 17975ms)
- trace: /api/trips/code/375993 200 done 22824ms (headers 22824ms)
- trace: /api/trips/code/375993 200 done 32704ms (headers 32703ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/348908 200 done 5346ms (headers 5345ms)
- trace: /api/trips/code/348908/photos 200 done 5651ms (headers 5641ms)
- trace: /api/trips/code/348908 200 done 12537ms (headers 12536ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/375993`
- trace: /api/trips/code/375993/photos 200 done 848ms (headers 847ms)
- trace: /api/trips/code/375993 200 done 1326ms (headers 1326ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/375993`
- trace: /api/trips/code/375993 200 done 654ms (headers 646ms)
- trace: /api/trips/code/375993/photos 200 done 908ms (headers 908ms)
- shots: trip-owner-toggle--toggle-tap-max-4ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/375993`
- trace: /api/trips/code/375993 200 done 633ms (headers 632ms)
- trace: /api/trips/code/375993/photos 200 done 884ms (headers 875ms)
- trace: /api/trips/code/375993 200 done 64460ms (headers 64457ms)
- trace: /api/trips/code/375993/photos 200 done 64956ms (headers 64821ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/375993`
- trace: /api/trips/code/375993 200 done 862ms (headers 860ms)
- trace: /api/trips/code/375993/photos 200 done 971ms (headers 970ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 691ms (headers 691ms)
- trace: /api/trips/code/590346/photos 200 done 1794ms (headers 1792ms)
- trace: /api/trips/code/590346 200 done 4299ms (headers 4295ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/375993`
- trace: /api/trips/code/375993 200 done 706ms (headers 701ms)
- trace: /api/trips/code/375993/photos 200 done 941ms (headers 826ms)
- trace: /api/trips/code/375993 200 done 7286ms (headers 7283ms)
- trace: /api/trips/code/375993/photos 200 done 7287ms (headers 7284ms)
- trace: shot first-screen: page.screenshot: Timeout 30000ms exceeded.
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/497795 200 done 6478ms (headers 6477ms)
- trace: /api/trips/code/497795/photos 200 done 7911ms (headers 7872ms)
- trace: /api/trips/code/921306 200 done 23171ms (headers 23171ms)
- trace: /api/trips/code/921306/photos 200 done 24798ms (headers 24102ms)
- trace: /api/trips/code/696740 200 done 38867ms (headers 38866ms)
- trace: /api/trips/code/696740/photos 200 done 40265ms (headers 39687ms)
- trace: /api/trips/code/696740 200 done 46014ms (headers 45928ms)
- trace: /api/trips/code/350943/photos 200 done 55173ms (headers 55173ms)
- trace: /api/trips/code/350943 200 done 55548ms (headers 55548ms)
- trace: /api/trips/code/350943 200 done 61635ms (headers 61635ms)
- trace: /api/trips/code/554804 200 done 97589ms (headers 97588ms)
- trace: /api/trips/code/554804/photos 200 done 99310ms (headers 98748ms)
- trace: /api/trips/code/554804 200 done 104426ms (headers 104415ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/375993`
- trace: /api/trips/code/375993 200 done 1792ms (headers 1791ms)
- trace: /api/trips/code/375993/photos 200 done 2034ms (headers 2033ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/375993`
- trace: /api/trips/code/375993 200 done 1787ms (headers 1785ms)
- trace: /api/trips/code/375993/photos 200 done 3074ms (headers 3073ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/375993`
- trace: /api/trips/code/375993 200 done 1145ms (headers 1138ms)
- trace: /api/trips/code/375993/photos 200 done 2533ms (headers 2520ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/375993#recs`
- trace: /api/trips/code/375993/photos 200 done 1450ms (headers 1450ms)
- trace: /api/trips/code/375993 200 done 1810ms (headers 1801ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 687ms (headers 686ms)
- trace: /api/trips/code/590346/photos 200 done 1947ms (headers 1947ms)
- trace: /api/trips/code/590346 200 done 5566ms (headers 5566ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 605ms (headers 603ms)
- trace: /api/trips/code/590346/photos 200 done 1564ms (headers 1561ms)
- trace: /api/trips/code/590346 200 done 4974ms (headers 4974ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 591ms (headers 591ms)
- trace: /api/trips/code/590346/photos 200 done 1654ms (headers 833ms)
- trace: /api/trips/code/590346 200 done 4937ms (headers 4935ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/375993`
- trace: /api/trips/code/375993 200 done 676ms (headers 675ms)
- trace: /api/trips/code/375993/photos 200 done 968ms (headers 962ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/375993`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/375993 200 done 782ms (headers 781ms)
- trace: /api/trips/code/375993/photos 200 done 1072ms (headers 1064ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/375993`
- trace: /api/trips/code/375993 200 done 695ms (headers 694ms)
- trace: /api/trips/code/375993/photos 200 done 980ms (headers 967ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/375993`
- trace: /api/trips/code/375993 200 done 592ms (headers 591ms)
- trace: /api/trips/code/375993/photos 200 done 904ms (headers 891ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/375993`
- trace: /api/trips/code/375993 200 done 570ms (headers 570ms)
- trace: /api/trips/code/375993/photos 200 done 844ms (headers 843ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/375993`
- trace: /api/trips/code/375993 200 done 1182ms (headers 1180ms)
- trace: /api/trips/code/375993/photos 200 done 1499ms (headers 1490ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/375993`
- trace: /api/trips/code/375993 200 done 632ms (headers 631ms)
- trace: /api/trips/code/375993/photos 200 done 928ms (headers 902ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
