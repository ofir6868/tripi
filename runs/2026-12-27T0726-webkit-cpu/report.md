# QA walk · 2026-12-27 06:56 UTC

site https://tripmaker.co.il · engine webkit · owner trip 581618 (deleted after)

## ✓ every step was done

**43 different findings** (76 sightings): overlap 11, english 5, mixed-row 1, cut-text 3, too-many-choices 1, empty-fold 5, route-buried 3, below-dock 3, under-status-bar 11

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone and 1 more scenes

### R12 cut-text
- span.cl-notetext "במסלול יש כמה אתרים עם כניסה מתוזמנת ומכ" — screens/31-checklist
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
- button.map-btn.map-back "חזרה למסלול" ⟷ button.map-day.no-pins "יום 5 ג׳" — lands/map-day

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

## screens `/my`
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/405066 200 done 10037ms (headers 10037ms)
- trace: /api/trips/code/626436 200 done 10357ms (headers 10356ms)
- trace: /api/trips/code/852785 200 done 10609ms (headers 10609ms)
- trace: /api/trips/code/852785 200 done 29680ms (headers 29679ms)
- trace: /api/trips/code/852785/photos 200 done 29933ms (headers 29933ms)
- trace: /api/trips/code/931383 200 done 38991ms (headers 38991ms)
- trace: /api/trips/code/931383/photos 200 done 39733ms (headers 39733ms)
- trace: /api/trips/code/852785 200 done 47530ms (headers 47530ms)
- trace: /api/trips/code/852785/photos 200 done 48144ms (headers 48144ms)
- trace: /api/trips/code/852785 200 done 52788ms (headers 52788ms)
- trace: /api/trips/code/852785 200 done 57000ms (headers 56999ms)
- trace: /api/trips/code/852785/photos 200 done 57275ms (headers 57275ms)
- trace: /api/trips/code/852785 200 done 69956ms (headers 69956ms)
- trace: /api/trips/code/852785/photos 200 done 70168ms (headers 70166ms)
- trace: /api/trips/code/852785 200 done 83348ms (headers 83345ms)
- trace: /api/trips/code/852785/photos 200 done 83707ms (headers 83707ms)
- trace: /api/trips/code/852785/photos 200 done 100063ms (headers 100062ms)
- trace: /api/trips/code/852785 200 done 100566ms (headers 100564ms)
- trace: /api/trips/code/852785 200 done 121501ms (headers 121498ms)
- trace: /api/trips/code/852785/photos 200 done 121657ms (headers 121652ms)
- trace: /api/trips/code/852785 200 done 134293ms (headers 134293ms)
- trace: /api/trips/code/852785/photos 200 done 134363ms (headers 134362ms)
- trace: /api/trips/code/852785 200 done 146143ms (headers 146143ms)
- trace: /api/trips/code/852785/photos 200 done 146300ms (headers 146299ms)
- trace: /api/trips/code/852785 200 done 161186ms (headers 161186ms)
- trace: /api/trips/code/852785/photos 200 done 161948ms (headers 161948ms)
- trace: /api/trips/code/852785 200 done 170938ms (headers 170938ms)
- trace: /api/trips/code/852785/photos 200 done 171124ms (headers 171121ms)
- trace: /api/trips/code/852785 200 done 185165ms (headers 185165ms)
- trace: /api/trips/code/852785/photos 200 done 185360ms (headers 185360ms)
- trace: /api/trips/code/852785 200 done 195782ms (headers 195782ms)
- trace: /api/trips/code/852785/photos 200 done 195878ms (headers 195878ms)
- trace: /api/trips/code/852785 200 done 205453ms (headers 205453ms)
- trace: /api/trips/code/852785/photos 200 done 205641ms (headers 205637ms)
- trace: /api/trips/code/852785 200 done 211709ms (headers 211709ms)
- trace: /api/trips/code/852785/photos 200 done 211865ms (headers 211865ms)
- trace: /api/trips/code/852785 200 done 218304ms (headers 218303ms)
- trace: /api/trips/code/852785/photos 200 done 218878ms (headers 218878ms)
- trace: /api/trips/code/852785 200 done 224478ms (headers 224477ms)
- trace: /api/trips/code/852785/photos 200 done 224682ms (headers 224681ms)
- trace: /api/trips/code/852785 200 done 234734ms (headers 234734ms)
- trace: /api/trips/code/852785/photos 200 done 235554ms (headers 235553ms)
- trace: /api/trips/code/852785 200 done 241738ms (headers 241737ms)
- trace: /api/trips/code/852785/photos 200 done 241933ms (headers 241933ms)
- trace: /api/trips/code/852785 200 done 252846ms (headers 252846ms)
- trace: /api/trips/code/852785/photos 200 done 253013ms (headers 253013ms)
- trace: /api/trips/code/852785 200 done 259701ms (headers 259700ms)
- trace: /api/trips/code/852785/photos 200 done 259869ms (headers 259869ms)
- trace: /api/trips/code/626436 200 done 266207ms (headers 266207ms)
- trace: /api/trips/code/626436/photos 200 done 266382ms (headers 266382ms)
- trace: /api/trips/code/626436 200 done 273831ms (headers 273831ms)
- trace: /api/trips/code/405066 200 done 274937ms (headers 274936ms)
- trace: /api/trips/code/405066/photos 200 done 275095ms (headers 275095ms)
- trace: /api/trips/code/626436 200 done 283370ms (headers 283369ms)
- trace: /api/trips/code/626436/photos 200 done 283898ms (headers 283898ms)
- trace: /api/trips/code/852785 200 done 297227ms (headers 297227ms)
- trace: /api/trips/code/852785/photos 200 done 297667ms (headers 297667ms)
- trace: /api/trips/code/852785 200 done 308713ms (headers 308712ms)
- trace: /api/trips/code/852785/photos 200 done 308882ms (headers 308881ms)
- trace: /api/trips/code/852785 200 done 318583ms (headers 318583ms)
- trace: /api/trips/code/852785/photos 200 done 319190ms (headers 319190ms)
- trace: /api/trips/code/852785 200 done 331637ms (headers 331634ms)
- trace: /api/trips/code/852785/photos 200 done 332434ms (headers 332434ms)
- trace: /api/trips/code/852785 200 done 337438ms (headers 337437ms)
- trace: /api/trips/code/852785/photos 200 done 337959ms (headers 337959ms)
- trace: /api/trips/code/590346 200 done 353610ms (headers 353609ms)
- trace: /api/trips/code/590346/photos 200 done 354568ms (headers 354568ms)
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
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/2/0 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/2/1 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/2/2 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/2/3 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/3/0 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/3/1 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/3/2 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/3/3 due to access control checks.
- request: 401 /api/auth/back
- trace: /api/trips/code/389505/photos 200 done 9776ms (headers 9776ms)
- trace: /api/trips/code/389505 200 done 10302ms (headers 10298ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 849ms (headers 849ms)
- trace: /api/trips/code/731502/photos 200 done 877ms (headers 876ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner-tabs `/trip/581618`
- trace: /api/trips/code/581618/photos 200 done 805ms (headers 805ms)
- trace: /api/trips/code/581618 200 done 1284ms (headers 1284ms)
- trace: /api/trips/code/581618 200 done 7564ms (headers 7562ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/581618`
- trace: /api/trips/code/581618 200 done 1304ms (headers 1303ms)
- trace: /api/trips/code/581618/photos 200 done 1633ms (headers 1316ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/581618`
- trace: /api/trips/code/581618 200 done 680ms (headers 680ms)
- trace: /api/trips/code/581618/photos 200 done 985ms (headers 985ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/581618`
- trace: /api/trips/code/581618 200 done 1499ms (headers 1499ms)
- trace: /api/trips/code/581618/photos 200 done 4430ms (headers 4429ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/581618`
- trace: /api/trips/code/581618 200 done 1208ms (headers 1208ms)
- trace: /api/trips/code/581618/photos 200 done 1983ms (headers 1983ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/581618`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/581618 200 done 1330ms (headers 1329ms)
- trace: /api/trips/code/581618/photos 200 done 2020ms (headers 2020ms)
- trace: /api/trips/code/581618/photos 200 done 24990ms (headers 24989ms)
- trace: /api/trips/code/581618 200 done 27951ms (headers 27950ms)
- trace: files POST 200 {"id":61,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/581618/photos 200 done 31393ms (headers 31393ms)
- trace: /api/trips/code/581618 200 done 33430ms (headers 33430ms)
- trace: /api/trips/code/581618 200 done 38873ms (headers 38873ms)
- trace: /api/trips/code/581618/photos 200 done 38885ms (headers 38883ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/581618`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/581618 200 done 804ms (headers 803ms)
- trace: /api/trips/code/581618/photos 200 done 1097ms (headers 1096ms)
- trace: /api/trips/code/581618/photos 200 done 17242ms (headers 17242ms)
- trace: /api/trips/code/581618 200 done 17642ms (headers 17641ms)
- trace: /api/trips/code/581618 200 done 32075ms (headers 32069ms)
- trace: /api/trips/code/581618 200 done 35621ms (headers 35621ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/405066 200 done 2103ms (headers 2103ms)
- trace: /api/trips/code/626436 200 done 2342ms (headers 2342ms)
- trace: /api/trips/code/852785 200 done 2602ms (headers 2601ms)
- trace: /api/trips/code/194730 200 done 4623ms (headers 4622ms)
- trace: /api/trips/code/194730/photos 200 done 4997ms (headers 4997ms)
- trace: /api/trips/code/194730 200 done 11144ms (headers 11144ms)
- trace: /api/trips/code/495633 200 done 29013ms (headers 29012ms)
- trace: /api/trips/code/495633/photos 200 done 29809ms (headers 29809ms)
- trace: /api/trips/code/495633 200 done 36025ms (headers 36023ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=13.7999&longitude=100.5506&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=18.787&longitude=98.9866&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=19.8903&longitude=102.137&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=21.0293&longitude=105.8355&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=17.9706&longitude=102.6187&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.9139&longitude=108.3405&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.49&longitude=101.41&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/405066 200 done 1961ms (headers 1960ms)
- trace: /api/trips/code/626436 200 done 2191ms (headers 2190ms)
- trace: /api/trips/code/852785 200 done 2475ms (headers 2475ms)
- trace: /api/trips/code/362262 200 done 5581ms (headers 5581ms)
- trace: /api/trips/code/362262/photos 200 done 6343ms (headers 6343ms)
- trace: /api/trips/code/362262 200 done 12787ms (headers 12787ms)
- trace: /api/trips/code/362262 200 done 38095ms (headers 38094ms)
- trace: /api/trips/code/362262 200 done 46791ms (headers 46790ms)
- trace: /api/trips/code/362262 200 done 51804ms (headers 51804ms)
- trace: /api/trips/code/362262 200 done 61812ms (headers 61811ms)
- trace: /api/trips/code/882549 200 done 107208ms (headers 107208ms)
- trace: /api/trips/code/882549/photos 200 done 107740ms (headers 107740ms)
- trace: /api/trips/code/882549 200 done 116899ms (headers 116899ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/581618`
- trace: /api/trips/code/581618 200 done 846ms (headers 846ms)
- trace: /api/trips/code/581618/photos 200 done 1164ms (headers 1163ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/581618`
- trace: /api/trips/code/581618/photos 200 done 1501ms (headers 1499ms)
- trace: /api/trips/code/581618 200 done 2664ms (headers 2661ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/581618`
- trace: /api/trips/code/581618/photos 200 done 963ms (headers 961ms)
- trace: /api/trips/code/581618 200 done 1631ms (headers 1630ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/581618`
- trace: /api/trips/code/581618 200 done 843ms (headers 843ms)
- trace: /api/trips/code/581618/photos 200 done 1116ms (headers 1116ms)
- trace: /api/trips/code/581618 200 done 21176ms (headers 21174ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/405066 200 done 2253ms (headers 2253ms)
- trace: /api/trips/code/626436 200 done 2495ms (headers 2494ms)
- trace: /api/trips/code/852785 200 done 2735ms (headers 2735ms)
- trace: /api/trips/code/152123 200 done 6285ms (headers 6285ms)
- trace: /api/trips/code/152123/photos 200 done 6522ms (headers 6518ms)
- trace: /api/trips/code/152123 200 done 12806ms (headers 12805ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/581618`
- trace: /api/trips/code/581618/photos 200 done 953ms (headers 952ms)
- trace: /api/trips/code/581618 200 done 1631ms (headers 1631ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/581618`
- trace: /api/trips/code/581618 200 done 765ms (headers 764ms)
- trace: /api/trips/code/581618/photos 200 done 1026ms (headers 1025ms)
- shots: trip-owner-toggle--toggle-tap-max-12ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/581618`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/581618 200 done 840ms (headers 839ms)
- trace: /api/trips/code/581618/photos 200 done 1063ms (headers 1059ms)
- trace: /api/trips/code/581618/photos 200 done 67348ms (headers 67348ms)
- trace: /api/trips/code/581618 200 done 67704ms (headers 67704ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/581618`
- trace: /api/trips/code/581618 200 done 906ms (headers 906ms)
- trace: /api/trips/code/581618/photos 200 done 1183ms (headers 1183ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1458ms (headers 1457ms)
- trace: /api/trips/code/590346/photos 200 done 2680ms (headers 2680ms)
- trace: /api/trips/code/590346 200 done 5211ms (headers 5211ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/581618`
- trace: /api/trips/code/581618 200 done 706ms (headers 705ms)
- trace: /api/trips/code/581618/photos 200 done 1466ms (headers 1466ms)
- trace: /api/trips/code/581618 200 done 5560ms (headers 5560ms)
- trace: /api/trips/code/581618/photos 200 done 10925ms (headers 10922ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/405066 200 done 2133ms (headers 2133ms)
- trace: /api/trips/code/626436 200 done 2367ms (headers 2367ms)
- trace: /api/trips/code/852785 200 done 2593ms (headers 2593ms)
- trace: /api/trips/code/332066 200 done 6483ms (headers 6479ms)
- trace: /api/trips/code/332066/photos 200 done 6965ms (headers 6965ms)
- trace: /api/trips/code/500885 200 done 18798ms (headers 18798ms)
- trace: /api/trips/code/500885/photos 200 done 19087ms (headers 19087ms)
- trace: /api/trips/code/176310 200 done 31777ms (headers 31776ms)
- trace: /api/trips/code/176310/photos 200 done 32125ms (headers 32125ms)
- trace: /api/trips/code/176310 200 done 37568ms (headers 37568ms)
- trace: /api/trips/code/495090 200 done 43913ms (headers 43912ms)
- trace: /api/trips/code/495090/photos 200 done 43915ms (headers 43915ms)
- trace: /api/trips/code/495090 200 done 50968ms (headers 50968ms)
- trace: /api/trips/code/675963 200 done 57771ms (headers 57771ms)
- trace: /api/trips/code/675963/photos 200 done 57772ms (headers 57772ms)
- trace: /api/trips/code/675963 200 done 64614ms (headers 64614ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/581618`
- trace: /api/trips/code/581618 200 done 895ms (headers 895ms)
- trace: /api/trips/code/581618/photos 200 done 1162ms (headers 1162ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/581618`
- trace: /api/trips/code/581618/photos 200 done 1451ms (headers 1450ms)
- trace: /api/trips/code/581618 200 done 2387ms (headers 2387ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/581618`
- trace: /api/trips/code/581618 200 done 648ms (headers 647ms)
- trace: /api/trips/code/581618/photos 200 done 894ms (headers 892ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/581618#recs`
- trace: /api/trips/code/581618/photos 200 done 1586ms (headers 1585ms)
- trace: /api/trips/code/581618 200 done 1848ms (headers 1848ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1657ms (headers 1657ms)
- trace: /api/trips/code/590346/photos 200 done 2186ms (headers 2185ms)
- trace: /api/trips/code/590346 200 done 5244ms (headers 5243ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 929ms (headers 929ms)
- trace: /api/trips/code/590346/photos 200 done 929ms (headers 929ms)
- trace: /api/trips/code/590346 200 done 4269ms (headers 4269ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 835ms (headers 834ms)
- trace: /api/trips/code/590346/photos 200 done 1856ms (headers 1855ms)
- trace: /api/trips/code/590346 200 done 5329ms (headers 5329ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/405066 200 done 2234ms (headers 2234ms)
- trace: /api/trips/code/626436 200 done 2477ms (headers 2477ms)
- trace: /api/trips/code/852785 200 done 2712ms (headers 2712ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/405066 200 done 2396ms (headers 2396ms)
- trace: /api/trips/code/626436 200 done 2635ms (headers 2634ms)
- trace: /api/trips/code/852785 200 done 2864ms (headers 2864ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/581618`
- trace: /api/trips/code/581618 200 done 1551ms (headers 1551ms)
- trace: /api/trips/code/581618/photos 200 done 1773ms (headers 1773ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/405066 200 done 2396ms (headers 2395ms)
- trace: /api/trips/code/626436 200 done 2637ms (headers 2637ms)
- trace: /api/trips/code/852785 200 done 2867ms (headers 2866ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/405066 200 done 2697ms (headers 2696ms)
- trace: /api/trips/code/626436 200 done 2958ms (headers 2956ms)
- trace: /api/trips/code/852785 200 done 3312ms (headers 3311ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/581618`
- trace: /api/trips/code/581618 200 done 769ms (headers 768ms)
- trace: /api/trips/code/581618/photos 200 done 1678ms (headers 1677ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/405066 200 done 2354ms (headers 2354ms)
- trace: /api/trips/code/626436 200 done 2586ms (headers 2585ms)
- trace: /api/trips/code/852785 200 done 2832ms (headers 2831ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/581618`
- trace: /api/trips/code/581618 200 done 1436ms (headers 1436ms)
- trace: /api/trips/code/581618/photos 200 done 1444ms (headers 1444ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/581618`
- trace: /api/trips/code/581618 200 done 1721ms (headers 1718ms)
- trace: /api/trips/code/581618/photos 200 done 1728ms (headers 1728ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/581618`
- trace: /api/trips/code/581618 200 done 735ms (headers 734ms)
- trace: /api/trips/code/581618/photos 200 done 994ms (headers 988ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/581618`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/581618 200 done 1512ms (headers 1510ms)
- trace: /api/trips/code/581618/photos 200 done 2217ms (headers 2217ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/581618`
- trace: /api/trips/code/581618 200 done 2004ms (headers 2002ms)
- trace: /api/trips/code/581618/photos 200 done 2079ms (headers 2079ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
