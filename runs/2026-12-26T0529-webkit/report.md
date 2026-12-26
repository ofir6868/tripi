# QA walk · 2026-12-26 04:49 UTC

site https://tripmaker.co.il · engine webkit · owner trip 650640 (deleted after)

## ✗ 3 failed steps
- **trip-owner-rain**: rainDay: no rain line; day chips: ☁️ 14°
- **weather-towns**: weatherTowns: locator.count: Target page, context or browser has been closed
- **web-trip**: page.evaluate: Target page, context or browser has been closed

**44 different findings** (77 sightings): overlap 11, english 5, mixed-row 2, cut-text 3, too-many-choices 2, empty-fold 5, route-buried 3, below-dock 3, under-status-bar 10

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit
- button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed — trip-owner-ready/next-tapped and 1 more scenes

### R7 too-many-choices
- 10 separate things to do in one sheet (10 targets) — trip-owner-transit/other-phone
- 10 separate things to do in one sheet (11 targets) — trip-owner-motion/leg

### R12 cut-text
- span.cl-notetext "הקולוסיאום, מוזיאוני הוותיקן, גלריית בור" — screens/31-checklist
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.4 screens down — map-wide/first-screen
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R15 below-dock
- 94px of page below the dock, the floor covers 0px of 120 — map-wide/first-screen
- 613px of page below the dock, the floor covers 0px of 639 — map-wide/map
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/23-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/26-reminders
- span.nb-sum "Sculpture by Gian Lorenzo Bernini": "Sculpture by Gian Lorenzo Bernini" — screens/34-nearby
- span.day-chip.day-hotel "צ'ק-אין · Hotel Gracery Shinjuku": "צ'ק-אין · Hotel Gracery Shinjuku" — trip-owner-ready/first-screen

### R4 empty-fold
- only 30% of the first screen has content — lands/map-day and 2 more scenes
- only 25% of the first screen has content — lands/map and 1 more scenes
- only 40% of the first screen has content — web-map/map
- only 32% of the first screen has content — map-wide/first-screen
- only 15% of the first screen has content — map-odd/empty

### R15 under-status-bar
- button.tt-head "לפני הטיול" top 5 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 5 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 55 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 55 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 55 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 52 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top 20 < 59 — web-glow/page-end
- button.item-del "✕" top -37 < 59 — web-glow/page-end
- a.sc-map "מפה" top 16 < 59 — ask-flag/bubble and 1 more scenes
- a.sc-map "מפה" top -17 < 59 — ask-tail/bubble and 1 more scenes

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

