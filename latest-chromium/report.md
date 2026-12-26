# QA walk · 2026-12-26 06:21 UTC

site https://tripmaker.co.il · engine chromium · owner trip 744523 (deleted after)

## ✗ 1 failed steps
- **trip-owner-motion**: motionWalk: locator.click: Timeout 4000ms exceeded.

**43 different findings** (92 sightings): overlap 10, too-many-choices 1, cut-text 5, same-action-twice 2, empty-fold 4, two-accents 1, english 2, route-buried 3, mixed-row 1, below-dock 3, under-status-bar 11

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone

### R2 two-accents
- button#draft-finish-btn.btn.btn-amber "שמירת הטיול" | button.btn.btn-amber "✓ סיום סידור" — trip-owner-strip/f2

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

### R4 empty-fold
- only 30% of the first screen has content — lands/map-day and 2 more scenes
- only 25% of the first screen has content — lands/map and 1 more scenes
- only 35% of the first screen has content — web-map/map
- only 15% of the first screen has content — map-odd/empty

### R12 cut-text
- span.mt-when "27 בדצמ׳ – 1 בינו׳ 2027 · 6 ימים" — lands and 4 more scenes
- span.mt-title "רומא בארבעה ימים" — lands and 2 more scenes
- b "רומא בארבעה ימים" — trip-owner-ready and 2 more scenes
- span.ms-title "נחיתה ברומא ← ערב בטרסטוורה" — trip-owner-map/all-days
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days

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
- button.item-del "✕" top 42 < 59 — web-trip/scroll02
- a.sc-map "מפה" top 18 < 59 — web-trip/scroll03 and 1 more scenes
- button.item-del "✕" top -39 < 59 — web-trip/scroll03 and 1 more scenes
- button.tt-head "לפני הטיול" top 6 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 6 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 56 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 56 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 56 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 51 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top 10 < 59 — ask-flag/bubble and 1 more scenes
- a.sc-map "מפה" top -23 < 59 — ask-ear/bubble and 1 more scenes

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
- trace: /api/trips/code/694488 200 done 14141ms (headers 14140ms)
- trace: /api/trips/code/694488 200 done 18070ms (headers 18070ms)
- trace: /api/trips/code/694488/photos 200 done 21661ms (headers 19947ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 624ms (headers 606ms)
- trace: /api/trips/code/731502/photos 200 done 859ms (headers 854ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/744523`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/744523 200 done 644ms (headers 643ms)
- trace: /api/trips/code/744523/photos 200 done 931ms (headers 931ms)
- trace: /api/trips/code/744523 200 done 10094ms (headers 10094ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/744523`
- trace: /api/trips/code/744523 200 done 553ms (headers 549ms)
- trace: /api/trips/code/744523/photos 200 done 951ms (headers 946ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/744523`
- trace: /api/trips/code/744523/photos 200 done 1327ms (headers 1323ms)
- trace: /api/trips/code/744523 200 done 2383ms (headers 2380ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/744523`
- trace: /api/trips/code/744523 200 done 674ms (headers 672ms)
- trace: /api/trips/code/744523/photos 200 done 1100ms (headers 1093ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/744523`
- trace: /api/trips/code/744523 200 done 1334ms (headers 1326ms)
- trace: /api/trips/code/744523/photos 200 done 5033ms (headers 5031ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/744523`
- trace: /api/trips/code/744523/photos 200 done 1307ms (headers 1306ms)
- trace: /api/trips/code/744523 200 done 2483ms (headers 2482ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/744523`
- trace: /api/trips/code/744523 200 done 1140ms (headers 1119ms)
- trace: /api/trips/code/744523/photos 200 done 1856ms (headers 1853ms)
- trace: /api/trips/code/744523/photos 200 done 26908ms (headers 26906ms)
- trace: /api/trips/code/744523 200 done 28827ms (headers 28822ms)
- trace: files POST 200 {"id":53,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/744523/photos 200 done 40417ms (headers 40415ms)
- trace: /api/trips/code/744523 200 done 42164ms (headers 42161ms)
- trace: /api/trips/code/744523 200 done 61075ms (headers 61073ms)
- trace: /api/trips/code/744523/photos 200 done 61275ms (headers 61274ms)
- trace: files GET 200 
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/744523`
- trace: /api/trips/code/744523 200 done 643ms (headers 641ms)
- trace: /api/trips/code/744523/photos 200 done 3012ms (headers 3002ms)
- trace: /api/trips/code/744523 200 done 17608ms (headers 17604ms)
- trace: /api/trips/code/744523/photos 200 done 18086ms (headers 18083ms)
- trace: /api/trips/code/744523 200 done 40769ms (headers 40767ms)
- trace: /api/trips/code/744523 200 done 44903ms (headers 44902ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/834882 200 done 4652ms (headers 4650ms)
- trace: /api/trips/code/834882/photos 200 done 5213ms (headers 5210ms)
- trace: /api/trips/code/834882 200 done 15071ms (headers 15071ms)
- trace: /api/trips/code/836789 200 done 41282ms (headers 41278ms)
- trace: /api/trips/code/836789/photos 200 done 41520ms (headers 41515ms)
- trace: /api/trips/code/836789 200 done 50273ms (headers 50269ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/149960 200 done 4311ms (headers 4301ms)
- trace: /api/trips/code/149960/photos 200 done 4871ms (headers 4867ms)
- trace: /api/trips/code/149960 200 done 19868ms (headers 19867ms)
- trace: /api/trips/code/149960 200 done 51305ms (headers 51304ms)
- trace: /api/trips/code/149960 200 done 60938ms (headers 60937ms)
- trace: /api/trips/code/149960 200 done 67797ms (headers 67795ms)
- trace: /api/trips/code/149960 200 done 79839ms (headers 79838ms)
- trace: /api/trips/code/495834 200 done 149027ms (headers 149023ms)
- trace: /api/trips/code/495834/photos 200 done 149880ms (headers 149880ms)
- trace: /api/trips/code/495834 200 done 157496ms (headers 157491ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/744523`
- trace: /api/trips/code/744523 200 done 662ms (headers 639ms)
- trace: /api/trips/code/744523/photos 200 done 777ms (headers 776ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/744523`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/744523/photos 200 done 1404ms (headers 1403ms)
- trace: /api/trips/code/744523 200 done 1881ms (headers 1881ms)
- trace: /api/trips/code/744523 200 done 131594ms (headers 131593ms)
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--pulled.jpg, trip-owner-motion--pull-let-go-90ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg

## trip-owner-strip `/trip/744523`
- trace: /api/trips/code/744523/photos 200 done 904ms (headers 902ms)
- trace: /api/trips/code/744523 200 done 1278ms (headers 1277ms)
- trace: /api/trips/code/744523 200 done 34384ms (headers 34383ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/744523`
- trace: /api/trips/code/744523/photos 200 done 1295ms (headers 1294ms)
- trace: /api/trips/code/744523 200 done 1683ms (headers 1683ms)
- trace: /api/trips/code/744523 200 done 27624ms (headers 27621ms)
- trace: /api/trips/code/744523 200 done 34753ms (headers 34748ms)
- trace: /api/trips/code/744523 200 done 48275ms (headers 48274ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/391802 200 done 6189ms (headers 6186ms)
- trace: /api/trips/code/391802/photos 200 done 6655ms (headers 6654ms)
- trace: /api/trips/code/391802 200 done 15801ms (headers 15796ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/744523`
- trace: /api/trips/code/744523/photos 200 done 1493ms (headers 1493ms)
- trace: /api/trips/code/744523 200 done 1703ms (headers 1703ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/744523`
- trace: /api/trips/code/744523 200 done 568ms (headers 568ms)
- trace: /api/trips/code/744523/photos 200 done 907ms (headers 878ms)
- shots: trip-owner-toggle--toggle-tap-max-5ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/744523`
- trace: /api/trips/code/744523/photos 200 done 1441ms (headers 1440ms)
- trace: /api/trips/code/744523 200 done 1927ms (headers 1927ms)
- trace: /api/trips/code/744523 200 done 105579ms (headers 105576ms)
- trace: /api/trips/code/744523/photos 200 done 106252ms (headers 106238ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/744523`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/744523 200 done 798ms (headers 797ms)
- trace: /api/trips/code/744523/photos 200 done 1070ms (headers 1068ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 679ms (headers 675ms)
- trace: /api/trips/code/590346/photos 200 done 2382ms (headers 2375ms)
- trace: /api/trips/code/590346 200 done 6192ms (headers 6133ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/744523`
- trace: /api/trips/code/744523/photos 200 done 1630ms (headers 1626ms)
- trace: /api/trips/code/744523 200 done 2011ms (headers 2008ms)
- trace: /api/trips/code/744523 200 done 16568ms (headers 16568ms)
- trace: /api/trips/code/744523/photos 200 done 16757ms (headers 16756ms)
- trace: shot first-screen: page.screenshot: Timeout 30000ms exceeded.
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/344296 200 done 6450ms (headers 6450ms)
- trace: /api/trips/code/344296/photos 200 done 7027ms (headers 7024ms)
- trace: /api/trips/code/244974 200 done 36552ms (headers 36552ms)
- trace: /api/trips/code/244974/photos 200 done 36617ms (headers 36613ms)
- trace: /api/trips/code/176535 200 done 68326ms (headers 68317ms)
- trace: /api/trips/code/176535/photos 200 done 70829ms (headers 70018ms)
- trace: /api/trips/code/176535 200 done 80020ms (headers 80018ms)
- trace: /api/trips/code/818691 200 done 95670ms (headers 95668ms)
- trace: /api/trips/code/818691/photos 200 done 98713ms (headers 97534ms)
- trace: /api/trips/code/818691 200 done 111240ms (headers 111240ms)
- trace: /api/trips/code/989954 200 done 152053ms (headers 152053ms)
- trace: /api/trips/code/989954/photos 200 done 154730ms (headers 153666ms)
- trace: /api/trips/code/989954 200 done 160838ms (headers 160833ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--four-views-360.jpg, map-odd--four-views-320.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/744523`
- trace: /api/trips/code/744523 200 done 1175ms (headers 1171ms)
- trace: /api/trips/code/744523/photos 200 done 3457ms (headers 3444ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/744523`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/744523 200 done 1557ms (headers 1555ms)
- trace: /api/trips/code/744523/photos 200 done 2318ms (headers 2317ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/744523`
- trace: /api/trips/code/744523 200 done 1276ms (headers 1276ms)
- trace: /api/trips/code/744523/photos 200 done 1954ms (headers 1951ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/744523#recs`
- trace: /api/trips/code/744523 200 done 1259ms (headers 1258ms)
- trace: /api/trips/code/744523/photos 200 done 3864ms (headers 3826ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 566ms (headers 566ms)
- trace: /api/trips/code/590346/photos 200 done 2435ms (headers 2434ms)
- trace: /api/trips/code/590346 200 done 8029ms (headers 8028ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1055ms (headers 1055ms)
- trace: /api/trips/code/590346 200 done 1255ms (headers 1251ms)
- trace: /api/trips/code/590346 200 done 6909ms (headers 6906ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1277ms (headers 1276ms)
- trace: /api/trips/code/590346 200 done 1675ms (headers 1674ms)
- trace: /api/trips/code/590346 200 done 7341ms (headers 7055ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- shots: app-home--t1500ms.jpg

## app-trip `/trip/744523`
- trace: /api/trips/code/744523 200 done 854ms (headers 854ms)
- trace: /api/trips/code/744523/photos 200 done 1132ms (headers 1128ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- shots: web-home--t1500ms.jpg

## web-trip `/trip/744523`
- trace: /api/trips/code/744523 200 done 687ms (headers 684ms)
- trace: /api/trips/code/744523/photos 200 done 964ms (headers 964ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/744523`
- trace: /api/trips/code/744523 200 done 657ms (headers 657ms)
- trace: /api/trips/code/744523/photos 200 done 895ms (headers 895ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/744523`
- trace: /api/trips/code/744523 200 done 1203ms (headers 1199ms)
- trace: /api/trips/code/744523/photos 200 done 2056ms (headers 2044ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/744523?ask=flag`
- trace: /api/trips/code/744523 200 done 1354ms (headers 1351ms)
- trace: /api/trips/code/744523/photos 200 done 3232ms (headers 3223ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/744523?ask=ear`
- trace: /api/trips/code/744523/photos 200 done 1495ms (headers 1492ms)
- trace: /api/trips/code/744523 200 done 1923ms (headers 1919ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/744523?ask=tail`
- trace: /api/trips/code/744523 200 done 1395ms (headers 1393ms)
- trace: /api/trips/code/744523/photos 200 done 3744ms (headers 3727ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/744523?ask=old`
- trace: /api/trips/code/744523 200 done 1314ms (headers 1313ms)
- trace: /api/trips/code/744523/photos 200 done 3420ms (headers 3412ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/744523`
- console: Failed to load resource: net::ERR_TIMED_OUT
- trace: /api/trips/code/744523 200 done 1220ms (headers 1216ms)
- trace: /api/trips/code/744523/photos 200 done 1886ms (headers 1885ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/744523`
- trace: /api/trips/code/744523 200 done 1312ms (headers 1307ms)
- trace: /api/trips/code/744523/photos 200 done 4011ms (headers 4001ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/744523`
- trace: /api/trips/code/744523 200 done 1285ms (headers 1281ms)
- trace: /api/trips/code/744523/photos 200 done 1990ms (headers 1989ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
