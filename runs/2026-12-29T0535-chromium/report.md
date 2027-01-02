# QA walk · 2026-12-29 04:49 UTC

site https://tripmaker.co.il · engine chromium · owner trip 251706 (deleted after)

## ✗ 1 failed steps
- **trip-owner-motion**: motionWalk: locator.scrollIntoViewIfNeeded: Timeout 7996.101999999955ms exceeded.

**43 different findings** (93 sightings): overlap 11, too-many-choices 1, cut-text 5, same-action-twice 2, empty-fold 5, two-accents 1, english 2, route-buried 3, below-dock 3, under-status-bar 10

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

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.4 screens down — map-wide/first-screen
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R15 below-dock
- 94px of page below the dock, the floor covers 0px of 119 — map-wide/first-screen
- 612px of page below the dock, the floor covers 0px of 637 — map-wide/map
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R12 cut-text
- span.mt-when "30 בדצמ׳ – 4 בינו׳ 2027 · 6 ימים" — lands and 4 more scenes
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

### R15 under-status-bar
- button.item-del "✕" top 9 < 59 — web-trip/scroll02
- a.sc-map "מפה" top 18 < 59 — web-trip/scroll03 and 1 more scenes
- button.item-del "✕" top -39 < 59 — web-trip/scroll03 and 1 more scenes
- button.tt-head "לפני הטיול" top 6 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 6 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 56 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 56 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 56 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 51 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top 10 < 59 — ask-flag/bubble and 3 more scenes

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

## asks-ai `/plan`
- console: Failed to load resource: the server responded with a status of 428 ()
- request: 428 /api/ai/plan-chat-read
- shots: asks-ai--question.jpg

## asks-leave `/`
- shots: asks-leave--settings.jpg, asks-leave--confirm.jpg, asks-leave--after.jpg

