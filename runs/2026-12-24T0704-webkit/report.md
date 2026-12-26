# QA walk · 2026-12-24 06:30 UTC

site https://tripmaker.co.il · engine webkit · owner trip 862344 (deleted after)

## ✗ 2 failed steps
- **trip-owner-rain**: rainDay: no rain line; day chips: ☀️ 14°
- **trip-owner-days**: daysWalk: page.evaluate: Target crashed 

**52 different findings** (92 sightings): overlap 16, english 6, mixed-row 2, cut-text 3, too-many-choices 1, empty-fold 5, route-buried 3, below-dock 3, under-status-bar 12, tiny-target 1

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone and 1 more scenes

### R10 tiny-target
- button.item-del "✕" 17×19 — swipe-drag-textbefore

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit
- button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed — trip-owner-ready/next-tapped and 1 more scenes

### R12 cut-text
- span.cl-notetext "הקולוסיאום, מוזיאוני הוותיקן, גלריית בור" — screens/30-checklist
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.4 screens down — map-wide/first-screen
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R15 below-dock
- 33px of page below the dock, the floor covers 0px of 58 — map-wide/first-screen
- 613px of page below the dock, the floor covers 0px of 639 — map-wide/map
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R4 empty-fold
- only 30% of the first screen has content — lands/map-day and 2 more scenes
- only 25% of the first screen has content — lands/map and 1 more scenes
- only 35% of the first screen has content — web-map/map
- only 32% of the first screen has content — map-wide/first-screen
- only 15% of the first screen has content — map-odd/empty

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/22-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/25-reminders
- span.nb-sum "Sculpture by Gian Lorenzo Bernini": "Sculpture by Gian Lorenzo Bernini" — screens/33-nearby
- span.day-chip.day-hotel "צ'ק-אין · Hotel Gracery Shinjuku": "צ'ק-אין · Hotel Gracery Shinjuku" — trip-owner-ready/first-screen
- span.md-place "Vatican Museums": "Vatican Museums" — trip-owner-map/stop

### R15 under-status-bar
- a.sc-map "מפה" top 52 < 59 — web-trip/scroll02
- button.item-del "✕" top -5 < 59 — web-trip/scroll02
- a.sc-map "מפה" top 20 < 59 — web-trip/scroll03 and 1 more scenes
- button.item-del "✕" top -37 < 59 — web-trip/scroll03 and 1 more scenes
- button.tt-head "לפני הטיול" top 5 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 5 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 55 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 55 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 55 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 52 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top 23 < 59 — ask-flag/bubble and 3 more scenes
- button.item-del "✕" top -34 < 59 — ask-flag/bubble and 3 more scenes

### R2 overlap
- a.my-next "30 ימים ליציאה הטיול הבא · בתכנון רומא ב" ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים" — screens and 1 more scenes
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#recs-btn.action-btn.tab-btn "המלצות" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- a.my-next "🧭 120 ימים ליציאה הטיול הבא · בתכנון טי" ⟷ button.mt-more.mn-more "פעולות לטיול שחיכה" — long-away/my
- a.my-next "🧭 1 יום ליציאה הטיול הבא · בתכנון בדיקת" ⟷ button.mt-more.mn-more "פעולות לבדיקת מזג אוויר" — lands and 4 more scenes
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.dv-stay-btn "יום אחד פחות בוייטנאם" — lands/scrolled-day4
- button#recs-btn.action-btn.tab-btn "תכנון" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.dv-stay-btn "יום אחד יותר בוייטנאם" — lands/scrolled-day4
- … 1 more in report.json

