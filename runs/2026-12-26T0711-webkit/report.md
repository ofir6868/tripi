# QA walk · 2026-12-26 06:21 UTC

site https://tripmaker.co.il · engine webkit · owner trip 683698 (deleted after)

## ✗ 4 failed steps
- **screens**: everyScreen: screens not reached: checklist-edit: locator.click: Timeout 6000ms exceeded.
- **trip-owner-rain**: rainDay: no rain line; day chips: ☁️ 14°
- **weather-towns**: weatherTowns: locator.waitFor: Timeout 25000ms exceeded.
- **trip-owner-ready**: readyWalk: locator.count: Target page, context or browser has been closed

**44 different findings** (79 sightings): overlap 11, english 4, mixed-row 2, cut-text 3, too-many-choices 1, empty-fold 5, route-buried 2, below-dock 3, under-status-bar 13

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone and 1 more scenes

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit
- button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed — web-tabs/tab2-1.8s

### R4 route-buried
- the first stop starts 1.4 screens down — map-wide/first-screen
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R12 cut-text
- span.cl-notetext "הקולוסיאום, מוזיאוני הוותיקן וגלריה בורג" — screens/31-checklist
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days

### R15 below-dock
- 94px of page below the dock, the floor covers 0px of 120 — map-wide/first-screen
- 613px of page below the dock, the floor covers 0px of 639 — map-wide/map
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/23-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/26-reminders
- span.nb-sum "Sculpture by Gian Lorenzo Bernini": "Sculpture by Gian Lorenzo Bernini" — screens/34-nearby

### R4 empty-fold
- only 30% of the first screen has content — lands/map-day and 2 more scenes
- only 25% of the first screen has content — lands/map and 1 more scenes
- only 40% of the first screen has content — web-map/map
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
- button.map-btn.map-back "חזרה למסלול" ⟷ button.map-day.no-pins "יום 5 ב׳" — lands/map-day

### R15 under-status-bar
- a.sc-map "מפה" top 20 < 59 — web-trip/scroll02 and 1 more scenes
- button.item-del "✕" top -37 < 59 — web-trip/scroll02 and 1 more scenes
- button.tt-head "לפני הטיול" top 5 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 5 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 55 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 55 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 55 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 52 < 59 — web-tabs/all-days-end
- button#draft-finish-btn.btn.btn-amber "שמירת הטיול" top -19 < 59 — web-tabs/day-sheet
- button.tt-head "לפני הטיול" top 43 < 59 — web-tabs/day-sheet
- button.tt-head "מזג אוויר" top 43 < 59 — web-tabs/day-sheet
- a.sc-map "מפה" top 16 < 59 — ask-flag/bubble and 1 more scenes
- a.sc-map "מפה" top -17 < 59 — ask-ear/bubble and 1 more scenes

