# QA walk · 2026-12-31 04:49 UTC

site https://tripmaker.co.il · engine chromium · owner trip 770373 (deleted after)

## ✗ 2 failed steps
- **real-places**: realPlaces: locator.waitFor: Timeout 15000ms exceeded.
- **trip-owner-motion**: motionWalk: locator.scrollIntoViewIfNeeded: Timeout 7995.641999999993ms exceeded.

**43 different findings** (90 sightings): overlap 11, too-many-choices 1, same-action-twice 2, empty-fold 5, two-accents 1, cut-text 3, english 2, route-buried 3, below-dock 3, under-status-bar 12

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone

### R2 two-accents
- button#draft-finish-btn.btn.btn-amber "שמירת הטיול" | button.btn.btn-amber "✓ סיום סידור" — trip-owner-motion/swiped and 1 more scenes

### R12 same-action-twice
- "פעולות לבדיקת מזג אוויר" ×2 — lands and 4 more scenes
- "כל הימים" ×2 — trip-owner-dayask/opened-from-list

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Gracery Shinjuku": "צ'ק-אין · Hotel Gracery Shinjuku" — trip-owner-ready/first-screen
- span.md-place "Vatican Museums": "Vatican Museums" — trip-owner-map/stop

### R12 cut-text
- b "רומא בארבעה ימים" — trip-owner-ready and 2 more scenes
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days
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
- button.item-del "✕" top -25 < 59 — web-trip/scroll01 and 1 more scenes
- a.sc-map "מפה" top 18 < 59 — web-trip/scroll03 and 1 more scenes
- button.item-del "✕" top -39 < 59 — web-trip/scroll03 and 1 more scenes
- button.tt-head "לפני הטיול" top 6 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 6 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 56 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 56 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 56 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 51 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top 41 < 59 — ask-flag/bubble and 3 more scenes
- button.item-del "✕" top -17 < 59 — ask-flag/bubble and 3 more scenes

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
- trace: /api/trips/code/225531 200 done 10244ms (headers 10243ms)
- trace: /api/trips/code/225531 200 done 10755ms (headers 10755ms)
- trace: /api/trips/code/225531/photos 200 done 13366ms (headers 12251ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## own-link `/`
- trace: /api/trips/code/679759 200 done 5079ms (headers 5078ms)
- trace: /api/trips/code/679759/photos 200 done 6074ms (headers 6066ms)
- trace: /api/trips/code/679759 200 done 13132ms (headers 13132ms)
- trace: /api/trips/code/679759 200 done 38764ms (headers 38763ms)
- trace: /api/trips/code/679759/photos 200 done 39145ms (headers 39142ms)
- shots: own-link--sheet.jpg, own-link--second-phone.jpg, own-link--first-phone.jpg

## real-places `/plan`
- shots: 

## chat-open-twice `/`
- trace: /api/trips/code/851986 200 done 10722ms (headers 10720ms)
- trace: /api/trips/code/851986/photos 200 done 10981ms (headers 10960ms)
- trace: /api/trips/code/851986 200 done 22051ms (headers 22051ms)
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 694ms (headers 694ms)
- trace: /api/trips/code/731502/photos 200 done 2012ms (headers 2008ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-pressed-twice `/plan`
- console: Failed to load resource: net::ERR_FAILED
- trace: /api/trips/code/550692 200 done 39425ms (headers 39409ms)
- trace: /api/trips/code/550692/photos 200 done 39717ms (headers 39705ms)
- trace: /api/trips/code/550692 200 done 51449ms (headers 51444ms)
- shots: plan-pressed-twice--before.jpg, plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-no-ai `/plan`
- trace: /api/trips/code/183765 200 done 48218ms (headers 48216ms)
- trace: /api/trips/code/183765/photos 200 done 49331ms (headers 49323ms)
- shots: plan-no-ai--ask.jpg, plan-no-ai--offer.jpg, plan-no-ai--trip.jpg

## plan-no-ai-empty `/plan`
- trace: /api/trips/code/711159 200 done 49574ms (headers 49572ms)
- trace: /api/trips/code/711159/photos 200 done 49771ms (headers 49771ms)
- shots: plan-no-ai-empty--ask.jpg, plan-no-ai-empty--offer.jpg, plan-no-ai-empty--trip.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/770373`
- trace: /api/trips/code/770373/photos 200 done 1493ms (headers 1493ms)
- trace: /api/trips/code/770373 200 done 1785ms (headers 1781ms)
- trace: /api/trips/code/770373 200 done 9398ms (headers 9396ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/770373`
- trace: /api/trips/code/770373/photos 200 done 821ms (headers 815ms)
- trace: /api/trips/code/770373 200 done 1340ms (headers 1339ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/770373`
- trace: /api/trips/code/770373 200 done 1643ms (headers 1640ms)
- trace: /api/trips/code/770373/photos 200 done 1908ms (headers 1902ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/770373`
- trace: /api/trips/code/770373 200 done 720ms (headers 720ms)
- trace: /api/trips/code/770373/photos 200 done 1048ms (headers 1002ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/770373`
- trace: /api/trips/code/770373 200 done 648ms (headers 644ms)
- trace: /api/trips/code/770373/photos 200 done 4324ms (headers 4316ms)
- trace: /api/trips/code/770373 200 done 6057ms (headers 6056ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/770373`
- trace: /api/trips/code/770373 200 done 531ms (headers 527ms)
- trace: /api/trips/code/770373/photos 200 done 781ms (headers 773ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/770373`
- trace: /api/trips/code/770373/photos 200 done 1633ms (headers 1632ms)
- trace: /api/trips/code/770373 200 done 2128ms (headers 2125ms)
- trace: /api/trips/code/770373/photos 200 done 20374ms (headers 20373ms)
- trace: /api/trips/code/770373 200 done 22159ms (headers 22159ms)
- trace: files POST 200 {"id":76,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/770373/photos 200 done 30628ms (headers 30628ms)
- trace: /api/trips/code/770373 200 done 32539ms (headers 32538ms)
- trace: /api/trips/code/770373 200 done 45198ms (headers 45192ms)
- trace: /api/trips/code/770373/photos 200 done 45951ms (headers 45950ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/770373`
- trace: /api/trips/code/770373 200 done 592ms (headers 590ms)
- trace: /api/trips/code/770373/photos 200 done 863ms (headers 858ms)
- trace: /api/trips/code/770373 200 done 7628ms (headers 7624ms)
- trace: /api/trips/code/770373/photos 200 done 8035ms (headers 8035ms)
- trace: /api/trips/code/770373 200 done 24028ms (headers 24027ms)
- trace: /api/trips/code/770373 200 done 27556ms (headers 27556ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/385521 200 done 3823ms (headers 3823ms)
- trace: /api/trips/code/385521/photos 200 done 5112ms (headers 5103ms)
- trace: /api/trips/code/385521 200 done 12173ms (headers 12172ms)
- trace: /api/trips/code/234365/photos 200 done 30641ms (headers 30641ms)
- trace: /api/trips/code/234365 200 done 30850ms (headers 30846ms)
- trace: /api/trips/code/234365 200 done 38083ms (headers 38082ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- trace: /api/trips/code/245996 200 done 3647ms (headers 3645ms)
- trace: /api/trips/code/245996/photos 200 done 4857ms (headers 4851ms)
- trace: /api/trips/code/245996 200 done 16523ms (headers 16520ms)
- trace: /api/trips/code/245996 200 done 40117ms (headers 40117ms)
- trace: /api/trips/code/245996 200 done 48421ms (headers 48420ms)
- trace: /api/trips/code/245996 200 done 53842ms (headers 53842ms)
- trace: /api/trips/code/245996 200 done 63463ms (headers 63460ms)
- trace: /api/trips/code/761297 200 done 115110ms (headers 115110ms)
- trace: /api/trips/code/761297/photos 200 done 117530ms (headers 116707ms)
- trace: /api/trips/code/761297 200 done 122686ms (headers 122686ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/770373`
- trace: /api/trips/code/770373 200 done 743ms (headers 743ms)
- trace: /api/trips/code/770373/photos 200 done 950ms (headers 950ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/770373`
- trace: /api/trips/code/770373 200 done 611ms (headers 611ms)
- trace: /api/trips/code/770373/photos 200 done 1995ms (headers 1982ms)
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg

## trip-owner-strip `/trip/770373`
- trace: /api/trips/code/770373 200 done 584ms (headers 582ms)
- trace: /api/trips/code/770373/photos 200 done 814ms (headers 808ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/770373`
- trace: /api/trips/code/770373 200 done 594ms (headers 585ms)
- trace: /api/trips/code/770373/photos 200 done 1984ms (headers 1975ms)
- trace: /api/trips/code/770373 200 done 20143ms (headers 20143ms)
- trace: /api/trips/code/770373 200 done 26758ms (headers 26757ms)
- trace: /api/trips/code/770373 200 done 37747ms (headers 37747ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/534454 200 done 5323ms (headers 5322ms)
- trace: /api/trips/code/534454/photos 200 done 5510ms (headers 5509ms)
- trace: /api/trips/code/534454 200 done 12794ms (headers 12793ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/770373`
- trace: /api/trips/code/770373 200 done 580ms (headers 580ms)
- trace: /api/trips/code/770373/photos 200 done 851ms (headers 842ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/770373`
- trace: /api/trips/code/770373 200 done 566ms (headers 566ms)
- trace: /api/trips/code/770373/photos 200 done 817ms (headers 817ms)
- shots: trip-owner-toggle--toggle-tap-max-5ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/770373`
- trace: /api/trips/code/770373 200 done 591ms (headers 590ms)
- trace: /api/trips/code/770373/photos 200 done 817ms (headers 817ms)
- trace: /api/trips/code/770373 200 done 77258ms (headers 77258ms)
- trace: /api/trips/code/770373/photos 200 done 78026ms (headers 78026ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/770373`
- trace: /api/trips/code/770373 200 done 709ms (headers 709ms)
- trace: /api/trips/code/770373/photos 200 done 827ms (headers 824ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 682ms (headers 677ms)
- trace: /api/trips/code/590346/photos 200 done 2072ms (headers 2070ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/770373`
- trace: /api/trips/code/770373 200 done 620ms (headers 618ms)
- trace: /api/trips/code/770373/photos 200 done 877ms (headers 869ms)
- trace: /api/trips/code/770373/photos 200 done 10503ms (headers 10499ms)
- trace: /api/trips/code/770373 200 done 10758ms (headers 10752ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/317069 200 done 6595ms (headers 6595ms)
- trace: /api/trips/code/317069/photos 200 done 8097ms (headers 8085ms)
- trace: /api/trips/code/484718 200 done 23808ms (headers 23807ms)
- trace: /api/trips/code/484718/photos 200 done 23980ms (headers 23980ms)
- trace: /api/trips/code/451977 200 done 41723ms (headers 41721ms)
- trace: /api/trips/code/451977/photos 200 done 43548ms (headers 42883ms)
- trace: /api/trips/code/451977 200 done 49620ms (headers 49619ms)
- trace: /api/trips/code/446074 200 done 59810ms (headers 59810ms)
- trace: /api/trips/code/446074/photos 200 done 60013ms (headers 60010ms)
- trace: /api/trips/code/446074 200 done 72563ms (headers 72560ms)
- trace: /api/trips/code/982828 200 done 108859ms (headers 108857ms)
- trace: /api/trips/code/982828/photos 200 done 110682ms (headers 109974ms)
- trace: /api/trips/code/982828 200 done 117836ms (headers 117836ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/770373`
- trace: /api/trips/code/770373 200 done 711ms (headers 709ms)
- trace: /api/trips/code/770373/photos 200 done 2212ms (headers 2209ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/770373`
- trace: /api/trips/code/770373/photos 200 done 793ms (headers 793ms)
- trace: /api/trips/code/770373 200 done 1175ms (headers 1175ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/770373`
- trace: /api/trips/code/770373 200 done 591ms (headers 584ms)
- trace: /api/trips/code/770373/photos 200 done 833ms (headers 827ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/770373#recs`
- trace: /api/trips/code/770373 200 done 610ms (headers 610ms)
- trace: /api/trips/code/770373/photos 200 done 2495ms (headers 2474ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1045ms (headers 1045ms)
- trace: /api/trips/code/590346/photos 200 done 1134ms (headers 1134ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 785ms (headers 784ms)
- trace: /api/trips/code/590346/photos 200 done 1911ms (headers 1910ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1344ms (headers 1343ms)
- trace: /api/trips/code/590346 200 done 1721ms (headers 1721ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/770373`
- trace: /api/trips/code/770373 200 done 623ms (headers 623ms)
- trace: /api/trips/code/770373/photos 200 done 892ms (headers 885ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/770373`
- trace: /api/trips/code/770373 200 done 666ms (headers 664ms)
- trace: /api/trips/code/770373/photos 200 done 2061ms (headers 2058ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/770373`
- trace: /api/trips/code/770373 200 done 723ms (headers 719ms)
- trace: /api/trips/code/770373/photos 200 done 824ms (headers 823ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/770373`
- trace: /api/trips/code/770373/photos 200 done 1421ms (headers 1421ms)
- trace: /api/trips/code/770373 200 done 1817ms (headers 1815ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/770373?ask=flag`
- trace: /api/trips/code/770373 200 done 648ms (headers 648ms)
- trace: /api/trips/code/770373/photos 200 done 1841ms (headers 1835ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/770373?ask=ear`
- trace: /api/trips/code/770373 200 done 1237ms (headers 1237ms)
- trace: /api/trips/code/770373/photos 200 done 2592ms (headers 2584ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/770373?ask=tail`
- trace: /api/trips/code/770373 200 done 1127ms (headers 1127ms)
- trace: /api/trips/code/770373/photos 200 done 2395ms (headers 2386ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/770373?ask=old`
- trace: /api/trips/code/770373 200 done 1224ms (headers 1223ms)
- trace: /api/trips/code/770373/photos 200 done 2600ms (headers 2595ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/770373`
- trace: /api/trips/code/770373/photos 200 done 1347ms (headers 1347ms)
- trace: /api/trips/code/770373 200 done 1848ms (headers 1845ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/770373`
- trace: /api/trips/code/770373 200 done 1299ms (headers 1299ms)
- trace: /api/trips/code/770373/photos 200 done 1967ms (headers 1965ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/770373`
- trace: /api/trips/code/770373 200 done 1285ms (headers 1280ms)
- trace: /api/trips/code/770373/photos 200 done 2773ms (headers 2771ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