## screens `/my`
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/911435 200 done 12302ms (headers 12302ms)
- trace: /api/trips/code/277189 200 done 12571ms (headers 12570ms)
- trace: /api/trips/code/549956 200 done 12861ms (headers 12858ms)
- trace: /api/trips/code/549956/photos 200 done 36184ms (headers 36183ms)
- trace: /api/trips/code/549956 200 done 36631ms (headers 36631ms)
- trace: /api/trips/code/384381 200 done 46458ms (headers 46458ms)
- trace: /api/trips/code/384381/photos 200 done 46632ms (headers 46632ms)
- trace: /api/trips/code/384381 200 done 55234ms (headers 55234ms)
- trace: /api/trips/code/549956 200 done 56198ms (headers 56198ms)
- trace: /api/trips/code/549956/photos 200 done 56750ms (headers 56749ms)
- trace: /api/trips/code/549956 200 done 70830ms (headers 70830ms)
- trace: /api/trips/code/549956/photos 200 done 70946ms (headers 70946ms)
- trace: /api/trips/code/549956 200 done 84392ms (headers 84392ms)
- trace: /api/trips/code/549956/photos 200 done 84652ms (headers 84652ms)
- trace: /api/trips/code/549956 200 done 97862ms (headers 97862ms)
- trace: /api/trips/code/549956/photos 200 done 98056ms (headers 98056ms)
- trace: /api/trips/code/549956 200 done 112776ms (headers 112776ms)
- trace: /api/trips/code/549956/photos 200 done 112951ms (headers 112951ms)
- trace: /api/trips/code/549956 200 done 132932ms (headers 132931ms)
- trace: /api/trips/code/549956/photos 200 done 133069ms (headers 133068ms)
- trace: /api/trips/code/549956 200 done 145779ms (headers 145777ms)
- trace: /api/trips/code/549956/photos 200 done 145931ms (headers 145930ms)
- trace: /api/trips/code/549956 200 done 158928ms (headers 158928ms)
- trace: /api/trips/code/549956/photos 200 done 159154ms (headers 159154ms)
- trace: /api/trips/code/549956 200 done 175666ms (headers 175665ms)
- trace: /api/trips/code/549956/photos 200 done 175901ms (headers 175879ms)
- trace: /api/trips/code/549956/photos 200 done 186133ms (headers 186133ms)
- trace: /api/trips/code/549956 200 done 186638ms (headers 186638ms)
- trace: /api/trips/code/549956/photos 200 done 198113ms (headers 198113ms)
- trace: /api/trips/code/549956 200 done 198578ms (headers 198578ms)
- trace: /api/trips/code/549956/photos 200 done 209308ms (headers 209308ms)
- trace: /api/trips/code/549956 200 done 209799ms (headers 209799ms)
- trace: /api/trips/code/549956 200 done 216062ms (headers 216061ms)
- trace: /api/trips/code/549956/photos 200 done 216255ms (headers 216249ms)
- trace: /api/trips/code/549956 200 done 222293ms (headers 222292ms)
- trace: /api/trips/code/549956/photos 200 done 222573ms (headers 222573ms)
- trace: /api/trips/code/549956 200 done 228972ms (headers 228971ms)
- trace: /api/trips/code/549956/photos 200 done 229150ms (headers 229149ms)
- trace: /api/trips/code/549956 200 done 241325ms (headers 241325ms)
- trace: /api/trips/code/549956/photos 200 done 241516ms (headers 241516ms)
- trace: /api/trips/code/549956 200 done 247414ms (headers 247413ms)
- trace: /api/trips/code/549956/photos 200 done 247592ms (headers 247592ms)
- trace: /api/trips/code/549956 200 done 261320ms (headers 261319ms)
- trace: /api/trips/code/549956/photos 200 done 261536ms (headers 261536ms)
- trace: /api/trips/code/549956 200 done 267887ms (headers 267885ms)
- trace: /api/trips/code/549956/photos 200 done 268076ms (headers 268076ms)
- trace: /api/trips/code/277189 200 done 274854ms (headers 274854ms)
- trace: /api/trips/code/277189/photos 200 done 275012ms (headers 275012ms)
- trace: /api/trips/code/277189 200 done 281627ms (headers 281626ms)
- trace: /api/trips/code/911435 200 done 284955ms (headers 284951ms)
- trace: /api/trips/code/911435/photos 200 done 285771ms (headers 285771ms)
- trace: /api/trips/code/277189 200 done 294845ms (headers 294844ms)
- trace: /api/trips/code/277189/photos 200 done 295018ms (headers 295018ms)
- trace: /api/trips/code/549956 200 done 310484ms (headers 310479ms)
- trace: /api/trips/code/549956/photos 200 done 310750ms (headers 310749ms)
- trace: /api/trips/code/549956 200 done 324928ms (headers 324928ms)
- trace: /api/trips/code/549956/photos 200 done 325823ms (headers 325823ms)
- trace: /api/trips/code/549956 200 done 335625ms (headers 335625ms)
- trace: /api/trips/code/549956/photos 200 done 335764ms (headers 335764ms)
- trace: /api/trips/code/549956 200 done 352655ms (headers 352654ms)
- trace: /api/trips/code/549956/photos 200 done 353740ms (headers 353727ms)
- trace: /api/trips/code/549956 200 done 359561ms (headers 359560ms)
- trace: /api/trips/code/549956/photos 200 done 360338ms (headers 360337ms)
- trace: /api/trips/code/590346 200 done 381159ms (headers 381159ms)
- trace: /api/trips/code/590346/photos 200 done 381779ms (headers 381779ms)
- trace: /api/trips/code/590346 200 done 385113ms (headers 385113ms)
- shots: screens--01-home.jpg, screens--02-plan.jpg, screens--03-my-trips.jpg, screens--04-my-trip-menu.jpg, screens--05-trip-top.jpg, screens--06-trip-draft.jpg, screens--07-trip-day.jpg, screens--08-trip-all-days.jpg, screens--09-trip-ready-open.jpg, screens--10-stop.jpg, screens--11-stop-edit.jpg, screens--12-flight.jpg, screens--13-add-stop.jpg, screens--14-add-stop-by-hand.jpg, screens--15-trip-menu.jpg, screens--16-who-is-in.jpg, screens--17-dates.jpg, screens--18-tzafi.jpg, screens--19-friends.jpg, screens--20-money.jpg, screens--21-money-add.jpg, screens--22-hotels.jpg, screens--23-hotel-form.jpg, screens--24-transport.jpg, screens--25-reminders.jpg, screens--26-reminders-offers.jpg, screens--27-reminders-empty.jpg, screens--28-reminder-form.jpg, screens--29-reminder.jpg, screens--30-checklist.jpg, screens--31-checklist-edit.jpg, screens--32-documents.jpg, screens--33-nearby.jpg, screens--34-where-to-fly.jpg, screens--35-guide.jpg, screens--36-someone-elses-trip.jpg