## screens `/my`
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/221454 200 done 16581ms (headers 16580ms)
- trace: /api/trips/code/695775 200 done 16982ms (headers 16982ms)
- trace: /api/trips/code/752889 200 done 17310ms (headers 17310ms)
- trace: /api/trips/code/752889 200 done 41992ms (headers 41989ms)
- trace: /api/trips/code/752889/photos 200 done 43194ms (headers 43194ms)
- trace: /api/trips/code/752889 200 done 51828ms (headers 51828ms)
- trace: /api/trips/code/177202 200 done 52832ms (headers 52831ms)
- trace: /api/trips/code/177202/photos 200 done 53188ms (headers 53188ms)
- trace: /api/trips/code/177202 200 done 62175ms (headers 62175ms)
- trace: /api/trips/code/752889 200 done 63685ms (headers 63685ms)
- trace: /api/trips/code/752889/photos 200 done 64609ms (headers 64608ms)
- trace: /api/trips/code/752889 200 done 75035ms (headers 75033ms)
- trace: /api/trips/code/752889/photos 200 done 75378ms (headers 75342ms)
- trace: /api/trips/code/752889/photos 200 done 86786ms (headers 86785ms)
- trace: /api/trips/code/752889 200 done 87448ms (headers 87446ms)
- trace: /api/trips/code/752889 200 done 98374ms (headers 98374ms)
- trace: /api/trips/code/752889/photos 200 done 99229ms (headers 99229ms)
- trace: /api/trips/code/752889 200 done 117263ms (headers 117263ms)
- trace: /api/trips/code/752889/photos 200 done 117267ms (headers 117266ms)
- trace: /api/trips/code/752889 200 done 142380ms (headers 142379ms)
- trace: /api/trips/code/752889/photos 200 done 142387ms (headers 142386ms)
- trace: /api/trips/code/752889 200 done 157534ms (headers 157533ms)
- trace: /api/trips/code/752889/photos 200 done 157599ms (headers 157597ms)
- trace: /api/trips/code/752889 200 done 172016ms (headers 172015ms)
- trace: /api/trips/code/752889/photos 200 done 172074ms (headers 172073ms)
- trace: /api/trips/code/752889 200 done 192239ms (headers 192237ms)
- trace: /api/trips/code/752889/photos 200 done 193152ms (headers 193151ms)
- trace: /api/trips/code/752889 200 done 205965ms (headers 205965ms)
- trace: /api/trips/code/752889/photos 200 done 205970ms (headers 205970ms)
- trace: /api/trips/code/752889 200 done 226461ms (headers 226452ms)
- trace: /api/trips/code/752889/photos 200 done 226690ms (headers 226685ms)
- trace: /api/trips/code/752889/photos 200 done 240554ms (headers 240554ms)
- trace: /api/trips/code/752889 200 done 241220ms (headers 241220ms)
- trace: /api/trips/code/752889 200 done 253293ms (headers 253293ms)
- trace: /api/trips/code/752889/photos 200 done 253478ms (headers 253477ms)
- trace: /api/trips/code/752889 200 done 260533ms (headers 260533ms)
- trace: /api/trips/code/752889/photos 200 done 260706ms (headers 260706ms)
- trace: /api/trips/code/752889 200 done 268061ms (headers 268044ms)
- trace: /api/trips/code/752889/photos 200 done 268313ms (headers 268313ms)
- trace: /api/trips/code/752889 200 done 275007ms (headers 275007ms)
- trace: /api/trips/code/752889/photos 200 done 275135ms (headers 275135ms)
- trace: /api/trips/code/752889 200 done 288776ms (headers 288776ms)
- trace: /api/trips/code/752889/photos 200 done 289748ms (headers 289748ms)
- trace: /api/trips/code/752889 200 done 296348ms (headers 296347ms)
- trace: /api/trips/code/752889/photos 200 done 296529ms (headers 296528ms)
- trace: /api/trips/code/752889 200 done 313196ms (headers 313195ms)
- trace: /api/trips/code/752889/photos 200 done 314132ms (headers 314132ms)
- trace: /api/trips/code/752889 200 done 320358ms (headers 320358ms)
- trace: /api/trips/code/752889/photos 200 done 320511ms (headers 320509ms)
- trace: /api/trips/code/695775 200 done 328174ms (headers 328171ms)
- trace: /api/trips/code/695775/photos 200 done 328363ms (headers 328363ms)
- trace: /api/trips/code/695775 200 done 337337ms (headers 337337ms)
- trace: /api/trips/code/221454 200 done 338682ms (headers 338678ms)
- trace: /api/trips/code/221454/photos 200 done 339495ms (headers 339495ms)
- trace: /api/trips/code/221454 200 done 345802ms (headers 345802ms)
- trace: /api/trips/code/695775 200 done 350177ms (headers 350177ms)
- trace: /api/trips/code/695775/photos 200 done 350399ms (headers 350399ms)
- trace: /api/trips/code/752889 200 done 367480ms (headers 367480ms)
- trace: /api/trips/code/752889/photos 200 done 367737ms (headers 367737ms)
- trace: /api/trips/code/752889 200 done 383886ms (headers 383886ms)
- trace: /api/trips/code/752889/photos 200 done 383886ms (headers 383886ms)
- trace: /api/trips/code/752889 200 done 394899ms (headers 394898ms)
- trace: /api/trips/code/752889/photos 200 done 395115ms (headers 395114ms)
- trace: /api/trips/code/752889/photos 200 done 410763ms (headers 410760ms)
- trace: /api/trips/code/752889 200 done 411307ms (headers 411307ms)
- trace: /api/trips/code/752889 200 done 418168ms (headers 418167ms)
- trace: /api/trips/code/752889/photos 200 done 418370ms (headers 418370ms)
- trace: /api/trips/code/590346/photos 200 done 437032ms (headers 437023ms)
- trace: /api/trips/code/590346 200 done 437037ms (headers 437037ms)
- shots: screens--01-home.jpg, screens--02-plan.jpg, screens--03-my-trips.jpg, screens--04-my-trip-menu.jpg, screens--05-trip-top.jpg, screens--06-trip-draft.jpg, screens--07-trip-day.jpg, screens--08-trip-all-days.jpg, screens--09-trip-ready-open.jpg, screens--10-stop.jpg, screens--11-stop-edit.jpg, screens--12-flight.jpg, screens--13-add-stop.jpg, screens--14-add-stop-by-hand.jpg, screens--15-trip-menu.jpg, screens--16-trip-menu-export.jpg, screens--17-who-is-in.jpg, screens--18-dates.jpg, screens--19-tzafi.jpg, screens--20-friends.jpg, screens--21-money.jpg, screens--22-money-add.jpg, screens--23-hotels.jpg, screens--24-hotel-form.jpg, screens--25-transport.jpg, screens--26-reminders.jpg, screens--27-reminders-offers.jpg, screens--28-reminders-empty.jpg, screens--29-reminder-form.jpg, screens--30-reminder.jpg, screens--31-checklist.jpg, screens--32-checklist-edit.jpg, screens--33-documents.jpg, screens--34-nearby.jpg, screens--35-where-to-fly.jpg, screens--36-guide.jpg, screens--37-someone-elses-trip.jpg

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
- console: pageerror: /tripmaker.co.il/cdn-cgi/rum? due to access control checks.
- console: pageerror: /tripmaker.co.il/api/trips/code/994034 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.9&longitude=12.49&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: Failed to load resource: the server responded with a status of 401 (Unauthorized)
- request: 401 /api/auth/back
- trace: /api/trips/code/994034 200 done 13194ms (headers 13193ms)
- trace: /api/trips/code/994034/photos 200 done 14111ms (headers 14110ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502/photos 200 done 1471ms (headers 1464ms)
- trace: /api/trips/code/731502 200 done 1747ms (headers 1746ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/650640`
- trace: /api/trips/code/650640/photos 200 done 1380ms (headers 1380ms)
- trace: /api/trips/code/650640 200 done 1515ms (headers 1511ms)
- trace: /api/trips/code/650640 200 done 8624ms (headers 8623ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/650640`
- trace: /api/trips/code/650640 200 done 1893ms (headers 1892ms)
- trace: /api/trips/code/650640/photos 200 done 3138ms (headers 3138ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/650640`
- trace: /api/trips/code/650640 200 done 1490ms (headers 1490ms)
- trace: /api/trips/code/650640/photos 200 done 2220ms (headers 2220ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/650640`
- trace: /api/trips/code/650640/photos 200 done 1441ms (headers 1440ms)
- trace: /api/trips/code/650640 200 done 1760ms (headers 1760ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/650640`
- trace: /api/trips/code/650640 200 done 1051ms (headers 1051ms)
- trace: /api/trips/code/650640/photos 200 done 5530ms (headers 5529ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/650640`
- trace: /api/trips/code/650640 200 done 940ms (headers 940ms)
- trace: /api/trips/code/650640/photos 200 done 2224ms (headers 2223ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/650640`
- trace: /api/trips/code/650640 200 done 1537ms (headers 1536ms)
- trace: /api/trips/code/650640/photos 200 done 2292ms (headers 2292ms)
- trace: /api/trips/code/650640/photos 200 done 19493ms (headers 19492ms)
- trace: /api/trips/code/650640 200 done 23360ms (headers 23360ms)
- trace: files POST 200 {"id":52,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/650640/photos 200 done 28371ms (headers 28371ms)
- trace: /api/trips/code/650640 200 done 30158ms (headers 30158ms)
- trace: /api/trips/code/650640 200 done 38744ms (headers 38744ms)
- trace: /api/trips/code/650640/photos 200 done 39769ms (headers 39769ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/650640`
- trace: /api/trips/code/650640 200 done 1057ms (headers 1056ms)
- trace: /api/trips/code/650640/photos 200 done 1554ms (headers 1553ms)
- trace: /api/trips/code/650640 200 done 9181ms (headers 9181ms)
- trace: /api/trips/code/650640/photos 200 done 9660ms (headers 9660ms)
- shots: trip-owner-rain--no-line.jpg

## weather-towns `/my`
- trace: /api/trips/code/221454 200 done 2034ms (headers 2033ms)
- trace: /api/trips/code/695775 200 done 2371ms (headers 2368ms)
- trace: /api/trips/code/752889 200 done 2783ms (headers 2780ms)
- trace: /api/trips/code/813478 200 done 8356ms (headers 8356ms)
- trace: /api/trips/code/813478/photos 200 done 8481ms (headers 8480ms)
- shots: 

## lands `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=13.7999&longitude=100.5506&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=18.787&longitude=98.9866&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=19.8903&longitude=102.137&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=21.0293&longitude=105.8355&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=17.9706&longitude=102.6187&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.9139&longitude=108.3405&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.49&longitude=101.41&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/221454 200 done 3240ms (headers 3240ms)
- trace: /api/trips/code/759452 200 done 5605ms (headers 5605ms)
- trace: /api/trips/code/759452/photos 200 done 6817ms (headers 6817ms)
- trace: /api/trips/code/759452 200 done 13783ms (headers 13783ms)
- trace: /api/trips/code/759452 200 done 44358ms (headers 44358ms)
- trace: /api/trips/code/759452 200 done 54217ms (headers 54217ms)
- trace: /api/trips/code/759452 200 done 59009ms (headers 59008ms)
- trace: /api/trips/code/759452 200 done 71582ms (headers 71582ms)
- trace: /api/trips/code/596221/photos 200 done 131513ms (headers 131511ms)
- trace: /api/trips/code/596221 200 done 131515ms (headers 131514ms)
- trace: /api/trips/code/596221 200 done 138790ms (headers 138790ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/650640`
- trace: /api/trips/code/650640 200 done 950ms (headers 950ms)
- trace: /api/trips/code/650640/photos 200 done 1300ms (headers 1299ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/650640`
- trace: /api/trips/code/650640 200 done 1798ms (headers 1797ms)
- trace: /api/trips/code/650640/photos 200 done 2601ms (headers 2600ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/650640`
- trace: /api/trips/code/650640/photos 200 done 1822ms (headers 1822ms)
- trace: /api/trips/code/650640 200 done 2632ms (headers 2623ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/650640`
- trace: /api/trips/code/650640 200 done 1771ms (headers 1770ms)
- trace: /api/trips/code/650640/photos 200 done 3031ms (headers 3028ms)
- trace: /api/trips/code/650640 200 done 37690ms (headers 37690ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/221454 200 done 3053ms (headers 3050ms)
- trace: /api/trips/code/695775 200 done 3367ms (headers 3365ms)
- trace: /api/trips/code/752889 200 done 3784ms (headers 3783ms)
- trace: /api/trips/code/126193 200 done 7812ms (headers 7804ms)
- trace: /api/trips/code/126193/photos 200 done 9001ms (headers 9001ms)
- trace: /api/trips/code/126193 200 done 15798ms (headers 15796ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/650640`
- trace: /api/trips/code/650640 200 done 932ms (headers 931ms)
- trace: /api/trips/code/650640/photos 200 done 1264ms (headers 1263ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/650640`
- trace: /api/trips/code/650640/photos 200 done 1337ms (headers 1336ms)
- trace: /api/trips/code/650640 200 done 1635ms (headers 1635ms)
- shots: trip-owner-toggle--toggle-tap-max-17ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/650640`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/650640 200 done 1272ms (headers 1271ms)
- trace: /api/trips/code/650640/photos 200 done 2209ms (headers 2200ms)
- trace: /api/trips/code/650640 200 done 84110ms (headers 84110ms)
- trace: /api/trips/code/650640/photos 200 done 84381ms (headers 84381ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/650640`
- trace: /api/trips/code/650640 200 done 1269ms (headers 1268ms)
- trace: /api/trips/code/650640/photos 200 done 2103ms (headers 2063ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1712ms (headers 1709ms)
- trace: /api/trips/code/590346/photos 200 done 2108ms (headers 2108ms)
- trace: /api/trips/code/590346 200 done 8247ms (headers 8247ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/650640`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/650640 200 done 1186ms (headers 1186ms)
- trace: /api/trips/code/650640/photos 200 done 2309ms (headers 2309ms)
- trace: /api/trips/code/650640 200 done 16563ms (headers 16562ms)
- trace: /api/trips/code/650640/photos 200 done 24823ms (headers 24823ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/221454 200 done 3077ms (headers 3077ms)
- trace: /api/trips/code/695775 200 done 3391ms (headers 3391ms)
- trace: /api/trips/code/752889 200 done 3711ms (headers 3711ms)
- trace: /api/trips/code/426203 200 done 9620ms (headers 9620ms)
- trace: /api/trips/code/426203/photos 200 done 10849ms (headers 10847ms)
- trace: /api/trips/code/185322 200 done 28583ms (headers 28582ms)
- trace: /api/trips/code/185322/photos 200 done 28624ms (headers 28624ms)
- trace: /api/trips/code/501773 200 done 44035ms (headers 44034ms)
- trace: /api/trips/code/501773/photos 200 done 44991ms (headers 44988ms)
- trace: /api/trips/code/501773 200 done 51428ms (headers 51428ms)
- trace: /api/trips/code/356178 200 done 59358ms (headers 59357ms)
- trace: /api/trips/code/356178/photos 200 done 60253ms (headers 60253ms)
- trace: /api/trips/code/356178 200 done 67582ms (headers 67577ms)
- trace: /api/trips/code/698478 200 done 77018ms (headers 77018ms)
- trace: /api/trips/code/698478/photos 200 done 77681ms (headers 77675ms)
- trace: /api/trips/code/698478 200 done 83902ms (headers 83901ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/650640`
- trace: /api/trips/code/650640/photos 200 done 1903ms (headers 1903ms)
- trace: /api/trips/code/650640 200 done 2297ms (headers 2296ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/650640`
- trace: /api/trips/code/650640 200 done 1031ms (headers 1030ms)
- trace: /api/trips/code/650640/photos 200 done 1148ms (headers 1148ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/650640`
- trace: /api/trips/code/650640 200 done 1375ms (headers 1374ms)
- trace: /api/trips/code/650640/photos 200 done 1381ms (headers 1381ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/650640#recs`
- trace: /api/trips/code/650640 200 done 1915ms (headers 1915ms)
- trace: /api/trips/code/650640/photos 200 done 1916ms (headers 1916ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1109ms (headers 1108ms)
- trace: /api/trips/code/590346/photos 200 done 1721ms (headers 1719ms)
- trace: /api/trips/code/590346 200 done 5250ms (headers 5250ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 1374ms (headers 1374ms)
- trace: /api/trips/code/590346/photos 200 done 2459ms (headers 2458ms)
- trace: /api/trips/code/590346 200 done 6265ms (headers 6265ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 1546ms (headers 1546ms)
- trace: /api/trips/code/590346/photos 200 done 2917ms (headers 2917ms)
- trace: /api/trips/code/590346 200 done 6248ms (headers 6248ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/221454 200 done 2337ms (headers 2336ms)
- trace: /api/trips/code/695775 200 done 2656ms (headers 2654ms)
- trace: /api/trips/code/752889 200 done 3015ms (headers 3015ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/221454 200 done 4232ms (headers 4232ms)
- trace: /api/trips/code/695775 200 done 4607ms (headers 4606ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/650640`
- trace: /api/trips/code/650640/photos 200 done 1210ms (headers 1210ms)
- trace: /api/trips/code/650640 200 done 1900ms (headers 1900ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/221454 200 done 3707ms (headers 3703ms)
- trace: /api/trips/code/695775 200 done 4010ms (headers 4010ms)
- trace: /api/trips/code/752889 200 done 4324ms (headers 4315ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/221454 200 done 4123ms (headers 4119ms)
- trace: /api/trips/code/695775 200 done 4435ms (headers 4435ms)
- trace: /api/trips/code/752889 200 done 4749ms (headers 4749ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/650640`
- trace: /api/trips/code/650640 200 done 1933ms (headers 1926ms)
- trace: /api/trips/code/650640/photos 200 done 2567ms (headers 2566ms)
- shots: web-trip--t3000ms.jpg

## web-my `/my`
- trace: /api/trips/code/221454 200 done 2663ms (headers 2663ms)
- trace: /api/trips/code/695775 200 done 2967ms (headers 2967ms)
- trace: /api/trips/code/752889 200 done 3272ms (headers 3272ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/650640`
- trace: /api/trips/code/650640 200 done 918ms (headers 917ms)
- trace: /api/trips/code/650640/photos 200 done 2051ms (headers 2048ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg

## web-glow `/trip/650640`
- trace: /api/trips/code/650640 200 done 1564ms (headers 1564ms)
- trace: /api/trips/code/650640/photos 200 done 2679ms (headers 2676ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/650640?ask=flag`
- trace: /api/trips/code/650640 200 done 1755ms (headers 1755ms)
- trace: /api/trips/code/650640/photos 200 done 3076ms (headers 3076ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/650640?ask=ear`
- trace: /api/trips/code/650640 200 done 1763ms (headers 1762ms)
- trace: /api/trips/code/650640/photos 200 done 3149ms (headers 3132ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/650640?ask=tail`
- trace: /api/trips/code/650640 200 done 1134ms (headers 1133ms)
- trace: /api/trips/code/650640/photos 200 done 2142ms (headers 2140ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/650640?ask=old`
- trace: /api/trips/code/650640 200 done 2825ms (headers 2825ms)
- trace: /api/trips/code/650640/photos 200 done 2839ms (headers 2839ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/650640`
- trace: /api/trips/code/650640 200 done 1045ms (headers 1045ms)
- trace: /api/trips/code/650640/photos 200 done 2254ms (headers 2254ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/650640`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/650640 200 done 1716ms (headers 1716ms)
- trace: /api/trips/code/650640/photos 200 done 3074ms (headers 3072ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/650640`
- trace: /api/trips/code/650640/photos 200 done 1883ms (headers 1883ms)
- trace: /api/trips/code/650640 200 done 2691ms (headers 2691ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
