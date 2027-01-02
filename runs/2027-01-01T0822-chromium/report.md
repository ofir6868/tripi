# QA walk · 2027-01-01 07:23 UTC

site https://tripmaker.co.il · engine chromium · owner trip 465553 (deleted after)

## ✗ 3 failed steps
- **trip-owner-motion**: motionWalk: locator.click: Timeout 30000ms exceeded.
- **map-wide**: mapWide: locator.click: Timeout 30000ms exceeded.
- **trip-owner-fast-recs**: fastRecs: locator.click: Timeout 4000ms exceeded.

**42 different findings** (90 sightings): overlap 11, too-many-choices 1, same-action-twice 2, empty-fold 5, two-accents 1, cut-text 3, english 2, route-buried 3, below-dock 2, under-status-bar 12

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

### R15 below-dock
- 94px of page below the dock, the floor covers 0px of 119 — map-wide/first-screen
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R12 cut-text
- b "רומא בארבעה ימים" — trip-owner-ready and 2 more scenes
- span.ms-title "נחיתה ברומא ← ערב בטרסטוורה" — trip-owner-map/all-days
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.4 screens down — map-wide/first-screen
- the first stop starts 1.0 screens down — swipe-drag-textbefore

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
- trace: /api/trips/code/884901 200 done 12961ms (headers 12960ms)
- trace: /api/trips/code/884901 200 done 13431ms (headers 13431ms)
- trace: /api/trips/code/884901/photos 200 done 13710ms (headers 13693ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## own-link `/`
- trace: /api/trips/code/572653 200 done 5535ms (headers 5532ms)
- trace: /api/trips/code/572653/photos 200 done 5832ms (headers 5828ms)
- trace: /api/trips/code/572653 200 done 13975ms (headers 13971ms)
- trace: /api/trips/code/572653 200 done 43083ms (headers 43082ms)
- trace: /api/trips/code/572653/photos 200 done 43268ms (headers 43267ms)
- shots: own-link--sheet.jpg, own-link--second-phone.jpg, own-link--first-phone.jpg

## real-places `/plan`
- shots: real-places--said.jpg

## chat-open-twice `/`
- console: Failed to load resource: the server responded with a status of 404 ()
- request: 404 /api/trips/code/558397
- trace: /api/trips/code/558397 200 done 10513ms (headers 10509ms)
- trace: /api/trips/code/558397/photos 200 done 10852ms (headers 10835ms)
- trace: /api/trips/code/558397 404 done 28628ms (headers 28606ms)
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 573ms (headers 570ms)
- trace: /api/trips/code/731502/photos 200 done 870ms (headers 866ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-weak-gpu `/plan`
- shots: plan-weak-gpu--plan-computer.jpg, plan-weak-gpu--trip-computer.jpg

## plan-build-watched `/plan`
- shots: 

## plan-long `/plan`
- shots: 

## long-china `/plan`
- shots: 

## long-china-two `/plan`
- shots: 

## long-thailand `/plan`
- shots: 

## long-italy `/plan`
- shots: 

## long-closed `/plan`
- shots: 

## plan-pressed-twice `/plan`
- console: Failed to load resource: net::ERR_FAILED
- trace: /api/trips/code/150703 200 done 59239ms (headers 59220ms)
- trace: /api/trips/code/150703/photos 200 done 59961ms (headers 59958ms)
- trace: /api/trips/code/150703 200 done 65706ms (headers 65701ms)
- trace: /api/trips/code/150703 200 done 79925ms (headers 79923ms)
- shots: plan-pressed-twice--before.jpg, plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-no-ai `/plan`
- trace: /api/trips/code/400568/photos 200 done 65947ms (headers 65945ms)
- trace: /api/trips/code/400568 200 done 66338ms (headers 66336ms)
- shots: plan-no-ai--ask.jpg, plan-no-ai--offer.jpg, plan-no-ai--trip.jpg

## plan-no-ai-empty `/plan`
- trace: /api/trips/code/884713 200 done 65884ms (headers 65882ms)
- trace: /api/trips/code/884713/photos 200 done 66733ms (headers 66732ms)
- shots: plan-no-ai-empty--ask.jpg, plan-no-ai-empty--offer.jpg, plan-no-ai-empty--trip.jpg

## plan-type-dest `/plan`
- console: Failed to load resource: net::ERR_TIMED_OUT
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/465553`
- trace: /api/trips/code/465553/photos 200 done 923ms (headers 915ms)
- trace: /api/trips/code/465553 200 done 1315ms (headers 1312ms)
- trace: /api/trips/code/465553 200 done 8933ms (headers 8930ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/465553`
- trace: /api/trips/code/465553 200 done 566ms (headers 561ms)
- trace: /api/trips/code/465553/photos 200 done 820ms (headers 820ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/465553`
- trace: /api/trips/code/465553 200 done 736ms (headers 693ms)
- trace: /api/trips/code/465553/photos 200 done 789ms (headers 783ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/465553`
- trace: /api/trips/code/465553 200 done 634ms (headers 624ms)
- trace: /api/trips/code/465553/photos 200 done 1023ms (headers 973ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/465553`
- trace: /api/trips/code/465553 200 done 1379ms (headers 1371ms)
- trace: /api/trips/code/465553/photos 200 done 6741ms (headers 6741ms)
- trace: /api/trips/code/465553 200 done 7012ms (headers 7011ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/465553`
- trace: /api/trips/code/465553 200 done 579ms (headers 573ms)
- trace: /api/trips/code/465553/photos 200 done 920ms (headers 907ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/465553`
- trace: /api/trips/code/465553/photos 200 done 809ms (headers 805ms)
- trace: /api/trips/code/465553 200 done 1215ms (headers 1210ms)
- trace: /api/trips/code/465553/photos 200 done 39320ms (headers 39318ms)
- trace: /api/trips/code/465553 200 done 41105ms (headers 41103ms)
- trace: files POST 200 {"id":79,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/465553/photos 200 done 55106ms (headers 55105ms)
- trace: /api/trips/code/465553 200 done 56898ms (headers 56898ms)
- trace: /api/trips/code/465553 200 done 69048ms (headers 69047ms)
- trace: /api/trips/code/465553/photos 200 done 77982ms (headers 77978ms)
- trace: /api/trips/code/465553 200 done 78466ms (headers 78466ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/465553`
- trace: /api/trips/code/465553 200 done 623ms (headers 621ms)
- trace: /api/trips/code/465553/photos 200 done 930ms (headers 926ms)
- trace: /api/trips/code/465553 200 done 10259ms (headers 10255ms)
- trace: /api/trips/code/465553/photos 200 done 10442ms (headers 10441ms)
- trace: /api/trips/code/465553 200 done 41670ms (headers 41670ms)
- trace: /api/trips/code/465553 200 done 45979ms (headers 45977ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/143513 200 done 4157ms (headers 4157ms)
- trace: /api/trips/code/143513/photos 200 done 4435ms (headers 4432ms)
- trace: /api/trips/code/143513 200 done 12753ms (headers 12745ms)
- trace: /api/trips/code/893735 200 done 41605ms (headers 41602ms)
- trace: /api/trips/code/893735/photos 200 done 43761ms (headers 43752ms)
- trace: /api/trips/code/893735 200 done 50141ms (headers 50138ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/884336 200 done 5015ms (headers 5009ms)
- trace: /api/trips/code/884336/photos 200 done 7021ms (headers 7013ms)
- trace: /api/trips/code/884336 200 done 13180ms (headers 13178ms)
- trace: /api/trips/code/884336 200 done 53198ms (headers 53196ms)
- trace: /api/trips/code/884336 200 done 62843ms (headers 62779ms)
- trace: /api/trips/code/884336 200 done 69686ms (headers 69685ms)
- trace: /api/trips/code/884336 200 done 81383ms (headers 81380ms)
- trace: /api/trips/code/753452 200 done 150852ms (headers 150851ms)
- trace: /api/trips/code/753452/photos 200 done 151103ms (headers 151088ms)
- trace: /api/trips/code/753452 200 done 158864ms (headers 158860ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/465553`
- trace: /api/trips/code/465553 200 done 619ms (headers 612ms)
- trace: /api/trips/code/465553/photos 200 done 918ms (headers 914ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/465553`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/465553 200 done 560ms (headers 559ms)
- trace: /api/trips/code/465553/photos 200 done 3106ms (headers 3099ms)
- trace: /api/trips/code/465553 200 done 118159ms (headers 118157ms)
- trace: /api/trips/code/465553 200 done 200232ms (headers 200232ms)
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg

## trip-owner-strip `/trip/465553`
- trace: /api/trips/code/465553/photos 200 done 780ms (headers 778ms)
- trace: /api/trips/code/465553 200 done 1260ms (headers 1259ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/465553`
- trace: /api/trips/code/465553/photos 200 done 1380ms (headers 1379ms)
- trace: /api/trips/code/465553 200 done 1895ms (headers 1894ms)
- trace: /api/trips/code/465553 200 done 24425ms (headers 24422ms)
- trace: /api/trips/code/465553 200 done 36092ms (headers 36091ms)
- trace: /api/trips/code/465553 200 done 50003ms (headers 50001ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/167191 200 done 6902ms (headers 6900ms)
- trace: /api/trips/code/167191/photos 200 done 7166ms (headers 7163ms)
- trace: /api/trips/code/167191 200 done 15332ms (headers 15331ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/465553`
- trace: /api/trips/code/465553 200 done 644ms (headers 643ms)
- trace: /api/trips/code/465553/photos 200 done 2805ms (headers 2797ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/465553`
- trace: /api/trips/code/465553 200 done 1248ms (headers 1234ms)
- trace: /api/trips/code/465553/photos 200 done 1949ms (headers 1949ms)
- shots: trip-owner-toggle--toggle-tap-max-8ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/465553`
- trace: /api/trips/code/465553 200 done 1268ms (headers 1263ms)
- trace: /api/trips/code/465553/photos 200 done 3358ms (headers 3341ms)
- trace: /api/trips/code/465553/photos 200 done 105894ms (headers 105891ms)
- trace: /api/trips/code/465553 200 done 106380ms (headers 106375ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/465553`
- trace: /api/trips/code/465553 200 done 912ms (headers 906ms)
- trace: /api/trips/code/465553/photos 200 done 1214ms (headers 1209ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1382ms (headers 1381ms)
- trace: /api/trips/code/590346 200 done 1786ms (headers 1783ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/465553`
- trace: /api/trips/code/465553/photos 200 done 1387ms (headers 1385ms)
- trace: /api/trips/code/465553 200 done 1868ms (headers 1864ms)
- trace: /api/trips/code/465553 200 done 12177ms (headers 12177ms)
- trace: /api/trips/code/465553/photos 200 done 12389ms (headers 12387ms)
- trace: shot first-screen: page.screenshot: Timeout 30000ms exceeded.
- shots: map-wide--first-screen.jpg

## map-odd `/my`
- trace: /api/trips/code/993355 200 done 6778ms (headers 6768ms)
- trace: /api/trips/code/993355/photos 200 done 7233ms (headers 7231ms)
- trace: /api/trips/code/802843/photos 200 done 34546ms (headers 34545ms)
- trace: /api/trips/code/802843 200 done 35033ms (headers 35033ms)
- trace: /api/trips/code/767530 200 done 61623ms (headers 61622ms)
- trace: /api/trips/code/767530/photos 200 done 63125ms (headers 63114ms)
- trace: /api/trips/code/767530 200 done 71972ms (headers 71968ms)
- trace: /api/trips/code/580428 200 done 89464ms (headers 89462ms)
- trace: /api/trips/code/580428/photos 200 done 91127ms (headers 91109ms)
- trace: /api/trips/code/580428 200 done 108015ms (headers 107975ms)
- trace: /api/trips/code/151286 200 done 150425ms (headers 150422ms)
- trace: /api/trips/code/151286/photos 200 done 150651ms (headers 150645ms)
- trace: /api/trips/code/151286 200 done 160949ms (headers 160945ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/465553`
- trace: /api/trips/code/465553 200 done 1222ms (headers 1219ms)
- trace: /api/trips/code/465553/photos 200 done 2974ms (headers 2958ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/465553`
- trace: /api/trips/code/465553/photos 200 done 1434ms (headers 1432ms)
- trace: /api/trips/code/465553 200 done 1927ms (headers 1926ms)
- shots: 

## trip-owner-fast-add `/trip/465553`
- trace: /api/trips/code/465553 200 done 664ms (headers 657ms)
- trace: /api/trips/code/465553/photos 200 done 1004ms (headers 986ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/465553#recs`
- trace: /api/trips/code/465553/photos 200 done 1387ms (headers 1387ms)
- trace: /api/trips/code/465553 200 done 1876ms (headers 1870ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1413ms (headers 1407ms)
- trace: /api/trips/code/590346 200 done 1887ms (headers 1886ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1651ms (headers 1651ms)
- trace: /api/trips/code/590346 200 done 1805ms (headers 1804ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 1255ms (headers 1252ms)
- trace: /api/trips/code/590346/photos 200 done 3058ms (headers 3053ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/465553`
- trace: /api/trips/code/465553 200 done 586ms (headers 585ms)
- trace: /api/trips/code/465553/photos 200 done 853ms (headers 853ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/465553`
- trace: /api/trips/code/465553 200 done 599ms (headers 598ms)
- trace: /api/trips/code/465553/photos 200 done 848ms (headers 844ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/465553`
- trace: /api/trips/code/465553 200 done 706ms (headers 702ms)
- trace: /api/trips/code/465553/photos 200 done 1118ms (headers 1117ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/465553`
- trace: /api/trips/code/465553 200 done 1294ms (headers 1293ms)
- trace: /api/trips/code/465553/photos 200 done 3397ms (headers 3390ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/465553?ask=flag`
- trace: /api/trips/code/465553/photos 200 done 1463ms (headers 1463ms)
- trace: /api/trips/code/465553 200 done 1937ms (headers 1933ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/465553?ask=ear`
- trace: /api/trips/code/465553 200 done 1331ms (headers 1323ms)
- trace: /api/trips/code/465553/photos 200 done 2078ms (headers 2076ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/465553?ask=tail`
- trace: /api/trips/code/465553 200 done 1365ms (headers 1362ms)
- trace: /api/trips/code/465553/photos 200 done 2027ms (headers 2022ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/465553?ask=old`
- trace: /api/trips/code/465553 200 done 1148ms (headers 1144ms)
- trace: /api/trips/code/465553/photos 200 done 3196ms (headers 3183ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/465553`
- trace: /api/trips/code/465553 200 done 1248ms (headers 1245ms)
- trace: /api/trips/code/465553/photos 200 done 3613ms (headers 3607ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/465553`
- trace: /api/trips/code/465553 200 done 1385ms (headers 1382ms)
- trace: /api/trips/code/465553/photos 200 done 2129ms (headers 2125ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/465553`
- trace: /api/trips/code/465553/photos 200 done 1626ms (headers 1624ms)
- trace: /api/trips/code/465553 200 done 2106ms (headers 2105ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
