# QA walk · 2026-12-25 06:38 UTC

site https://tripmaker.co.il · engine webkit · owner trip 973094 (deleted after)

## ✗ 4 failed steps
- **trip-owner-rain**: rainDay: no rain line; day chips: 🌧️ 12°
- **lands**: landsWalk: undone: 5 ימים, 4 ימים, 4 ימים
- **trip-owner-fast-recs**: fastRecs: locator.click: Timeout 4000ms exceeded.
- **trip-owner-fast-add**: fastAddStop: locator.click: Timeout 6000ms exceeded.

**48 different findings** (84 sightings): overlap 16, english 5, mixed-row 2, cut-text 3, too-many-choices 1, empty-fold 5, route-buried 3, below-dock 3, under-status-bar 10

### R7 too-many-choices
- 10 separate things to do in one sheet (10 targets) — trip-owner-transit/other-phone and 1 more scenes

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit
- button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed — trip-owner-ready/next-tapped and 1 more scenes

### R12 cut-text
- span.cl-notetext "הכניסה לגלריה בורגזה ברומא מתבצעת במשבצו" — screens/31-checklist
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
- a.sc-map "מפה" top 20 < 59 — web-trip/scroll02 and 1 more scenes
- button.item-del "✕" top -37 < 59 — web-trip/scroll02 and 1 more scenes
- button.tt-head "לפני הטיול" top 5 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 5 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 55 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 55 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 55 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 52 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top -17 < 59 — ask-flag/bubble and 2 more scenes
- a.sc-map "מפה" top 16 < 59 — ask-tail/bubble

