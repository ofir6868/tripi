# QA walk · 2027-01-02 06:53 UTC

site https://tripmaker.co.il · engine chromium · owner trip 721175 (deleted after)

## ✗ 1 failed steps
- **trip-owner-motion**: motionWalk: locator.scrollIntoViewIfNeeded: Timeout 7993.195000000065ms exceeded.

**43 different findings** (88 sightings): overlap 11, too-many-choices 1, same-action-twice 2, empty-fold 4, two-accents 1, cut-text 3, english 2, route-buried 3, below-dock 3, under-status-bar 13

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
- a.sc-map "מפה" top -7 < 59 — ask-old/bubble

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
- trace: /api/trips/code/750355 200 done 11183ms (headers 11182ms)
- trace: /api/trips/code/750355/photos 200 done 11509ms (headers 11501ms)
- trace: /api/trips/code/750355 200 done 14094ms (headers 14088ms)
- trace: /api/trips/code/750355/photos 200 done 15265ms (headers 15257ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## own-link `/`
- trace: /api/trips/code/651620 200 done 4701ms (headers 4700ms)
- trace: /api/trips/code/651620/photos 200 done 4987ms (headers 4983ms)
- trace: /api/trips/code/651620 200 done 11524ms (headers 11523ms)
- trace: /api/trips/code/651620 200 done 34741ms (headers 34736ms)
- trace: /api/trips/code/651620/photos 200 done 34821ms (headers 34820ms)
- shots: own-link--sheet.jpg, own-link--second-phone.jpg, own-link--first-phone.jpg

## real-places `/plan`
- shots: real-places--said.jpg

## chat-open-twice `/`
- trace: /api/trips/code/843705 200 done 11076ms (headers 11075ms)
- trace: /api/trips/code/843705/photos 200 done 11393ms (headers 11362ms)
- trace: /api/trips/code/843705 200 done 22089ms (headers 22088ms)
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 620ms (headers 616ms)
- trace: /api/trips/code/731502/photos 200 done 902ms (headers 902ms)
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
- trace: /api/trips/code/119091/photos 200 done 38584ms (headers 38582ms)
- trace: /api/trips/code/119091 200 done 39030ms (headers 39029ms)
- trace: /api/trips/code/119091 200 done 46498ms (headers 46475ms)
- shots: plan-pressed-twice--before.jpg, plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-no-ai `/plan`
- trace: /api/trips/code/847185/photos 200 done 48589ms (headers 48588ms)
- trace: /api/trips/code/847185 200 done 48975ms (headers 48970ms)
- shots: plan-no-ai--ask.jpg, plan-no-ai--offer.jpg, plan-no-ai--trip.jpg

## plan-no-ai-empty `/plan`
- trace: /api/trips/code/718922 200 done 46713ms (headers 46713ms)
- trace: /api/trips/code/718922/photos 200 done 46899ms (headers 46898ms)
- shots: plan-no-ai-empty--ask.jpg, plan-no-ai-empty--offer.jpg, plan-no-ai-empty--trip.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/721175`
- trace: /api/trips/code/721175 200 done 1276ms (headers 1275ms)
- trace: /api/trips/code/721175/photos 200 done 2949ms (headers 2942ms)
- trace: /api/trips/code/721175 200 done 9924ms (headers 9917ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/721175`
- trace: /api/trips/code/721175 200 done 601ms (headers 599ms)
- trace: /api/trips/code/721175/photos 200 done 888ms (headers 883ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/721175`
- trace: /api/trips/code/721175 200 done 1086ms (headers 1083ms)
- trace: /api/trips/code/721175/photos 200 done 1832ms (headers 1830ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/721175`
- trace: /api/trips/code/721175 200 done 1200ms (headers 1197ms)
- trace: /api/trips/code/721175/photos 200 done 2038ms (headers 2037ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/721175`
- trace: /api/trips/code/721175 200 done 595ms (headers 593ms)
- trace: /api/trips/code/721175/photos 200 done 4305ms (headers 4282ms)
- trace: /api/trips/code/721175 200 done 6517ms (headers 6515ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/721175`
- trace: /api/trips/code/721175 200 done 578ms (headers 573ms)
- trace: /api/trips/code/721175/photos 200 done 872ms (headers 856ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/721175`
- trace: /api/trips/code/721175 200 done 1313ms (headers 1310ms)
- trace: /api/trips/code/721175/photos 200 done 2956ms (headers 2947ms)
- trace: /api/trips/code/721175/photos 200 done 19796ms (headers 19793ms)
- trace: /api/trips/code/721175 200 done 21605ms (headers 21602ms)
- trace: files POST 200 {"id":80,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/721175/photos 200 done 28612ms (headers 28609ms)
- trace: /api/trips/code/721175 200 done 30415ms (headers 30413ms)
- trace: /api/trips/code/721175 200 done 42161ms (headers 42154ms)
- trace: /api/trips/code/721175/photos 200 done 42362ms (headers 42360ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/721175`
- trace: /api/trips/code/721175 200 done 663ms (headers 652ms)
- trace: /api/trips/code/721175/photos 200 done 2178ms (headers 2174ms)
- trace: /api/trips/code/721175 200 done 8836ms (headers 8833ms)
- trace: /api/trips/code/721175/photos 200 done 9215ms (headers 9212ms)
- trace: /api/trips/code/721175 200 done 25362ms (headers 25362ms)
- trace: /api/trips/code/721175 200 done 28314ms (headers 28313ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/591035 200 done 4708ms (headers 4708ms)
- trace: /api/trips/code/591035/photos 200 done 6046ms (headers 6037ms)
- trace: /api/trips/code/591035 200 done 12702ms (headers 12699ms)
- trace: /api/trips/code/456530 200 done 31136ms (headers 31135ms)
- trace: /api/trips/code/456530/photos 200 done 32314ms (headers 32305ms)
- trace: /api/trips/code/456530 200 done 37695ms (headers 37695ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- trace: /api/trips/code/620720 200 done 4148ms (headers 4146ms)
- trace: /api/trips/code/620720/photos 200 done 5601ms (headers 5588ms)
- trace: /api/trips/code/620720 200 done 12236ms (headers 12236ms)
- trace: /api/trips/code/620720 200 done 36959ms (headers 36958ms)
- trace: /api/trips/code/620720 200 done 45610ms (headers 45607ms)
- trace: /api/trips/code/620720 200 done 50760ms (headers 50756ms)
- trace: /api/trips/code/620720 200 done 60367ms (headers 60363ms)
- trace: /api/trips/code/591091 200 done 111150ms (headers 111146ms)
- trace: /api/trips/code/591091/photos 200 done 112442ms (headers 112432ms)
- trace: /api/trips/code/591091 200 done 120992ms (headers 120990ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/721175`
- trace: /api/trips/code/721175 200 done 615ms (headers 615ms)
- trace: /api/trips/code/721175/photos 200 done 2234ms (headers 2226ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/721175`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/721175 200 done 1173ms (headers 1173ms)
- trace: /api/trips/code/721175/photos 200 done 1456ms (headers 1438ms)
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--swipe-held.jpg, trip-owner-motion--swipe-100ms.jpg, trip-owner-motion--swiped.jpg, trip-owner-motion--day1-back.jpg

## trip-owner-strip `/trip/721175`
- trace: /api/trips/code/721175 200 done 584ms (headers 579ms)
- trace: /api/trips/code/721175/photos 200 done 864ms (headers 864ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/721175`
- trace: /api/trips/code/721175/photos 200 done 1359ms (headers 1358ms)
- trace: /api/trips/code/721175 200 done 1859ms (headers 1855ms)
- trace: /api/trips/code/721175 200 done 20378ms (headers 20373ms)
- trace: /api/trips/code/721175 200 done 25582ms (headers 25581ms)
- trace: /api/trips/code/721175 200 done 36347ms (headers 36344ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/220657 200 done 6041ms (headers 6038ms)
- trace: /api/trips/code/220657/photos 200 done 6330ms (headers 6326ms)
- trace: /api/trips/code/220657 200 done 14236ms (headers 14233ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/721175`
- trace: /api/trips/code/721175 200 done 642ms (headers 640ms)
- trace: /api/trips/code/721175/photos 200 done 2128ms (headers 2122ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/721175`
- trace: /api/trips/code/721175 200 done 1315ms (headers 1308ms)
- trace: /api/trips/code/721175/photos 200 done 3001ms (headers 2997ms)
- shots: trip-owner-toggle--toggle-tap-max-10ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/721175`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/721175 200 done 1168ms (headers 1168ms)
- trace: /api/trips/code/721175/photos 200 done 3025ms (headers 3014ms)
- trace: /api/trips/code/721175 200 done 97064ms (headers 97063ms)
- trace: /api/trips/code/721175/photos 200 done 97736ms (headers 97736ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/721175`
- trace: /api/trips/code/721175 200 done 675ms (headers 670ms)
- trace: /api/trips/code/721175/photos 200 done 981ms (headers 972ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 717ms (headers 715ms)
- trace: /api/trips/code/590346/photos 200 done 967ms (headers 961ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/721175`
- trace: /api/trips/code/721175/photos 200 done 1439ms (headers 1435ms)
- trace: /api/trips/code/721175 200 done 1906ms (headers 1905ms)
- trace: /api/trips/code/721175 200 done 8376ms (headers 8375ms)
- trace: /api/trips/code/721175/photos 200 done 25611ms (headers 25601ms)
- trace: shot first-screen: page.screenshot: Timeout 30000ms exceeded.
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/708628 200 done 6718ms (headers 6716ms)
- trace: /api/trips/code/708628/photos 200 done 8249ms (headers 8243ms)
- trace: /api/trips/code/897852 200 done 27591ms (headers 27590ms)
- trace: /api/trips/code/897852/photos 200 done 27801ms (headers 27795ms)
- trace: /api/trips/code/422322 200 done 44545ms (headers 44544ms)
- trace: /api/trips/code/422322/photos 200 done 44754ms (headers 44745ms)
- trace: /api/trips/code/422322 200 done 53643ms (headers 53643ms)
- trace: /api/trips/code/345563 200 done 61455ms (headers 61454ms)
- trace: /api/trips/code/345563/photos 200 done 61667ms (headers 61667ms)
- trace: /api/trips/code/345563 200 done 70423ms (headers 70422ms)
- trace: /api/trips/code/686638 200 done 99713ms (headers 99710ms)
- trace: /api/trips/code/686638/photos 200 done 99811ms (headers 99809ms)
- trace: /api/trips/code/686638 200 done 107117ms (headers 107113ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/721175`
- trace: /api/trips/code/721175 200 done 659ms (headers 657ms)
- trace: /api/trips/code/721175/photos 200 done 931ms (headers 925ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/721175`
- trace: /api/trips/code/721175/photos 200 done 1385ms (headers 1383ms)
- trace: /api/trips/code/721175 200 done 1871ms (headers 1867ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/721175`
- trace: /api/trips/code/721175 200 done 610ms (headers 604ms)
- trace: /api/trips/code/721175/photos 200 done 920ms (headers 918ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/721175#recs`
- trace: /api/trips/code/721175 200 done 634ms (headers 633ms)
- trace: /api/trips/code/721175/photos 200 done 963ms (headers 948ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1377ms (headers 1377ms)
- trace: /api/trips/code/590346 200 done 1863ms (headers 1860ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 650ms (headers 647ms)
- trace: /api/trips/code/590346/photos 200 done 891ms (headers 889ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 1225ms (headers 1225ms)
- trace: /api/trips/code/590346/photos 200 done 1441ms (headers 1438ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/721175`
- trace: /api/trips/code/721175 200 done 605ms (headers 603ms)
- trace: /api/trips/code/721175/photos 200 done 899ms (headers 891ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/721175`
- trace: /api/trips/code/721175 200 done 788ms (headers 771ms)
- trace: /api/trips/code/721175/photos 200 done 816ms (headers 815ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/721175`
- trace: /api/trips/code/721175 200 done 586ms (headers 582ms)
- trace: /api/trips/code/721175/photos 200 done 863ms (headers 842ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/721175`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/721175/photos 200 done 1431ms (headers 1425ms)
- trace: /api/trips/code/721175 200 done 1905ms (headers 1900ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/721175?ask=flag`
- trace: /api/trips/code/721175 200 done 1180ms (headers 1180ms)
- trace: /api/trips/code/721175/photos 200 done 2682ms (headers 2679ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/721175?ask=ear`
- trace: /api/trips/code/721175/photos 200 done 1366ms (headers 1365ms)
- trace: /api/trips/code/721175 200 done 1829ms (headers 1825ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/721175?ask=tail`
- trace: /api/trips/code/721175/photos 200 done 1320ms (headers 1320ms)
- trace: /api/trips/code/721175 200 done 1721ms (headers 1716ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/721175?ask=old`
- trace: /api/trips/code/721175 200 done 687ms (headers 682ms)
- trace: /api/trips/code/721175/photos 200 done 2242ms (headers 2237ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/721175`
- trace: /api/trips/code/721175/photos 200 done 1054ms (headers 1053ms)
- trace: /api/trips/code/721175 200 done 1551ms (headers 1551ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/721175`
- trace: /api/trips/code/721175/photos 200 done 1522ms (headers 1520ms)
- trace: /api/trips/code/721175 200 done 2034ms (headers 2032ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/721175`
- trace: /api/trips/code/721175/photos 200 done 1408ms (headers 1404ms)
- trace: /api/trips/code/721175 200 done 1890ms (headers 1888ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