## screens `/my`
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/751339 200 done 13351ms (headers 13351ms)
- trace: /api/trips/code/421749 200 done 13679ms (headers 13679ms)
- trace: /api/trips/code/896691 200 done 13935ms (headers 13933ms)
- trace: /api/trips/code/896691 200 done 32839ms (headers 32839ms)
- trace: /api/trips/code/896691/photos 200 done 33205ms (headers 33205ms)
- trace: /api/trips/code/178514 200 done 41651ms (headers 41651ms)
- trace: /api/trips/code/178514/photos 200 done 41994ms (headers 41993ms)
- trace: /api/trips/code/896691 200 done 50362ms (headers 50361ms)
- trace: /api/trips/code/896691/photos 200 done 50676ms (headers 50676ms)
- trace: /api/trips/code/896691 200 done 55410ms (headers 55409ms)
- trace: /api/trips/code/896691 200 done 58850ms (headers 58850ms)
- trace: /api/trips/code/896691/photos 200 done 59251ms (headers 59251ms)
- trace: /api/trips/code/896691 200 done 70933ms (headers 70932ms)
- trace: /api/trips/code/896691/photos 200 done 71762ms (headers 71761ms)
- trace: /api/trips/code/896691 200 done 82398ms (headers 82397ms)
- trace: /api/trips/code/896691/photos 200 done 83212ms (headers 83212ms)
- trace: /api/trips/code/896691 200 done 97648ms (headers 97647ms)
- trace: /api/trips/code/896691/photos 200 done 98000ms (headers 97999ms)
- trace: /api/trips/code/896691 200 done 114148ms (headers 114148ms)
- trace: /api/trips/code/896691/photos 200 done 114346ms (headers 114346ms)
- trace: /api/trips/code/896691/photos 200 done 124987ms (headers 124986ms)
- trace: /api/trips/code/896691 200 done 125199ms (headers 125199ms)
- trace: /api/trips/code/896691 200 done 135221ms (headers 135221ms)
- trace: /api/trips/code/896691/photos 200 done 135582ms (headers 135582ms)
- trace: /api/trips/code/896691 200 done 149962ms (headers 149962ms)
- trace: /api/trips/code/896691/photos 200 done 150072ms (headers 150071ms)
- trace: /api/trips/code/896691 200 done 158013ms (headers 158013ms)
- trace: /api/trips/code/896691/photos 200 done 158295ms (headers 158295ms)
- trace: /api/trips/code/896691 200 done 171181ms (headers 171174ms)
- trace: /api/trips/code/896691/photos 200 done 171299ms (headers 171299ms)
- trace: /api/trips/code/896691 200 done 181152ms (headers 181152ms)
- trace: /api/trips/code/896691/photos 200 done 181512ms (headers 181512ms)
- trace: /api/trips/code/896691 200 done 189561ms (headers 189560ms)
- trace: /api/trips/code/896691/photos 200 done 190079ms (headers 190079ms)
- trace: /api/trips/code/896691 200 done 195604ms (headers 195603ms)
- trace: /api/trips/code/896691/photos 200 done 196015ms (headers 196015ms)
- trace: /api/trips/code/896691 200 done 201328ms (headers 201328ms)
- trace: /api/trips/code/896691/photos 200 done 202119ms (headers 202119ms)
- trace: /api/trips/code/896691 200 done 206807ms (headers 206806ms)
- trace: /api/trips/code/896691/photos 200 done 207152ms (headers 207152ms)
- trace: /api/trips/code/896691 200 done 216042ms (headers 216042ms)
- trace: /api/trips/code/896691/photos 200 done 216444ms (headers 216443ms)
- trace: /api/trips/code/896691 200 done 221801ms (headers 221801ms)
- trace: /api/trips/code/896691/photos 200 done 222165ms (headers 222165ms)
- trace: /api/trips/code/896691/photos 200 done 233156ms (headers 233156ms)
- trace: /api/trips/code/896691 200 done 233414ms (headers 233414ms)
- trace: /api/trips/code/896691 200 done 238743ms (headers 238743ms)
- trace: /api/trips/code/896691/photos 200 done 239202ms (headers 239202ms)
- trace: /api/trips/code/421749 200 done 244574ms (headers 244574ms)
- trace: /api/trips/code/421749/photos 200 done 245433ms (headers 245432ms)
- trace: /api/trips/code/421749 200 done 251495ms (headers 251495ms)
- trace: /api/trips/code/751339 200 done 253939ms (headers 253936ms)
- trace: /api/trips/code/751339/photos 200 done 254203ms (headers 254202ms)
- trace: /api/trips/code/421749 200 done 261783ms (headers 261782ms)
- trace: /api/trips/code/421749/photos 200 done 262511ms (headers 262511ms)
- trace: /api/trips/code/896691 200 done 271765ms (headers 271764ms)
- trace: /api/trips/code/896691/photos 200 done 271770ms (headers 271765ms)
- trace: /api/trips/code/896691 200 done 284802ms (headers 284802ms)
- trace: /api/trips/code/896691/photos 200 done 284988ms (headers 284988ms)
- trace: /api/trips/code/896691 200 done 294050ms (headers 294050ms)
- trace: /api/trips/code/896691/photos 200 done 294382ms (headers 294382ms)
- trace: /api/trips/code/896691 200 done 305696ms (headers 305695ms)
- trace: /api/trips/code/896691/photos 200 done 305879ms (headers 305878ms)
- trace: /api/trips/code/896691 200 done 311488ms (headers 311488ms)
- trace: /api/trips/code/896691/photos 200 done 312231ms (headers 312230ms)
- trace: /api/trips/code/590346 200 done 325680ms (headers 325680ms)
- trace: /api/trips/code/590346/photos 200 done 326822ms (headers 326821ms)
- shots: screens--01-home.jpg, screens--02-plan.jpg, screens--03-my-trips.jpg, screens--04-my-trip-menu.jpg, screens--05-trip-top.jpg, screens--06-trip-draft.jpg, screens--07-trip-day.jpg, screens--08-trip-all-days.jpg, screens--09-trip-ready-open.jpg, screens--10-stop.jpg, screens--11-stop-edit.jpg, screens--12-flight.jpg, screens--13-add-stop.jpg, screens--14-add-stop-by-hand.jpg, screens--15-trip-menu.jpg, screens--16-trip-menu-export.jpg, screens--17-who-is-in.jpg, screens--18-dates.jpg, screens--19-tzafi.jpg, screens--20-friends.jpg, screens--21-money.jpg, screens--22-money-add.jpg, screens--23-hotels.jpg, screens--24-hotel-form.jpg, screens--25-transport.jpg, screens--26-reminders.jpg, screens--27-reminders-offers.jpg, screens--28-reminders-empty.jpg, screens--29-reminder-form.jpg, screens--30-reminder.jpg, screens--31-checklist.jpg, screens--33-documents.jpg, screens--34-nearby.jpg, screens--35-where-to-fly.jpg, screens--36-guide.jpg, screens--37-someone-elses-trip.jpg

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
- console: pageerror: /tripmaker.co.il/api/trips/code/659133 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/3/2 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/3/3 due to access control checks.
- console: Failed to load resource: the server responded with a status of 401 (Unauthorized)
- request: 401 /api/auth/back
- trace: /api/trips/code/659133 200 done 11995ms (headers 11995ms)
- trace: /api/trips/code/659133/photos 200 done 12238ms (headers 12238ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 712ms (headers 712ms)
- trace: /api/trips/code/731502/photos 200 done 1006ms (headers 1005ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/683698`
- trace: /api/trips/code/683698/photos 200 done 1750ms (headers 1749ms)
- trace: /api/trips/code/683698 200 done 2842ms (headers 2841ms)
- trace: /api/trips/code/683698 200 done 9840ms (headers 9839ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/683698`
- trace: /api/trips/code/683698 200 done 868ms (headers 868ms)
- trace: /api/trips/code/683698/photos 200 done 967ms (headers 967ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/683698`
- trace: /api/trips/code/683698 200 done 864ms (headers 864ms)
- trace: /api/trips/code/683698/photos 200 done 1709ms (headers 1709ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/683698`
- trace: /api/trips/code/683698/photos 200 done 850ms (headers 849ms)
- trace: /api/trips/code/683698 200 done 1317ms (headers 1317ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/683698`
- trace: /api/trips/code/683698 200 done 794ms (headers 793ms)
- trace: /api/trips/code/683698/photos 200 done 4493ms (headers 4493ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/683698`
- trace: /api/trips/code/683698 200 done 816ms (headers 815ms)
- trace: /api/trips/code/683698/photos 200 done 1565ms (headers 1565ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/683698`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/683698 200 done 1365ms (headers 1364ms)
- trace: /api/trips/code/683698/photos 200 done 2031ms (headers 2031ms)
- trace: /api/trips/code/683698/photos 200 done 23212ms (headers 23211ms)
- trace: /api/trips/code/683698 200 done 25639ms (headers 25639ms)
- trace: files POST 200 {"id":54,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/683698/photos 200 done 28974ms (headers 28974ms)
- trace: /api/trips/code/683698 200 done 30750ms (headers 30750ms)
- trace: /api/trips/code/683698 200 done 37078ms (headers 37078ms)
- trace: /api/trips/code/683698/photos 200 done 37163ms (headers 37157ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/683698`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/683698 200 done 688ms (headers 687ms)
- trace: /api/trips/code/683698/photos 200 done 1009ms (headers 1008ms)
- trace: /api/trips/code/683698 200 done 16254ms (headers 16254ms)
- trace: /api/trips/code/683698/photos 200 done 16388ms (headers 16387ms)
- shots: trip-owner-rain--no-line.jpg

## weather-towns `/my`
- trace: /api/trips/code/751339 200 done 2621ms (headers 2621ms)
- trace: /api/trips/code/421749 200 done 2914ms (headers 2914ms)
- trace: /api/trips/code/896691 200 done 3180ms (headers 3178ms)
- trace: /api/trips/code/166085 200 done 4245ms (headers 4245ms)
- trace: /api/trips/code/166085/photos 200 done 4848ms (headers 4846ms)
- trace: /api/trips/code/166085 200 done 10835ms (headers 10835ms)
- trace: /api/trips/code/113220 200 done 28849ms (headers 28849ms)
- trace: /api/trips/code/113220/photos 200 done 29213ms (headers 29211ms)
- trace: /api/trips/code/113220 200 done 35795ms (headers 35794ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg

## lands `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=13.7999&longitude=100.5506&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=18.787&longitude=98.9866&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=19.8903&longitude=102.137&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=21.0293&longitude=105.8355&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=17.9706&longitude=102.6187&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.9139&longitude=108.3405&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.49&longitude=101.41&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/751339 200 done 1827ms (headers 1826ms)
- trace: /api/trips/code/421749 200 done 2070ms (headers 2069ms)
- trace: /api/trips/code/896691 200 done 2296ms (headers 2295ms)
- trace: /api/trips/code/527571 200 done 5319ms (headers 5319ms)
- trace: /api/trips/code/527571/photos 200 done 6799ms (headers 6796ms)
- trace: /api/trips/code/527571 200 done 13172ms (headers 13172ms)
- trace: /api/trips/code/527571 200 done 36065ms (headers 36065ms)
- trace: /api/trips/code/527571 200 done 45125ms (headers 45125ms)
- trace: /api/trips/code/527571 200 done 49814ms (headers 49813ms)
- trace: /api/trips/code/527571 200 done 59861ms (headers 59861ms)
- trace: /api/trips/code/162556 200 done 106684ms (headers 106684ms)
- trace: /api/trips/code/162556/photos 200 done 107100ms (headers 107100ms)
- trace: /api/trips/code/162556 200 done 115889ms (headers 115888ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/683698`
- trace: /api/trips/code/683698 200 done 667ms (headers 666ms)
- trace: /api/trips/code/683698/photos 200 done 933ms (headers 930ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/683698`
- trace: /api/trips/code/683698 200 done 1346ms (headers 1346ms)
- trace: /api/trips/code/683698/photos 200 done 2095ms (headers 2095ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/683698`
- trace: /api/trips/code/683698 200 done 809ms (headers 809ms)
- trace: /api/trips/code/683698/photos 200 done 1060ms (headers 1060ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/683698`
- trace: /api/trips/code/683698 200 done 788ms (headers 786ms)
- trace: /api/trips/code/683698/photos 200 done 1056ms (headers 1056ms)
- trace: /api/trips/code/683698 200 done 30531ms (headers 30530ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/751339 200 done 2581ms (headers 2581ms)
- trace: /api/trips/code/421749 200 done 2831ms (headers 2831ms)
- trace: /api/trips/code/896691 200 done 3066ms (headers 3065ms)
- trace: /api/trips/code/559581 200 done 6816ms (headers 6814ms)
- trace: /api/trips/code/559581/photos 200 done 7766ms (headers 7766ms)
- shots: 

## trip-owner-dayask `/trip/683698`
- trace: /api/trips/code/683698 200 done 741ms (headers 741ms)
- trace: /api/trips/code/683698/photos 200 done 1583ms (headers 1583ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/683698`
- trace: /api/trips/code/683698 200 done 796ms (headers 796ms)
- trace: /api/trips/code/683698/photos 200 done 899ms (headers 899ms)
- shots: trip-owner-toggle--toggle-tap-max-6ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/683698`
- trace: /api/trips/code/683698/photos 200 done 1074ms (headers 1074ms)
- trace: /api/trips/code/683698 200 done 1479ms (headers 1474ms)
- trace: /api/trips/code/683698 200 done 53514ms (headers 53511ms)
- trace: /api/trips/code/683698/photos 200 done 54179ms (headers 54179ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/683698`
- trace: /api/trips/code/683698 200 done 778ms (headers 777ms)
- trace: /api/trips/code/683698/photos 200 done 1052ms (headers 1052ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 2040ms (headers 2036ms)
- trace: /api/trips/code/590346 200 done 2088ms (headers 2088ms)
- trace: /api/trips/code/590346 200 done 7476ms (headers 7475ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/683698`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/683698 200 done 1403ms (headers 1397ms)
- trace: /api/trips/code/683698/photos 200 done 2164ms (headers 2163ms)
- trace: /api/trips/code/683698 200 done 15931ms (headers 15931ms)
- trace: /api/trips/code/683698/photos 200 done 15931ms (headers 15931ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/751339 200 done 3101ms (headers 3100ms)
- trace: /api/trips/code/421749 200 done 3346ms (headers 3346ms)
- trace: /api/trips/code/896691 200 done 3563ms (headers 3563ms)
- trace: /api/trips/code/306553 200 done 6950ms (headers 6950ms)
- trace: /api/trips/code/306553/photos 200 done 7405ms (headers 7405ms)
- trace: /api/trips/code/705394 200 done 19391ms (headers 19391ms)
- trace: /api/trips/code/705394/photos 200 done 19472ms (headers 19472ms)
- trace: /api/trips/code/512274 200 done 31167ms (headers 31166ms)
- trace: /api/trips/code/512274/photos 200 done 31609ms (headers 31607ms)
- trace: /api/trips/code/512274 200 done 38663ms (headers 38662ms)
- trace: /api/trips/code/229962/photos 200 done 42307ms (headers 42307ms)
- trace: /api/trips/code/229962 200 done 42686ms (headers 42686ms)
- trace: /api/trips/code/229962 200 done 49336ms (headers 49336ms)
- trace: /api/trips/code/311532 200 done 55173ms (headers 55173ms)
- trace: /api/trips/code/311532/photos 200 done 56453ms (headers 56453ms)
- trace: /api/trips/code/311532 200 done 61866ms (headers 61865ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/683698`
- trace: /api/trips/code/683698 200 done 890ms (headers 888ms)
- trace: /api/trips/code/683698/photos 200 done 1650ms (headers 1650ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/683698`
- trace: /api/trips/code/683698 200 done 694ms (headers 694ms)
- trace: /api/trips/code/683698/photos 200 done 947ms (headers 947ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/683698`
- trace: /api/trips/code/683698 200 done 874ms (headers 873ms)
- trace: /api/trips/code/683698/photos 200 done 1168ms (headers 1166ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/683698#recs`
- trace: /api/trips/code/683698 200 done 1330ms (headers 1330ms)
- trace: /api/trips/code/683698/photos 200 done 2161ms (headers 2161ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 793ms (headers 793ms)
- trace: /api/trips/code/590346/photos 200 done 1875ms (headers 1874ms)
- trace: /api/trips/code/590346 200 done 4677ms (headers 4677ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 882ms (headers 882ms)
- trace: /api/trips/code/590346/photos 200 done 1977ms (headers 1976ms)
- trace: /api/trips/code/590346 200 done 5144ms (headers 5144ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 850ms (headers 850ms)
- trace: /api/trips/code/590346/photos 200 done 2082ms (headers 2081ms)
- trace: /api/trips/code/590346 200 done 4756ms (headers 4750ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/751339 200 done 2931ms (headers 2931ms)
- trace: /api/trips/code/421749 200 done 3159ms (headers 3157ms)
- trace: /api/trips/code/896691 200 done 3392ms (headers 3391ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/751339 200 done 2690ms (headers 2690ms)
- trace: /api/trips/code/421749 200 done 2919ms (headers 2919ms)
- trace: /api/trips/code/896691 200 done 3152ms (headers 3152ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/683698`
- trace: /api/trips/code/683698 200 done 720ms (headers 720ms)
- trace: /api/trips/code/683698/photos 200 done 950ms (headers 950ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/751339 200 done 1883ms (headers 1883ms)
- trace: /api/trips/code/421749 200 done 2147ms (headers 2147ms)
- trace: /api/trips/code/896691 200 done 2391ms (headers 2389ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/751339 200 done 3146ms (headers 3146ms)
- trace: /api/trips/code/421749 200 done 3375ms (headers 3375ms)
- trace: /api/trips/code/896691 200 done 3622ms (headers 3621ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/683698`
- trace: /api/trips/code/683698 200 done 727ms (headers 727ms)
- trace: /api/trips/code/683698/photos 200 done 1439ms (headers 1439ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/751339 200 done 2532ms (headers 2532ms)
- trace: /api/trips/code/421749 200 done 2775ms (headers 2772ms)
- trace: /api/trips/code/896691 200 done 3004ms (headers 3004ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/683698`
- trace: /api/trips/code/683698/photos 200 done 933ms (headers 933ms)
- trace: /api/trips/code/683698 200 done 1414ms (headers 1413ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/683698`
- trace: /api/trips/code/683698/photos 200 done 1583ms (headers 1582ms)
- trace: /api/trips/code/683698 200 done 1962ms (headers 1961ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/683698?ask=flag`
- trace: /api/trips/code/683698 200 done 2071ms (headers 2071ms)
- trace: /api/trips/code/683698/photos 200 done 2169ms (headers 2169ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/683698?ask=ear`
- trace: /api/trips/code/683698 200 done 682ms (headers 682ms)
- trace: /api/trips/code/683698/photos 200 done 947ms (headers 946ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/683698?ask=tail`
- trace: /api/trips/code/683698 200 done 755ms (headers 754ms)
- trace: /api/trips/code/683698/photos 200 done 977ms (headers 976ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/683698?ask=old`
- trace: /api/trips/code/683698 200 done 1485ms (headers 1485ms)
- trace: /api/trips/code/683698/photos 200 done 2245ms (headers 2245ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/683698`
- trace: /api/trips/code/683698 200 done 1611ms (headers 1610ms)
- trace: /api/trips/code/683698/photos 200 done 2624ms (headers 2624ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/683698`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/683698 200 done 1461ms (headers 1461ms)
- trace: /api/trips/code/683698/photos 200 done 2155ms (headers 2155ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/683698`
- trace: /api/trips/code/683698 200 done 913ms (headers 913ms)
- trace: /api/trips/code/683698/photos 200 done 990ms (headers 990ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