## home `/`
- shots: home--t300ms.jpg, home--t900ms.jpg, home--t2000ms.jpg, home--full.jpg

## asks-ai `/`
- console: Failed to load resource: the server responded with a status of 428 (Unknown Error)
- request: 428 /api/ai/plan-chat-read
- request: 428 /api/ai/resolve-trip-prompt
- shots: asks-ai--question.jpg

## asks-leave `/`
- shots: asks-leave--settings.jpg, asks-leave--confirm.jpg, asks-leave--after.jpg

## long-away `/`
- console: pageerror: /tripmaker.co.il/api/trips/code/462980 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.9&longitude=12.49&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: Failed to load resource: the server responded with a status of 401 (Unauthorized)
- request: 401 /api/auth/back
- trace: /api/trips/code/462980 200 done 10835ms (headers 10834ms)
- trace: /api/trips/code/462980/photos 200 done 11379ms (headers 11379ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 1292ms (headers 1291ms)
- trace: /api/trips/code/731502/photos 200 done 1579ms (headers 1579ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/862344`
- trace: /api/trips/code/862344 200 done 1569ms (headers 1569ms)
- trace: /api/trips/code/862344/photos 200 done 2872ms (headers 2872ms)
- trace: /api/trips/code/862344 200 done 8295ms (headers 8295ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/862344`
- trace: /api/trips/code/862344 200 done 792ms (headers 792ms)
- trace: /api/trips/code/862344/photos 200 done 1180ms (headers 1180ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/862344`
- trace: /api/trips/code/862344/photos 200 done 1904ms (headers 1903ms)
- trace: /api/trips/code/862344 200 done 1921ms (headers 1920ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/862344`
- trace: /api/trips/code/862344 200 done 1569ms (headers 1567ms)
- trace: /api/trips/code/862344/photos 200 done 2714ms (headers 2713ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/862344`
- trace: /api/trips/code/862344 200 done 1679ms (headers 1679ms)
- trace: /api/trips/code/862344/photos 200 done 4932ms (headers 4932ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/862344`
- trace: /api/trips/code/862344 200 done 775ms (headers 775ms)
- trace: /api/trips/code/862344/photos 200 done 1118ms (headers 1118ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/862344`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/862344 200 done 857ms (headers 853ms)
- trace: /api/trips/code/862344/photos 200 done 1153ms (headers 1153ms)
- trace: /api/trips/code/862344/photos 200 done 24782ms (headers 24780ms)
- trace: /api/trips/code/862344 200 done 27916ms (headers 27916ms)
- trace: files POST 200 {"id":46,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/862344/photos 200 done 32139ms (headers 32138ms)
- trace: /api/trips/code/862344 200 done 34546ms (headers 34546ms)
- trace: /api/trips/code/862344/photos 200 done 41590ms (headers 41589ms)
- trace: /api/trips/code/862344 200 done 42328ms (headers 42328ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/862344`
- trace: /api/trips/code/862344 200 done 880ms (headers 879ms)
- trace: /api/trips/code/862344/photos 200 done 1178ms (headers 1178ms)
- trace: /api/trips/code/862344 200 done 16654ms (headers 16654ms)
- trace: /api/trips/code/862344/photos 200 done 17419ms (headers 17419ms)
- shots: trip-owner-rain--no-line.jpg

## weather-towns `/my`
- trace: /api/trips/code/911435 200 done 2364ms (headers 2363ms)
- trace: /api/trips/code/277189 200 done 2634ms (headers 2634ms)
- trace: /api/trips/code/549956 200 done 2899ms (headers 2899ms)
- trace: /api/trips/code/332145 200 done 4936ms (headers 4936ms)
- trace: /api/trips/code/332145/photos 200 done 6092ms (headers 6092ms)
- trace: /api/trips/code/332145 200 done 12066ms (headers 12066ms)
- trace: /api/trips/code/243168 200 done 31863ms (headers 31862ms)
- trace: /api/trips/code/243168/photos 200 done 32391ms (headers 32390ms)
- trace: /api/trips/code/243168 200 done 39264ms (headers 39263ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=13.7999&longitude=100.5506&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=18.787&longitude=98.9866&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=19.8903&longitude=102.137&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=21.0293&longitude=105.8355&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=17.9706&longitude=102.6187&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.9139&longitude=108.3405&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.49&longitude=101.41&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/911435 200 done 2745ms (headers 2745ms)
- trace: /api/trips/code/277189 200 done 3005ms (headers 3004ms)
- trace: /api/trips/code/549956 200 done 3260ms (headers 3260ms)
- trace: /api/trips/code/688662 200 done 6953ms (headers 6953ms)
- trace: /api/trips/code/688662/photos 200 done 7050ms (headers 7050ms)
- trace: /api/trips/code/688662 200 done 14938ms (headers 14937ms)
- trace: /api/trips/code/688662 200 done 41599ms (headers 41599ms)
- trace: /api/trips/code/688662 200 done 50703ms (headers 50698ms)
- trace: /api/trips/code/688662 200 done 55644ms (headers 55643ms)
- trace: /api/trips/code/688662 200 done 66941ms (headers 66940ms)
- trace: /api/trips/code/864057 200 done 121410ms (headers 121406ms)
- trace: /api/trips/code/864057/photos 200 done 122611ms (headers 122611ms)
- trace: /api/trips/code/864057 200 done 129027ms (headers 129027ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/862344`
- trace: /api/trips/code/862344 200 done 952ms (headers 951ms)
- trace: /api/trips/code/862344/photos 200 done 1006ms (headers 1006ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/862344`
- trace: /api/trips/code/862344 200 done 1478ms (headers 1475ms)
- trace: /api/trips/code/862344/photos 200 done 2331ms (headers 2331ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/862344`
- trace: /api/trips/code/862344 200 done 1168ms (headers 1167ms)
- trace: /api/trips/code/862344/photos 200 done 2354ms (headers 2353ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/862344`
- trace: /api/trips/code/862344 200 done 1400ms (headers 1400ms)
- trace: /api/trips/code/862344/photos 200 done 1761ms (headers 1761ms)
- trace: shot title-typed: page.screenshot: Timeout 30000ms exceeded.
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/911435 200 done 2490ms (headers 2490ms)
- trace: /api/trips/code/277189 200 done 2774ms (headers 2774ms)
- trace: /api/trips/code/549956 200 done 3047ms (headers 3047ms)
- trace: /api/trips/code/221566 200 done 5461ms (headers 5461ms)
- trace: /api/trips/code/221566/photos 200 done 6630ms (headers 6630ms)
- trace: /api/trips/code/221566 200 done 13155ms (headers 13155ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/862344`
- trace: /api/trips/code/862344 200 done 766ms (headers 766ms)
- trace: /api/trips/code/862344/photos 200 done 1065ms (headers 1064ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/862344`
- trace: /api/trips/code/862344 200 done 1431ms (headers 1431ms)
- trace: /api/trips/code/862344/photos 200 done 1972ms (headers 1972ms)
- shots: trip-owner-toggle--toggle-tap-max-9ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/862344`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/862344 200 done 2508ms (headers 2508ms)
- trace: /api/trips/code/862344/photos 200 done 3664ms (headers 3663ms)
- trace: /api/trips/code/862344 200 done 75595ms (headers 75594ms)
- trace: /api/trips/code/862344/photos 200 done 76004ms (headers 76004ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/862344`
- trace: /api/trips/code/862344 200 done 995ms (headers 994ms)
- trace: /api/trips/code/862344/photos 200 done 1283ms (headers 1283ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1220ms (headers 1220ms)
- trace: /api/trips/code/590346/photos 200 done 1818ms (headers 1817ms)
- trace: /api/trips/code/590346 200 done 7766ms (headers 7766ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/862344`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/862344 200 done 825ms (headers 821ms)
- trace: /api/trips/code/862344/photos 200 done 1118ms (headers 1118ms)
- trace: /api/trips/code/862344 200 done 14711ms (headers 14711ms)
- trace: /api/trips/code/862344/photos 200 done 16325ms (headers 16325ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.9&longitude=12.49&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/911435 200 done 2588ms (headers 2588ms)
- trace: /api/trips/code/277189 200 done 2877ms (headers 2877ms)
- trace: /api/trips/code/549956 200 done 3122ms (headers 3122ms)
- trace: /api/trips/code/196890/photos 200 done 7309ms (headers 7309ms)
- trace: /api/trips/code/196890 200 done 7558ms (headers 7558ms)
- trace: /api/trips/code/196890 200 done 13870ms (headers 13870ms)
- trace: /api/trips/code/857457 200 done 21226ms (headers 21226ms)
- trace: /api/trips/code/857457/photos 200 done 21665ms (headers 21665ms)
- trace: /api/trips/code/857457 200 done 26977ms (headers 26977ms)
- trace: /api/trips/code/554712 200 done 35128ms (headers 35128ms)
- trace: /api/trips/code/554712/photos 200 done 35515ms (headers 35515ms)
- trace: /api/trips/code/554712 200 done 41682ms (headers 41682ms)
- trace: /api/trips/code/917215 200 done 48077ms (headers 48076ms)
- trace: /api/trips/code/917215/photos 200 done 49124ms (headers 49122ms)
- trace: /api/trips/code/917215 200 done 55059ms (headers 55059ms)
- trace: /api/trips/code/164806 200 done 63938ms (headers 63938ms)
- trace: /api/trips/code/164806/photos 200 done 64912ms (headers 64912ms)
- trace: /api/trips/code/164806 200 done 68418ms (headers 68417ms)
- trace: /api/trips/code/164806 200 done 70499ms (headers 70499ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/862344`
- trace: /api/trips/code/862344 200 done 1574ms (headers 1574ms)
- trace: /api/trips/code/862344/photos 200 done 2574ms (headers 2567ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/862344`
- trace: /api/trips/code/862344 200 done 892ms (headers 892ms)
- trace: /api/trips/code/862344/photos 200 done 1174ms (headers 1173ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/862344`
- trace: /api/trips/code/862344 200 done 730ms (headers 730ms)
- trace: /api/trips/code/862344/photos 200 done 1851ms (headers 1836ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/862344#recs`
- trace: /api/trips/code/862344 200 done 1534ms (headers 1532ms)
- trace: /api/trips/code/862344/photos 200 done 2812ms (headers 2811ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1575ms (headers 1575ms)
- trace: /api/trips/code/590346/photos 200 done 1959ms (headers 1959ms)
- trace: /api/trips/code/590346 200 done 5810ms (headers 5810ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1540ms (headers 1540ms)
- trace: /api/trips/code/590346 200 done 1540ms (headers 1540ms)
- trace: /api/trips/code/590346 200 done 5667ms (headers 5666ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1969ms (headers 1968ms)
- trace: /api/trips/code/590346 200 done 2350ms (headers 2350ms)
- trace: /api/trips/code/590346 200 done 6512ms (headers 6512ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/911435 200 done 2904ms (headers 2904ms)
- trace: /api/trips/code/277189 200 done 3187ms (headers 3183ms)
- trace: /api/trips/code/549956 200 done 3930ms (headers 3928ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/911435 200 done 3001ms (headers 3000ms)
- trace: /api/trips/code/277189 200 done 3269ms (headers 3268ms)
- trace: /api/trips/code/549956 200 done 3557ms (headers 3557ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/862344`
- trace: /api/trips/code/862344 200 done 1029ms (headers 1028ms)
- trace: /api/trips/code/862344/photos 200 done 2064ms (headers 2064ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/911435 200 done 3144ms (headers 3142ms)
- trace: /api/trips/code/277189 200 done 3403ms (headers 3403ms)
- trace: /api/trips/code/549956 200 done 3662ms (headers 3662ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/911435 200 done 2988ms (headers 2988ms)
- trace: /api/trips/code/277189 200 done 3256ms (headers 3253ms)
- trace: /api/trips/code/549956 200 done 3529ms (headers 3526ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/862344`
- trace: /api/trips/code/862344 200 done 902ms (headers 901ms)
- trace: /api/trips/code/862344/photos 200 done 2124ms (headers 2124ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg, web-trip--scroll03.jpg

## web-my `/my`
- trace: /api/trips/code/911435 200 done 2098ms (headers 2097ms)
- trace: /api/trips/code/277189 200 done 2372ms (headers 2368ms)
- trace: /api/trips/code/549956 200 done 2640ms (headers 2640ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/862344`
- trace: /api/trips/code/862344 200 done 963ms (headers 962ms)
- trace: /api/trips/code/862344/photos 200 done 1213ms (headers 1212ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg

## web-glow `/trip/862344`
- trace: /api/trips/code/862344/photos 200 done 1706ms (headers 1705ms)
- trace: /api/trips/code/862344 200 done 2012ms (headers 2012ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/862344?ask=flag`
- trace: /api/trips/code/862344 200 done 756ms (headers 755ms)
- trace: /api/trips/code/862344/photos 200 done 1732ms (headers 1732ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/862344?ask=ear`
- trace: /api/trips/code/862344 200 done 2462ms (headers 2461ms)
- trace: /api/trips/code/862344/photos 200 done 2760ms (headers 2760ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/862344?ask=tail`
- trace: /api/trips/code/862344/photos 200 done 1092ms (headers 1092ms)
- trace: /api/trips/code/862344 200 done 1712ms (headers 1712ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/862344?ask=old`
- trace: /api/trips/code/862344/photos 200 done 1191ms (headers 1188ms)
- trace: /api/trips/code/862344 200 done 1869ms (headers 1869ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/862344`
- trace: /api/trips/code/862344/photos 200 done 1540ms (headers 1540ms)
- trace: /api/trips/code/862344 200 done 2175ms (headers 2175ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/862344`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/862344 200 done 1464ms (headers 1463ms)
- trace: /api/trips/code/862344/photos 200 done 2493ms (headers 2493ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/862344`
- trace: /api/trips/code/862344 200 done 2176ms (headers 2176ms)
- trace: /api/trips/code/862344/photos 200 done 2657ms (headers 2657ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