## long-away `/`
- console: Failed to load resource: the server responded with a status of 401 ()
- request: 401 /api/auth/back
- trace: /api/trips/code/735338 200 done 11130ms (headers 11129ms)
- trace: /api/trips/code/735338/photos 200 done 11455ms (headers 11419ms)
- trace: /api/trips/code/735338 200 done 13358ms (headers 13354ms)
- trace: /api/trips/code/735338/photos 200 done 16059ms (headers 14698ms)
- trace: /api/trips/code/735338 200 done 22226ms (headers 22224ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## chat-open-twice `/`
- trace: /api/trips/code/972047 200 done 11589ms (headers 11589ms)
- trace: /api/trips/code/972047/photos 200 done 11849ms (headers 11845ms)
- trace: /api/trips/code/972047 200 done 28222ms (headers 28222ms)
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 738ms (headers 736ms)
- trace: /api/trips/code/731502/photos 200 done 1033ms (headers 1032ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-pressed-twice `/plan`
- console: Failed to load resource: net::ERR_FAILED
- trace: /api/trips/code/420900 200 done 42251ms (headers 42250ms)
- trace: /api/trips/code/420900/photos 200 done 42525ms (headers 42524ms)
- trace: shot pressed: page.screenshot: Timeout 30000ms exceeded.
- trace: /api/trips/code/420900 200 done 57931ms (headers 57923ms)
- shots: plan-pressed-twice--before.jpg, plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-no-ai `/plan`
- trace: /api/trips/code/936668 200 done 56790ms (headers 56789ms)
- trace: /api/trips/code/936668/photos 200 done 57075ms (headers 57071ms)
- shots: plan-no-ai--ask.jpg, plan-no-ai--offer.jpg, plan-no-ai--trip.jpg

## plan-no-ai-empty `/plan`
- trace: /api/trips/code/964557 200 done 52951ms (headers 52949ms)
- trace: /api/trips/code/964557/photos 200 done 53003ms (headers 53000ms)
- shots: plan-no-ai-empty--ask.jpg, plan-no-ai-empty--offer.jpg, plan-no-ai-empty--trip.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/251706`
- trace: /api/trips/code/251706 200 done 919ms (headers 917ms)
- trace: /api/trips/code/251706/photos 200 done 1318ms (headers 1316ms)
- trace: /api/trips/code/251706 200 done 9408ms (headers 9401ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/251706`
- trace: /api/trips/code/251706/photos 200 done 1129ms (headers 1129ms)
- trace: /api/trips/code/251706 200 done 1544ms (headers 1543ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/251706`
- trace: /api/trips/code/251706/photos 200 done 1570ms (headers 1570ms)
- trace: /api/trips/code/251706 200 done 2051ms (headers 2048ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/251706`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/251706 200 done 1417ms (headers 1416ms)
- trace: /api/trips/code/251706/photos 200 done 3256ms (headers 3253ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/251706`
- trace: /api/trips/code/251706 200 done 1443ms (headers 1442ms)
- trace: /api/trips/code/251706/photos 200 done 5547ms (headers 5525ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/251706`
- trace: /api/trips/code/251706 200 done 901ms (headers 896ms)
- trace: /api/trips/code/251706/photos 200 done 1111ms (headers 1110ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/251706`
- trace: /api/trips/code/251706 200 done 755ms (headers 752ms)
- trace: /api/trips/code/251706/photos 200 done 2363ms (headers 2352ms)
- trace: /api/trips/code/251706/photos 200 done 22747ms (headers 22745ms)
- trace: /api/trips/code/251706 200 done 23972ms (headers 23968ms)
- trace: files POST 200 {"id":72,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/251706/photos 200 done 31932ms (headers 31932ms)
- trace: /api/trips/code/251706 200 done 33839ms (headers 33838ms)
- trace: /api/trips/code/251706 200 done 47605ms (headers 47601ms)
- trace: /api/trips/code/251706/photos 200 done 48377ms (headers 48375ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/251706`
- trace: /api/trips/code/251706 200 done 834ms (headers 833ms)
- trace: /api/trips/code/251706/photos 200 done 945ms (headers 944ms)
- trace: /api/trips/code/251706 200 done 8442ms (headers 8435ms)
- trace: /api/trips/code/251706/photos 200 done 8820ms (headers 8818ms)
- trace: /api/trips/code/251706 200 done 33349ms (headers 33348ms)
- trace: /api/trips/code/251706 200 done 36805ms (headers 36803ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/585037 200 done 4508ms (headers 4504ms)
- trace: /api/trips/code/585037/photos 200 done 6363ms (headers 6354ms)
- trace: /api/trips/code/585037 200 done 12509ms (headers 12507ms)
- trace: /api/trips/code/688464 200 done 34489ms (headers 34489ms)
- trace: /api/trips/code/688464/photos 200 done 36740ms (headers 36059ms)
- trace: /api/trips/code/688464 200 done 42142ms (headers 42142ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- trace: /api/trips/code/749829 200 done 3972ms (headers 3972ms)
- trace: /api/trips/code/749829/photos 200 done 5307ms (headers 5293ms)
- trace: /api/trips/code/749829 200 done 17947ms (headers 17941ms)
- trace: /api/trips/code/749829 200 done 45917ms (headers 45917ms)
- trace: /api/trips/code/749829 200 done 54196ms (headers 54195ms)
- trace: /api/trips/code/749829 200 done 59769ms (headers 59768ms)
- trace: /api/trips/code/749829 200 done 70360ms (headers 70360ms)
- trace: /api/trips/code/277341/photos 200 done 129414ms (headers 129414ms)
- trace: /api/trips/code/277341 200 done 129900ms (headers 129898ms)
- trace: /api/trips/code/277341 200 done 137114ms (headers 137111ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/251706`
- trace: /api/trips/code/251706 200 done 919ms (headers 908ms)
- trace: /api/trips/code/251706/photos 200 done 1156ms (headers 1154ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/251706`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/251706 200 done 1433ms (headers 1432ms)
- trace: /api/trips/code/251706/photos 200 done 3245ms (headers 3239ms)
- trace: /api/trips/code/251706 200 done 142764ms (headers 142764ms)
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg

## trip-owner-strip `/trip/251706`
- trace: /api/trips/code/251706/photos 200 done 1514ms (headers 1511ms)
- trace: /api/trips/code/251706 200 done 1996ms (headers 1995ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/251706`
- trace: /api/trips/code/251706 200 done 1497ms (headers 1497ms)
- trace: /api/trips/code/251706/photos 200 done 3209ms (headers 3200ms)
- trace: /api/trips/code/251706 200 done 23183ms (headers 23182ms)
- trace: /api/trips/code/251706 200 done 29823ms (headers 29822ms)
- trace: /api/trips/code/251706 200 done 40803ms (headers 40799ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/955278 200 done 8114ms (headers 8114ms)
- trace: /api/trips/code/955278/photos 200 done 8354ms (headers 8347ms)
- trace: /api/trips/code/955278 200 done 16966ms (headers 16966ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/251706`
- trace: /api/trips/code/251706 200 done 768ms (headers 767ms)
- trace: /api/trips/code/251706/photos 200 done 1015ms (headers 1014ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/251706`
- trace: /api/trips/code/251706 200 done 798ms (headers 797ms)
- trace: /api/trips/code/251706/photos 200 done 1047ms (headers 1046ms)
- shots: trip-owner-toggle--toggle-tap-max-6ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/251706`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/251706 200 done 806ms (headers 806ms)
- trace: /api/trips/code/251706/photos 200 done 2576ms (headers 2564ms)
- trace: /api/trips/code/251706 200 done 92437ms (headers 92437ms)
- trace: /api/trips/code/251706/photos 200 done 93091ms (headers 92933ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/251706`
- trace: /api/trips/code/251706 200 done 1033ms (headers 1032ms)
- trace: /api/trips/code/251706/photos 200 done 1251ms (headers 1250ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 872ms (headers 869ms)
- trace: /api/trips/code/590346/photos 200 done 964ms (headers 964ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/251706`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/251706 200 done 912ms (headers 910ms)
- trace: /api/trips/code/251706/photos 200 done 1218ms (headers 1199ms)
- trace: /api/trips/code/251706 200 done 18848ms (headers 18845ms)
- trace: /api/trips/code/251706/photos 200 done 19028ms (headers 19027ms)
- trace: shot first-screen: page.screenshot: Timeout 30000ms exceeded.
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/992688 200 done 7123ms (headers 7121ms)
- trace: /api/trips/code/992688/photos 200 done 8617ms (headers 8610ms)
- trace: /api/trips/code/927790 200 done 28851ms (headers 28848ms)
- trace: /api/trips/code/927790/photos 200 done 31185ms (headers 30117ms)
- trace: /api/trips/code/429580 200 done 50543ms (headers 50543ms)
- trace: /api/trips/code/429580/photos 200 done 53137ms (headers 52090ms)
- trace: /api/trips/code/429580 200 done 61581ms (headers 61570ms)
- trace: /api/trips/code/339641/photos 200 done 78095ms (headers 78094ms)
- trace: /api/trips/code/339641 200 done 78576ms (headers 78573ms)
- trace: /api/trips/code/339641 200 done 90369ms (headers 90369ms)
- trace: /api/trips/code/890956 200 done 134036ms (headers 134035ms)
- trace: /api/trips/code/890956/photos 200 done 134303ms (headers 134302ms)
- trace: /api/trips/code/890956 200 done 143408ms (headers 143400ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/251706`
- trace: /api/trips/code/251706 200 done 1422ms (headers 1420ms)
- trace: /api/trips/code/251706/photos 200 done 3032ms (headers 3018ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/251706`
- trace: /api/trips/code/251706 200 done 828ms (headers 828ms)
- trace: /api/trips/code/251706/photos 200 done 2372ms (headers 2369ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/251706`
- trace: /api/trips/code/251706 200 done 1406ms (headers 1356ms)
- trace: /api/trips/code/251706/photos 200 done 2747ms (headers 2737ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/251706#recs`
- trace: /api/trips/code/251706/photos 200 done 1465ms (headers 1464ms)
- trace: /api/trips/code/251706 200 done 1860ms (headers 1859ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1647ms (headers 1646ms)
- trace: /api/trips/code/590346 200 done 2072ms (headers 2068ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 763ms (headers 759ms)
- trace: /api/trips/code/590346/photos 200 done 2468ms (headers 2463ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1547ms (headers 1544ms)
- trace: /api/trips/code/590346 200 done 1941ms (headers 1939ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/251706`
- trace: /api/trips/code/251706 200 done 836ms (headers 831ms)
- trace: /api/trips/code/251706/photos 200 done 1057ms (headers 1057ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/251706`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/251706 200 done 896ms (headers 894ms)
- trace: /api/trips/code/251706/photos 200 done 1136ms (headers 1133ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/251706`
- trace: /api/trips/code/251706 200 done 718ms (headers 714ms)
- trace: /api/trips/code/251706/photos 200 done 974ms (headers 967ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/251706`
- trace: /api/trips/code/251706/photos 200 done 1495ms (headers 1495ms)
- trace: /api/trips/code/251706 200 done 1985ms (headers 1983ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/251706?ask=flag`
- trace: /api/trips/code/251706 200 done 1827ms (headers 1826ms)
- trace: /api/trips/code/251706/photos 200 done 3719ms (headers 3709ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/251706?ask=ear`
- trace: /api/trips/code/251706 200 done 1804ms (headers 1803ms)
- trace: /api/trips/code/251706/photos 200 done 3536ms (headers 3536ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/251706?ask=tail`
- trace: /api/trips/code/251706/photos 200 done 1461ms (headers 1459ms)
- trace: /api/trips/code/251706 200 done 1852ms (headers 1849ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/251706?ask=old`
- trace: /api/trips/code/251706 200 done 1462ms (headers 1460ms)
- trace: /api/trips/code/251706/photos 200 done 3261ms (headers 3256ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/251706`
- trace: /api/trips/code/251706 200 done 1453ms (headers 1450ms)
- trace: /api/trips/code/251706/photos 200 done 3241ms (headers 3234ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/251706`
- trace: /api/trips/code/251706/photos 200 done 1711ms (headers 1711ms)
- trace: /api/trips/code/251706 200 done 2191ms (headers 2190ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/251706`
- trace: /api/trips/code/251706/photos 200 done 1645ms (headers 1645ms)
- trace: /api/trips/code/251706 200 done 2128ms (headers 2126ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