### R2 overlap
- a.my-next "30 ימים ליציאה הטיול הבא · בתכנון רומא ב" ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים" — screens and 1 more scenes
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/34-nearby
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/34-nearby
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/34-nearby
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/34-nearby
- button#recs-btn.action-btn.tab-btn "המלצות" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/34-nearby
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
- trace: /api/trips/code/354415 200 done 13538ms (headers 13537ms)
- trace: /api/trips/code/425718 200 done 13836ms (headers 13835ms)
- trace: /api/trips/code/425250 200 done 14091ms (headers 14090ms)
- trace: /api/trips/code/425250 200 done 37995ms (headers 37995ms)
- trace: /api/trips/code/425250/photos 200 done 38189ms (headers 38189ms)
- trace: /api/trips/code/219512 200 done 48634ms (headers 48634ms)
- trace: /api/trips/code/219512/photos 200 done 49532ms (headers 49531ms)
- trace: /api/trips/code/219512 200 done 58073ms (headers 58073ms)
- trace: /api/trips/code/425250/photos 200 done 59284ms (headers 59282ms)
- trace: /api/trips/code/425250 200 done 59922ms (headers 59922ms)
- trace: /api/trips/code/425250/photos 200 done 60594ms (headers 60593ms)
- trace: /api/trips/code/425250 200 done 64215ms (headers 64214ms)
- trace: /api/trips/code/425250 200 done 73196ms (headers 73196ms)
- trace: /api/trips/code/425250/photos 200 done 74090ms (headers 74090ms)
- trace: /api/trips/code/425250 200 done 88225ms (headers 88225ms)
- trace: /api/trips/code/425250/photos 200 done 88316ms (headers 88316ms)
- trace: /api/trips/code/425250 200 done 102852ms (headers 102851ms)
- trace: /api/trips/code/425250/photos 200 done 102946ms (headers 102941ms)
- trace: /api/trips/code/425250 200 done 119461ms (headers 119461ms)
- trace: /api/trips/code/425250/photos 200 done 119568ms (headers 119568ms)
- trace: /api/trips/code/425250 200 done 141440ms (headers 141439ms)
- trace: /api/trips/code/425250/photos 200 done 141467ms (headers 141467ms)
- trace: /api/trips/code/425250 200 done 154727ms (headers 154727ms)
- trace: /api/trips/code/425250/photos 200 done 155692ms (headers 155692ms)
- trace: /api/trips/code/425250 200 done 169638ms (headers 169638ms)
- trace: /api/trips/code/425250/photos 200 done 169698ms (headers 169698ms)
- trace: /api/trips/code/425250 200 done 187972ms (headers 187962ms)
- trace: /api/trips/code/425250/photos 200 done 188101ms (headers 188100ms)
- trace: /api/trips/code/425250 200 done 199838ms (headers 199837ms)
- trace: /api/trips/code/425250/photos 200 done 199869ms (headers 199867ms)
- trace: /api/trips/code/425250 200 done 217500ms (headers 217500ms)
- trace: /api/trips/code/425250/photos 200 done 217654ms (headers 217654ms)
- trace: /api/trips/code/425250 200 done 230759ms (headers 230759ms)
- trace: /api/trips/code/425250/photos 200 done 231663ms (headers 231663ms)
- trace: /api/trips/code/425250 200 done 242164ms (headers 242163ms)
- trace: /api/trips/code/425250/photos 200 done 243225ms (headers 243225ms)
- trace: /api/trips/code/425250 200 done 248503ms (headers 248503ms)
- trace: /api/trips/code/425250/photos 200 done 248638ms (headers 248638ms)
- trace: /api/trips/code/425250 200 done 255440ms (headers 255439ms)
- trace: /api/trips/code/425250/photos 200 done 255551ms (headers 255551ms)
- trace: /api/trips/code/425250 200 done 262147ms (headers 262147ms)
- trace: /api/trips/code/425250/photos 200 done 262283ms (headers 262283ms)
- trace: /api/trips/code/425250 200 done 275204ms (headers 275204ms)
- trace: /api/trips/code/425250/photos 200 done 275430ms (headers 275430ms)
- trace: /api/trips/code/425250/photos 200 done 281594ms (headers 281593ms)
- trace: /api/trips/code/425250 200 done 282081ms (headers 282081ms)
- trace: /api/trips/code/425250/photos 200 done 296069ms (headers 296066ms)
- trace: /api/trips/code/425250 200 done 296654ms (headers 296653ms)
- trace: /api/trips/code/425250 200 done 303012ms (headers 302975ms)
- trace: /api/trips/code/425250/photos 200 done 303078ms (headers 303078ms)
- trace: /api/trips/code/425718 200 done 309499ms (headers 309498ms)
- trace: /api/trips/code/425718/photos 200 done 309612ms (headers 309612ms)
- trace: /api/trips/code/425718 200 done 317788ms (headers 317788ms)
- trace: /api/trips/code/354415 200 done 318891ms (headers 318890ms)
- trace: /api/trips/code/354415/photos 200 done 319054ms (headers 319053ms)
- trace: /api/trips/code/354415 200 done 325384ms (headers 325384ms)
- trace: /api/trips/code/425718 200 done 328915ms (headers 328914ms)
- trace: /api/trips/code/425718/photos 200 done 329014ms (headers 329014ms)
- trace: /api/trips/code/425250/photos 200 done 345367ms (headers 345366ms)
- trace: /api/trips/code/425250 200 done 345423ms (headers 345422ms)
- trace: /api/trips/code/425250 200 done 359560ms (headers 359558ms)
- trace: /api/trips/code/425250/photos 200 done 359793ms (headers 359785ms)
- trace: /api/trips/code/425250 200 done 370704ms (headers 370704ms)
- trace: /api/trips/code/425250/photos 200 done 371566ms (headers 371566ms)
- trace: /api/trips/code/425250 200 done 387562ms (headers 387554ms)
- trace: /api/trips/code/425250/photos 200 done 387870ms (headers 387869ms)
- trace: /api/trips/code/425250 200 done 394446ms (headers 394445ms)
- trace: /api/trips/code/425250/photos 200 done 394560ms (headers 394559ms)
- trace: /api/trips/code/590346 200 done 412245ms (headers 412245ms)
- trace: /api/trips/code/590346/photos 200 done 412770ms (headers 412770ms)
- trace: /api/trips/code/590346 200 done 418464ms (headers 418464ms)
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
- console: pageerror: /tripmaker.co.il/api/trips/code/862768 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.9&longitude=12.49&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/3/2 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/3/3 due to access control checks.
- console: Failed to load resource: the server responded with a status of 401 (Unauthorized)
- request: 401 /api/auth/back
- trace: /api/trips/code/862768 200 done 11724ms (headers 11722ms)
- trace: /api/trips/code/862768/photos 200 done 12926ms (headers 12926ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 901ms (headers 900ms)
- trace: /api/trips/code/731502/photos 200 done 1191ms (headers 1190ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/973094`
- trace: /api/trips/code/973094 200 done 897ms (headers 895ms)
- trace: /api/trips/code/973094/photos 200 done 1352ms (headers 1352ms)
- trace: /api/trips/code/973094 200 done 8215ms (headers 8215ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/973094`
- trace: /api/trips/code/973094 200 done 1553ms (headers 1552ms)
- trace: /api/trips/code/973094/photos 200 done 3062ms (headers 3062ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/973094`
- trace: /api/trips/code/973094 200 done 724ms (headers 722ms)
- trace: /api/trips/code/973094/photos 200 done 1096ms (headers 1096ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/973094`
- trace: /api/trips/code/973094 200 done 1654ms (headers 1653ms)
- trace: /api/trips/code/973094/photos 200 done 2410ms (headers 2410ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/973094`
- trace: /api/trips/code/973094 200 done 982ms (headers 981ms)
- trace: /api/trips/code/973094/photos 200 done 5469ms (headers 5468ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/973094`
- trace: /api/trips/code/973094 200 done 1669ms (headers 1666ms)
- trace: /api/trips/code/973094/photos 200 done 2451ms (headers 2449ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/973094`
- trace: /api/trips/code/973094 200 done 1652ms (headers 1652ms)
- trace: /api/trips/code/973094/photos 200 done 2405ms (headers 2404ms)
- trace: /api/trips/code/973094/photos 200 done 19108ms (headers 19108ms)
- trace: /api/trips/code/973094 200 done 22297ms (headers 22296ms)
- trace: files POST 200 {"id":50,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/973094/photos 200 done 26869ms (headers 26869ms)
- trace: /api/trips/code/973094 200 done 28595ms (headers 28591ms)
- trace: /api/trips/code/973094 200 done 36302ms (headers 36302ms)
- trace: /api/trips/code/973094/photos 200 done 36919ms (headers 36919ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/973094`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/973094 200 done 1014ms (headers 1012ms)
- trace: /api/trips/code/973094/photos 200 done 1428ms (headers 1427ms)
- trace: /api/trips/code/973094 200 done 17868ms (headers 17868ms)
- trace: /api/trips/code/973094/photos 200 done 18355ms (headers 18355ms)
- shots: trip-owner-rain--no-line.jpg

## weather-towns `/my`
- trace: /api/trips/code/354415 200 done 1927ms (headers 1926ms)
- trace: /api/trips/code/425718 200 done 2160ms (headers 2159ms)
- trace: /api/trips/code/425250 200 done 2426ms (headers 2426ms)
- trace: /api/trips/code/201457 200 done 7798ms (headers 7797ms)
- trace: /api/trips/code/201457/photos 200 done 8058ms (headers 8054ms)
- trace: /api/trips/code/201457 200 done 14832ms (headers 14825ms)
- trace: /api/trips/code/913912 200 done 36972ms (headers 36972ms)
- trace: /api/trips/code/913912/photos 200 done 37743ms (headers 37742ms)
- trace: /api/trips/code/913912 200 done 45907ms (headers 45907ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=13.7999&longitude=100.5506&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=18.787&longitude=98.9866&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=19.8903&longitude=102.137&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=21.0293&longitude=105.8355&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=17.9706&longitude=102.6187&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.9139&longitude=108.3405&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.49&longitude=101.41&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/354415 200 done 2687ms (headers 2686ms)
- trace: /api/trips/code/425718 200 done 2945ms (headers 2927ms)
- trace: /api/trips/code/425250 200 done 3194ms (headers 3188ms)
- trace: /api/trips/code/154365 200 done 6265ms (headers 6262ms)
- trace: /api/trips/code/154365/photos 200 done 7554ms (headers 7537ms)
- trace: /api/trips/code/154365 200 done 14475ms (headers 14475ms)
- trace: /api/trips/code/154365 200 done 42707ms (headers 42705ms)
- trace: /api/trips/code/154365 200 done 48625ms (headers 48622ms)
- trace: /api/trips/code/154365 200 done 53499ms (headers 53493ms)
- trace: /api/trips/code/154365 200 done 57996ms (headers 57996ms)
- trace: /api/trips/code/154365 200 done 69038ms (headers 69038ms)
- trace: /api/trips/code/613707 200 done 123613ms (headers 123613ms)
- trace: /api/trips/code/613707/photos 200 done 124476ms (headers 124475ms)
- trace: /api/trips/code/613707 200 done 131106ms (headers 131106ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/973094`
- trace: /api/trips/code/973094/photos 200 done 1000ms (headers 999ms)
- trace: /api/trips/code/973094 200 done 2294ms (headers 2293ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/973094`
- trace: /api/trips/code/973094 200 done 1525ms (headers 1524ms)
- trace: /api/trips/code/973094/photos 200 done 2335ms (headers 2334ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/973094`
- trace: /api/trips/code/973094 200 done 977ms (headers 972ms)
- trace: /api/trips/code/973094/photos 200 done 1833ms (headers 1833ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/973094`
- trace: /api/trips/code/973094 200 done 874ms (headers 871ms)
- trace: /api/trips/code/973094/photos 200 done 958ms (headers 956ms)
- trace: /api/trips/code/973094 200 done 36187ms (headers 36184ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/354415 200 done 2963ms (headers 2963ms)
- trace: /api/trips/code/425718 200 done 3204ms (headers 3204ms)
- trace: /api/trips/code/425250 200 done 3446ms (headers 3444ms)
- trace: /api/trips/code/672035 200 done 7316ms (headers 7315ms)
- trace: /api/trips/code/672035/photos 200 done 8757ms (headers 8756ms)
- trace: /api/trips/code/672035 200 done 15862ms (headers 15858ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/973094`
- trace: /api/trips/code/973094 200 done 1258ms (headers 1257ms)
- trace: /api/trips/code/973094/photos 200 done 1546ms (headers 1546ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/973094`
- trace: /api/trips/code/973094 200 done 1509ms (headers 1508ms)
- trace: /api/trips/code/973094/photos 200 done 2311ms (headers 2309ms)
- shots: trip-owner-toggle--toggle-tap-max-20ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/973094`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/973094/photos 200 done 1261ms (headers 1260ms)
- trace: /api/trips/code/973094 200 done 1641ms (headers 1639ms)
- trace: /api/trips/code/973094 200 done 78492ms (headers 78471ms)
- trace: /api/trips/code/973094/photos 200 done 79121ms (headers 79121ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/973094`
- trace: /api/trips/code/973094 200 done 1153ms (headers 1147ms)
- trace: /api/trips/code/973094/photos 200 done 2780ms (headers 2776ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1030ms (headers 1030ms)
- trace: /api/trips/code/590346/photos 200 done 1407ms (headers 1407ms)
- trace: /api/trips/code/590346 200 done 7143ms (headers 7141ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/973094`
- trace: /api/trips/code/973094 200 done 1462ms (headers 1462ms)
- trace: /api/trips/code/973094/photos 200 done 2466ms (headers 2466ms)
- trace: /api/trips/code/973094 200 done 7321ms (headers 7321ms)
- trace: /api/trips/code/973094/photos 200 done 14406ms (headers 14406ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.9&longitude=12.49&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/354415 200 done 2882ms (headers 2881ms)
- trace: /api/trips/code/425718 200 done 3123ms (headers 3123ms)
- trace: /api/trips/code/425250 200 done 3358ms (headers 3358ms)
- trace: /api/trips/code/638421/photos 200 done 9210ms (headers 9210ms)
- trace: /api/trips/code/638421 200 done 9390ms (headers 9390ms)
- trace: /api/trips/code/638421 200 done 15468ms (headers 15468ms)
- trace: /api/trips/code/259021/photos 200 done 24330ms (headers 24329ms)
- trace: /api/trips/code/259021 200 done 24401ms (headers 24401ms)
- trace: /api/trips/code/259021 200 done 29552ms (headers 29552ms)
- trace: /api/trips/code/166205 200 done 38439ms (headers 38438ms)
- trace: /api/trips/code/166205/photos 200 done 39323ms (headers 39323ms)
- trace: /api/trips/code/166205 200 done 47615ms (headers 47615ms)
- trace: /api/trips/code/643818/photos 200 done 52340ms (headers 52340ms)
- trace: /api/trips/code/643818 200 done 52548ms (headers 52545ms)
- trace: /api/trips/code/643818 200 done 58891ms (headers 58890ms)
- trace: /api/trips/code/622534 200 done 69338ms (headers 69334ms)
- trace: /api/trips/code/622534/photos 200 done 70230ms (headers 70225ms)
- trace: /api/trips/code/622534 200 done 76300ms (headers 76299ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/973094`
- trace: /api/trips/code/973094 200 done 891ms (headers 891ms)
- trace: /api/trips/code/973094/photos 200 done 1613ms (headers 1608ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/973094`
- trace: /api/trips/code/973094/photos 200 done 1753ms (headers 1753ms)
- trace: /api/trips/code/973094 200 done 2177ms (headers 2171ms)
- shots: 

## trip-owner-fast-add `/trip/973094`
- trace: /api/trips/code/973094 200 done 889ms (headers 888ms)
- trace: /api/trips/code/973094/photos 200 done 1049ms (headers 1049ms)
- shots: 

## trip-owner-hash-recs `/trip/973094#recs`
- trace: /api/trips/code/973094 200 done 1804ms (headers 1804ms)
- trace: /api/trips/code/973094/photos 200 done 2980ms (headers 2950ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1325ms (headers 1324ms)
- trace: /api/trips/code/590346/photos 200 done 2133ms (headers 2132ms)
- trace: /api/trips/code/590346 200 done 5477ms (headers 5473ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1512ms (headers 1512ms)
- trace: /api/trips/code/590346 200 done 1517ms (headers 1517ms)
- trace: /api/trips/code/590346 200 done 4880ms (headers 4879ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1470ms (headers 1470ms)
- trace: /api/trips/code/590346 200 done 1470ms (headers 1470ms)
- trace: /api/trips/code/590346 200 done 6592ms (headers 6592ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/354415 200 done 2935ms (headers 2935ms)
- trace: /api/trips/code/425718 200 done 4226ms (headers 4225ms)
- trace: /api/trips/code/425250 200 done 4467ms (headers 4466ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/354415 200 done 4287ms (headers 4286ms)
- trace: /api/trips/code/425718 200 done 4531ms (headers 4530ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/973094`
- trace: /api/trips/code/973094/photos 200 done 1434ms (headers 1429ms)
- trace: /api/trips/code/973094 200 done 1720ms (headers 1715ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/354415 200 done 2749ms (headers 2749ms)
- trace: /api/trips/code/425718 200 done 2974ms (headers 2974ms)
- trace: /api/trips/code/425250 200 done 3207ms (headers 3206ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/354415 200 done 3948ms (headers 3948ms)
- trace: /api/trips/code/425718 200 done 4199ms (headers 4199ms)
- trace: /api/trips/code/425250 200 done 4438ms (headers 4435ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/973094`
- trace: /api/trips/code/973094 200 done 1011ms (headers 1010ms)
- trace: /api/trips/code/973094/photos 200 done 1397ms (headers 1396ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/354415 200 done 2635ms (headers 2634ms)
- trace: /api/trips/code/425718 200 done 2894ms (headers 2893ms)
- trace: /api/trips/code/425250 200 done 3190ms (headers 3188ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/973094`
- trace: /api/trips/code/973094 200 done 946ms (headers 943ms)
- trace: /api/trips/code/973094/photos 200 done 2241ms (headers 2240ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg

## web-glow `/trip/973094`
- trace: /api/trips/code/973094 200 done 996ms (headers 995ms)
- trace: /api/trips/code/973094/photos 200 done 2822ms (headers 2820ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/973094?ask=flag`
- trace: /api/trips/code/973094 200 done 1697ms (headers 1697ms)
- trace: /api/trips/code/973094/photos 200 done 2658ms (headers 2657ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/973094?ask=ear`
- trace: /api/trips/code/973094/photos 200 done 2023ms (headers 2022ms)
- trace: /api/trips/code/973094 200 done 2427ms (headers 2388ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/973094?ask=tail`
- trace: /api/trips/code/973094 200 done 1799ms (headers 1798ms)
- trace: /api/trips/code/973094/photos 200 done 3112ms (headers 3111ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/973094?ask=old`
- trace: /api/trips/code/973094 200 done 1550ms (headers 1550ms)
- trace: /api/trips/code/973094/photos 200 done 3076ms (headers 3052ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/973094`
- trace: /api/trips/code/973094 200 done 1428ms (headers 1427ms)
- trace: /api/trips/code/973094/photos 200 done 2457ms (headers 2457ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/973094`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/973094 200 done 2447ms (headers 2447ms)
- trace: /api/trips/code/973094/photos 200 done 2456ms (headers 2456ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/973094`
- trace: /api/trips/code/973094/photos 200 done 1862ms (headers 1862ms)
- trace: /api/trips/code/973094 200 done 2822ms (headers 2822ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
