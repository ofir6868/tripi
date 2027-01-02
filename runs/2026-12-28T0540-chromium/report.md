# QA walk · 2026-12-28 04:49 UTC

site https://tripmaker.co.il · engine chromium · owner trip 751740 (deleted after)

## ✗ 1 failed steps
- **trip-owner-motion**: motionWalk: locator.click: Timeout 4000ms exceeded.

**50 different findings** (98 sightings): overlap 16, too-many-choices 1, cut-text 5, same-action-twice 2, empty-fold 5, two-accents 1, english 2, route-buried 3, below-dock 3, under-status-bar 11, tiny-target 1

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone

### R2 two-accents
- button#draft-finish-btn.btn.btn-amber "שמירת הטיול" | button.btn.btn-amber "✓ סיום סידור" — trip-owner-strip/f2

### R10 tiny-target
- button.item-del "✕" 17×19 — swipe-drag-textbefore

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
- span.mt-when "29 בדצמ׳ – 3 בינו׳ 2027 · 6 ימים" — lands and 4 more scenes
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
- button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ h3.dv-land-head "🇱🇦 לאוס 3 ימים" — lands/open-day
- button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ button.dv-stay-btn "יום אחד יותר בלאוס" — lands/open-day
- a.btn.btn-amber "טיול חדש" ⟷ h3.dv-land-head "🇱🇦 לאוס 3 ימים" — lands/open-day
- a.btn.btn-ghost "הטיולים שלי" ⟷ h3.dv-land-head "🇱🇦 לאוס 3 ימים" — lands/open-day
- a.btn.btn-ghost "הטיולים שלי" ⟷ button.dv-stay-btn "יום אחד פחות בלאוס" — lands/open-day
- … 1 more in report.json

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
- trace: /api/trips/code/861732 200 done 12715ms (headers 12711ms)
- trace: /api/trips/code/861732/photos 200 done 12744ms (headers 12741ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## chat-open-twice `/`
- trace: /api/trips/code/469795 200 done 10904ms (headers 10901ms)
- trace: /api/trips/code/469795/photos 200 done 11088ms (headers 11087ms)
- trace: /api/trips/code/469795 200 done 19462ms (headers 19454ms)
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 592ms (headers 582ms)
- trace: /api/trips/code/731502/photos 200 done 2012ms (headers 2000ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-pressed-twice `/plan`
- console: Failed to load resource: net::ERR_FAILED
- trace: /api/trips/code/656714 200 done 37317ms (headers 37297ms)
- trace: /api/trips/code/656714/photos 200 done 37552ms (headers 37542ms)
- trace: shot pressed: page.screenshot: Timeout 30000ms exceeded.
- trace: /api/trips/code/656714 200 done 62255ms (headers 62255ms)
- shots: plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/751740`
- trace: /api/trips/code/751740 200 done 721ms (headers 715ms)
- trace: /api/trips/code/751740/photos 200 done 1006ms (headers 993ms)
- trace: /api/trips/code/751740 200 done 9094ms (headers 9091ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/751740`
- trace: /api/trips/code/751740 200 done 598ms (headers 598ms)
- trace: /api/trips/code/751740/photos 200 done 2665ms (headers 2663ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/751740`
- trace: /api/trips/code/751740 200 done 958ms (headers 958ms)
- trace: /api/trips/code/751740/photos 200 done 1446ms (headers 1408ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/751740`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/751740 200 done 645ms (headers 642ms)
- trace: /api/trips/code/751740/photos 200 done 2893ms (headers 2887ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/751740`
- trace: /api/trips/code/751740 200 done 1282ms (headers 1277ms)
- trace: /api/trips/code/751740/photos 200 done 4999ms (headers 4995ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/751740`
- trace: /api/trips/code/751740 200 done 633ms (headers 623ms)
- trace: /api/trips/code/751740/photos 200 done 940ms (headers 932ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/751740`
- trace: /api/trips/code/751740/photos 200 done 815ms (headers 815ms)
- trace: /api/trips/code/751740 200 done 1324ms (headers 1320ms)
- trace: /api/trips/code/751740/photos 200 done 27200ms (headers 27199ms)
- trace: /api/trips/code/751740 200 done 29013ms (headers 29013ms)
- trace: files POST 200 {"id":70,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/751740/photos 200 done 39341ms (headers 39340ms)
- trace: /api/trips/code/751740 200 done 41159ms (headers 41154ms)
- trace: /api/trips/code/751740 200 done 62955ms (headers 62949ms)
- trace: /api/trips/code/751740/photos 200 done 63220ms (headers 63219ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/751740`
- trace: /api/trips/code/751740 200 done 664ms (headers 663ms)
- trace: /api/trips/code/751740/photos 200 done 906ms (headers 906ms)
- trace: /api/trips/code/751740 200 done 11043ms (headers 11040ms)
- trace: /api/trips/code/751740/photos 200 done 11206ms (headers 11206ms)
- trace: /api/trips/code/751740 200 done 30561ms (headers 30560ms)
- trace: /api/trips/code/751740 200 done 35753ms (headers 35751ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/489534 200 done 4663ms (headers 4661ms)
- trace: /api/trips/code/489534/photos 200 done 6549ms (headers 6509ms)
- trace: /api/trips/code/489534 200 done 13505ms (headers 13490ms)
- trace: /api/trips/code/709823 200 done 43206ms (headers 43206ms)
- trace: /api/trips/code/709823/photos 200 done 46333ms (headers 45005ms)
- trace: /api/trips/code/709823 200 done 52494ms (headers 52492ms)
- trace: /api/trips/code/709823 200 done 65170ms (headers 65167ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/311483 200 done 3949ms (headers 3945ms)
- trace: /api/trips/code/311483/photos 200 done 4508ms (headers 4503ms)
- trace: /api/trips/code/311483 200 done 16930ms (headers 16930ms)
- trace: /api/trips/code/311483 200 done 49401ms (headers 49401ms)
- trace: /api/trips/code/311483 200 done 58471ms (headers 58470ms)
- trace: /api/trips/code/311483 200 done 65260ms (headers 65258ms)
- trace: /api/trips/code/311483 200 done 76915ms (headers 76915ms)
- trace: /api/trips/code/994521 200 done 144831ms (headers 144829ms)
- trace: /api/trips/code/994521/photos 200 done 144923ms (headers 144919ms)
- trace: /api/trips/code/994521 200 done 154414ms (headers 154406ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/751740`
- trace: /api/trips/code/751740 200 done 605ms (headers 604ms)
- trace: /api/trips/code/751740/photos 200 done 842ms (headers 840ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/751740`
- trace: /api/trips/code/751740 200 done 696ms (headers 651ms)
- trace: /api/trips/code/751740/photos 200 done 814ms (headers 808ms)
- trace: /api/trips/code/751740 200 done 125251ms (headers 125248ms)
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg

## trip-owner-strip `/trip/751740`
- trace: /api/trips/code/751740/photos 200 done 845ms (headers 845ms)
- trace: /api/trips/code/751740 200 done 1231ms (headers 1230ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/751740`
- trace: /api/trips/code/751740/photos 200 done 1325ms (headers 1324ms)
- trace: /api/trips/code/751740 200 done 1804ms (headers 1804ms)
- trace: /api/trips/code/751740 200 done 25608ms (headers 25604ms)
- trace: /api/trips/code/751740 200 done 35822ms (headers 35819ms)
- trace: /api/trips/code/751740 200 done 48789ms (headers 48787ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/716231 200 done 5771ms (headers 5770ms)
- trace: /api/trips/code/716231/photos 200 done 6080ms (headers 6080ms)
- trace: /api/trips/code/716231 200 done 13393ms (headers 13386ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/751740`
- trace: /api/trips/code/751740/photos 200 done 748ms (headers 747ms)
- trace: /api/trips/code/751740 200 done 1233ms (headers 1232ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/751740`
- trace: /api/trips/code/751740/photos 200 done 1427ms (headers 1423ms)
- trace: /api/trips/code/751740 200 done 1715ms (headers 1715ms)
- shots: trip-owner-toggle--toggle-tap-max-10ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/751740`
- trace: /api/trips/code/751740/photos 200 done 1327ms (headers 1326ms)
- trace: /api/trips/code/751740 200 done 1732ms (headers 1727ms)
- trace: /api/trips/code/751740/photos 200 done 113611ms (headers 113610ms)
- trace: /api/trips/code/751740 200 done 114097ms (headers 114093ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/751740`
- trace: /api/trips/code/751740/photos 200 done 897ms (headers 897ms)
- trace: /api/trips/code/751740 200 done 1402ms (headers 1402ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 617ms (headers 612ms)
- trace: /api/trips/code/590346/photos 200 done 1847ms (headers 1846ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/751740`
- trace: /api/trips/code/751740 200 done 1294ms (headers 1288ms)
- trace: /api/trips/code/751740/photos 200 done 2960ms (headers 2949ms)
- trace: /api/trips/code/751740/photos 200 done 12654ms (headers 12602ms)
- trace: /api/trips/code/751740 200 done 12954ms (headers 12949ms)
- trace: shot first-screen: page.screenshot: Timeout 30000ms exceeded.
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/653028 200 done 6717ms (headers 6716ms)
- trace: /api/trips/code/653028/photos 200 done 8167ms (headers 8147ms)
- trace: /api/trips/code/415215 200 done 30790ms (headers 30784ms)
- trace: /api/trips/code/415215/photos 200 done 34010ms (headers 32760ms)
- trace: /api/trips/code/663605 200 done 58755ms (headers 58755ms)
- trace: /api/trips/code/663605/photos 200 done 61776ms (headers 60748ms)
- trace: /api/trips/code/663605 200 done 70663ms (headers 70645ms)
- trace: /api/trips/code/669667/photos 200 done 88426ms (headers 88424ms)
- trace: /api/trips/code/669667 200 done 88812ms (headers 88811ms)
- trace: /api/trips/code/669667 200 done 102988ms (headers 102987ms)
- trace: /api/trips/code/496110 200 done 157528ms (headers 157526ms)
- trace: /api/trips/code/496110/photos 200 done 160089ms (headers 158963ms)
- trace: /api/trips/code/496110 200 done 165536ms (headers 165531ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/751740`
- trace: /api/trips/code/751740 200 done 1209ms (headers 1197ms)
- trace: /api/trips/code/751740/photos 200 done 3164ms (headers 3163ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/751740`
- trace: /api/trips/code/751740 200 done 1893ms (headers 1843ms)
- trace: /api/trips/code/751740/photos 200 done 4439ms (headers 4425ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/751740`
- trace: /api/trips/code/751740/photos 200 done 1427ms (headers 1425ms)
- trace: /api/trips/code/751740 200 done 1831ms (headers 1829ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/751740#recs`
- trace: /api/trips/code/751740/photos 200 done 1473ms (headers 1473ms)
- trace: /api/trips/code/751740 200 done 1861ms (headers 1859ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1251ms (headers 1249ms)
- trace: /api/trips/code/590346/photos 200 done 3106ms (headers 3100ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 814ms (headers 811ms)
- trace: /api/trips/code/590346 200 done 1353ms (headers 1352ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 1136ms (headers 1132ms)
- trace: /api/trips/code/590346/photos 200 done 3282ms (headers 3281ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/751740`
- trace: /api/trips/code/751740 200 done 923ms (headers 923ms)
- trace: /api/trips/code/751740/photos 200 done 1202ms (headers 1196ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/751740`
- trace: /api/trips/code/751740 200 done 569ms (headers 568ms)
- trace: /api/trips/code/751740/photos 200 done 862ms (headers 862ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/751740`
- trace: /api/trips/code/751740 200 done 613ms (headers 610ms)
- trace: /api/trips/code/751740/photos 200 done 2380ms (headers 2367ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/751740`
- trace: /api/trips/code/751740 200 done 1694ms (headers 1682ms)
- trace: /api/trips/code/751740/photos 200 done 3535ms (headers 3526ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/751740?ask=flag`
- trace: /api/trips/code/751740 200 done 1339ms (headers 1339ms)
- trace: /api/trips/code/751740/photos 200 done 3316ms (headers 3303ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/751740?ask=ear`
- trace: /api/trips/code/751740 200 done 1381ms (headers 1376ms)
- trace: /api/trips/code/751740/photos 200 done 3423ms (headers 3411ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/751740?ask=tail`
- trace: /api/trips/code/751740 200 done 1430ms (headers 1430ms)
- trace: /api/trips/code/751740/photos 200 done 3814ms (headers 3808ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/751740?ask=old`
- trace: /api/trips/code/751740 200 done 1284ms (headers 1280ms)
- trace: /api/trips/code/751740/photos 200 done 3220ms (headers 3213ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/751740`
- trace: /api/trips/code/751740 200 done 1318ms (headers 1311ms)
- trace: /api/trips/code/751740/photos 200 done 3143ms (headers 3133ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/751740`
- trace: /api/trips/code/751740/photos 200 done 1411ms (headers 1410ms)
- trace: /api/trips/code/751740 200 done 1952ms (headers 1924ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/751740`
- trace: /api/trips/code/751740 200 done 1319ms (headers 1312ms)
- trace: /api/trips/code/751740/photos 200 done 3062ms (headers 3047ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
