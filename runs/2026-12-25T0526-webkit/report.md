# QA walk · 2026-12-25 04:49 UTC

site https://tripmaker.co.il · engine webkit · owner trip 541215 (deleted after)

## ✗ 3 failed steps
- **trip-owner-rain**: rainDay: no rain line; day chips: ☁️ 13°
- **map-wide**: mapWide: page.setViewportSize: Target page, context or browser has been closed
- **trip-owner-fast-add**: fastAddStop: locator.click: Timeout 6000ms exceeded.

**45 different findings** (81 sightings): overlap 16, english 5, mixed-row 2, cut-text 3, empty-fold 5, too-many-choices 1, route-buried 2, under-status-bar 10, below-dock 1

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone and 1 more scenes

### R15 below-dock
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit
- button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed — trip-owner-ready/next-tapped and 1 more scenes

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R12 cut-text
- span.cl-notetext "הכניסה לגלריה מוגבלת למועדים ולקיבולת, ו" — screens/31-checklist
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/23-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/26-reminders
- span.nb-sum "Sculpture by Gian Lorenzo Bernini": "Sculpture by Gian Lorenzo Bernini" — screens/34-nearby
- span.day-chip.day-hotel "צ'ק-אין · Hotel Gracery Shinjuku": "צ'ק-אין · Hotel Gracery Shinjuku" — trip-owner-ready/first-screen

### R4 empty-fold
- only 0% of the first screen has content — trip-owner-transit/row-after
- only 30% of the first screen has content — lands/map-day and 2 more scenes
- only 25% of the first screen has content — lands/map and 1 more scenes
- only 40% of the first screen has content — web-map/map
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
- a.sc-map "מפה" top 16 < 59 — ask-ear/bubble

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
- trace: /api/trips/code/709052 200 done 13431ms (headers 13429ms)
- trace: /api/trips/code/258764 200 done 13710ms (headers 13709ms)
- trace: /api/trips/code/655188 200 done 13998ms (headers 13998ms)
- trace: /api/trips/code/655188 200 done 38515ms (headers 38515ms)
- trace: /api/trips/code/655188/photos 200 done 38608ms (headers 38562ms)
- trace: /api/trips/code/827779 200 done 48396ms (headers 48395ms)
- trace: /api/trips/code/827779/photos 200 done 49382ms (headers 49381ms)
- trace: /api/trips/code/827779 200 done 56822ms (headers 56822ms)
- trace: /api/trips/code/655188/photos 200 done 58158ms (headers 58155ms)
- trace: /api/trips/code/655188 200 done 58915ms (headers 58915ms)
- trace: /api/trips/code/655188/photos 200 done 59580ms (headers 59579ms)
- trace: /api/trips/code/655188 200 done 63776ms (headers 63776ms)
- trace: /api/trips/code/655188 200 done 73060ms (headers 73060ms)
- trace: /api/trips/code/655188/photos 200 done 73060ms (headers 73060ms)
- trace: /api/trips/code/655188 200 done 86452ms (headers 86451ms)
- trace: /api/trips/code/655188/photos 200 done 86666ms (headers 86666ms)
- trace: /api/trips/code/655188 200 done 101788ms (headers 101770ms)
- trace: /api/trips/code/655188/photos 200 done 101858ms (headers 101858ms)
- trace: /api/trips/code/655188 200 done 118152ms (headers 118152ms)
- trace: /api/trips/code/655188/photos 200 done 118270ms (headers 118269ms)
- trace: /api/trips/code/655188 200 done 139993ms (headers 139982ms)
- trace: /api/trips/code/655188/photos 200 done 139993ms (headers 139993ms)
- trace: /api/trips/code/655188 200 done 154602ms (headers 154601ms)
- trace: /api/trips/code/655188/photos 200 done 154607ms (headers 154607ms)
- trace: /api/trips/code/655188/photos 200 done 167778ms (headers 167777ms)
- trace: /api/trips/code/655188 200 done 168461ms (headers 168461ms)
- trace: /api/trips/code/655188 200 done 186305ms (headers 186305ms)
- trace: /api/trips/code/655188/photos 200 done 186312ms (headers 186311ms)
- trace: /api/trips/code/655188 200 done 198068ms (headers 198068ms)
- trace: /api/trips/code/655188/photos 200 done 198202ms (headers 198202ms)
- trace: /api/trips/code/655188 200 done 215775ms (headers 215775ms)
- trace: /api/trips/code/655188/photos 200 done 215950ms (headers 215945ms)
- trace: /api/trips/code/655188/photos 200 done 229079ms (headers 229079ms)
- trace: /api/trips/code/655188 200 done 230034ms (headers 230031ms)
- trace: /api/trips/code/655188 200 done 240285ms (headers 240285ms)
- trace: /api/trips/code/655188/photos 200 done 240729ms (headers 240727ms)
- trace: /api/trips/code/655188/photos 200 done 247208ms (headers 247207ms)
- trace: /api/trips/code/655188 200 done 247587ms (headers 247585ms)
- trace: /api/trips/code/655188 200 done 253911ms (headers 253911ms)
- trace: /api/trips/code/655188/photos 200 done 254057ms (headers 254057ms)
- trace: /api/trips/code/655188 200 done 261273ms (headers 261272ms)
- trace: /api/trips/code/655188/photos 200 done 261356ms (headers 261355ms)
- trace: /api/trips/code/655188 200 done 273632ms (headers 273626ms)
- trace: /api/trips/code/655188/photos 200 done 273727ms (headers 273727ms)
- trace: /api/trips/code/655188 200 done 280516ms (headers 280516ms)
- trace: /api/trips/code/655188/photos 200 done 280695ms (headers 280695ms)
- trace: /api/trips/code/655188 200 done 295076ms (headers 295076ms)
- trace: /api/trips/code/655188/photos 200 done 295964ms (headers 295961ms)
- trace: /api/trips/code/655188 200 done 302186ms (headers 302186ms)
- trace: /api/trips/code/655188/photos 200 done 302330ms (headers 302329ms)
- trace: /api/trips/code/258764 200 done 308558ms (headers 308558ms)
- trace: /api/trips/code/258764/photos 200 done 308728ms (headers 308727ms)
- trace: /api/trips/code/258764 200 done 315450ms (headers 315450ms)
- trace: /api/trips/code/709052 200 done 318488ms (headers 318487ms)
- trace: /api/trips/code/709052/photos 200 done 318634ms (headers 318633ms)
- trace: /api/trips/code/258764 200 done 327606ms (headers 327604ms)
- trace: /api/trips/code/258764/photos 200 done 327744ms (headers 327743ms)
- trace: /api/trips/code/655188/photos 200 done 344206ms (headers 344206ms)
- trace: /api/trips/code/655188 200 done 344251ms (headers 344251ms)
- trace: /api/trips/code/655188 200 done 358908ms (headers 358907ms)
- trace: /api/trips/code/655188/photos 200 done 359131ms (headers 359131ms)
- trace: /api/trips/code/655188 200 done 369439ms (headers 369439ms)
- trace: /api/trips/code/655188/photos 200 done 369718ms (headers 369718ms)
- trace: /api/trips/code/655188 200 done 384600ms (headers 384594ms)
- trace: /api/trips/code/655188/photos 200 done 385429ms (headers 385429ms)
- trace: /api/trips/code/655188 200 done 392213ms (headers 392213ms)
- trace: /api/trips/code/655188/photos 200 done 392353ms (headers 392347ms)
- trace: /api/trips/code/590346 200 done 409643ms (headers 409643ms)
- trace: /api/trips/code/590346/photos 200 done 410264ms (headers 410252ms)
- trace: /api/trips/code/590346 200 done 413673ms (headers 413673ms)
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
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/3/2 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/3/3 due to access control checks.
- console: pageerror: /tripmaker.co.il/api/trips/code/279658 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.9&longitude=12.49&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/2/0 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/2/1 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/2/2 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/2/3 due to access control checks.
- request: 401 /api/auth/back
- trace: /api/trips/code/279658 200 done 10511ms (headers 10511ms)
- trace: /api/trips/code/279658/photos 200 done 11196ms (headers 11196ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 846ms (headers 845ms)
- trace: /api/trips/code/731502/photos 200 done 1100ms (headers 1099ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/541215`
- trace: /api/trips/code/541215 200 done 962ms (headers 961ms)
- trace: /api/trips/code/541215/photos 200 done 1393ms (headers 1393ms)
- trace: /api/trips/code/541215 200 done 8725ms (headers 8721ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/541215`
- trace: /api/trips/code/541215 200 done 1521ms (headers 1521ms)
- trace: /api/trips/code/541215/photos 200 done 3022ms (headers 3021ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/541215`
- trace: /api/trips/code/541215/photos 200 done 1617ms (headers 1616ms)
- trace: /api/trips/code/541215 200 done 2058ms (headers 2058ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/541215`
- trace: /api/trips/code/541215 200 done 1957ms (headers 1957ms)
- trace: /api/trips/code/541215/photos 200 done 3525ms (headers 3524ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/541215`
- trace: /api/trips/code/541215 200 done 2255ms (headers 2254ms)
- trace: /api/trips/code/541215/photos 200 done 5608ms (headers 5607ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/541215`
- trace: /api/trips/code/541215 200 done 1605ms (headers 1605ms)
- trace: /api/trips/code/541215/photos 200 done 2351ms (headers 2351ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/541215`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/541215 200 done 1587ms (headers 1586ms)
- trace: /api/trips/code/541215/photos 200 done 3091ms (headers 3084ms)
- trace: /api/trips/code/541215/photos 200 done 31061ms (headers 31061ms)
- trace: /api/trips/code/541215 200 done 31090ms (headers 31090ms)
- trace: files POST 200 {"id":48,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/541215/photos 200 done 36105ms (headers 36104ms)
- trace: /api/trips/code/541215 200 done 37728ms (headers 37728ms)
- trace: /api/trips/code/541215 200 done 44315ms (headers 44315ms)
- trace: /api/trips/code/541215/photos 200 done 45312ms (headers 45312ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/541215`
- trace: /api/trips/code/541215 200 done 827ms (headers 826ms)
- trace: /api/trips/code/541215/photos 200 done 999ms (headers 998ms)
- trace: /api/trips/code/541215 200 done 9612ms (headers 9610ms)
- trace: /api/trips/code/541215/photos 200 done 9821ms (headers 9820ms)
- shots: trip-owner-rain--no-line.jpg

## weather-towns `/my`
- trace: /api/trips/code/709052 200 done 2773ms (headers 2773ms)
- trace: /api/trips/code/258764 200 done 3049ms (headers 3049ms)
- trace: /api/trips/code/655188 200 done 3334ms (headers 3334ms)
- trace: /api/trips/code/111808/photos 200 done 8081ms (headers 8081ms)
- trace: /api/trips/code/111808 200 done 8087ms (headers 8087ms)
- trace: /api/trips/code/111808 200 done 15708ms (headers 15708ms)
- trace: /api/trips/code/532817 200 done 37122ms (headers 37122ms)
- trace: /api/trips/code/532817/photos 200 done 38473ms (headers 38467ms)
- trace: /api/trips/code/532817 200 done 44455ms (headers 44454ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=13.7999&longitude=100.5506&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=18.787&longitude=98.9866&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=19.8903&longitude=102.137&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=21.0293&longitude=105.8355&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=17.9706&longitude=102.6187&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.9139&longitude=108.3405&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.49&longitude=101.41&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/709052 200 done 3234ms (headers 3234ms)
- trace: /api/trips/code/258764 200 done 3499ms (headers 3498ms)
- trace: /api/trips/code/655188 200 done 3773ms (headers 3772ms)
- trace: /api/trips/code/685360/photos 200 done 7655ms (headers 7654ms)
- trace: /api/trips/code/685360 200 done 7781ms (headers 7778ms)
- trace: /api/trips/code/685360 200 done 16113ms (headers 16113ms)
- trace: /api/trips/code/685360 200 done 46203ms (headers 46203ms)
- trace: /api/trips/code/685360 200 done 56270ms (headers 56269ms)
- trace: /api/trips/code/685360 200 done 60411ms (headers 60410ms)
- trace: /api/trips/code/685360 200 done 71564ms (headers 71564ms)
- trace: /api/trips/code/423074 200 done 128365ms (headers 128365ms)
- trace: /api/trips/code/423074/photos 200 done 129511ms (headers 129511ms)
- trace: /api/trips/code/423074 200 done 136327ms (headers 136326ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/541215`
- trace: /api/trips/code/541215 200 done 825ms (headers 824ms)
- trace: /api/trips/code/541215/photos 200 done 2351ms (headers 2333ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/541215`
- trace: /api/trips/code/541215/photos 200 done 1815ms (headers 1814ms)
- trace: /api/trips/code/541215 200 done 2100ms (headers 2100ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/541215`
- trace: /api/trips/code/541215 200 done 984ms (headers 984ms)
- trace: /api/trips/code/541215/photos 200 done 1296ms (headers 1295ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/541215`
- trace: /api/trips/code/541215/photos 200 done 1805ms (headers 1803ms)
- trace: /api/trips/code/541215 200 done 2180ms (headers 2179ms)
- trace: /api/trips/code/541215 200 done 35801ms (headers 35801ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/709052 200 done 3937ms (headers 3935ms)
- trace: /api/trips/code/258764 200 done 4199ms (headers 4198ms)
- trace: /api/trips/code/655188 200 done 5239ms (headers 5238ms)
- trace: /api/trips/code/341058 200 done 6429ms (headers 6428ms)
- trace: /api/trips/code/341058/photos 200 done 6966ms (headers 6966ms)
- trace: /api/trips/code/341058 200 done 12712ms (headers 12712ms)
- trace: /api/trips/code/341058 200 done 15077ms (headers 15077ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/541215`
- trace: /api/trips/code/541215 200 done 1044ms (headers 1044ms)
- trace: /api/trips/code/541215/photos 200 done 1125ms (headers 1124ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/541215`
- trace: /api/trips/code/541215 200 done 983ms (headers 983ms)
- trace: /api/trips/code/541215/photos 200 done 2559ms (headers 2546ms)
- shots: trip-owner-toggle--toggle-tap-max-24ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/541215`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/541215/photos 200 done 1775ms (headers 1774ms)
- trace: /api/trips/code/541215 200 done 2286ms (headers 2276ms)
- trace: /api/trips/code/541215 200 done 78037ms (headers 78037ms)
- trace: /api/trips/code/541215/photos 200 done 78199ms (headers 78197ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/541215`
- trace: /api/trips/code/541215 200 done 1706ms (headers 1705ms)
- trace: /api/trips/code/541215/photos 200 done 2051ms (headers 2051ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1010ms (headers 1009ms)
- trace: /api/trips/code/590346/photos 200 done 2536ms (headers 2536ms)
- trace: /api/trips/code/590346 200 done 5088ms (headers 5088ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/541215`
- trace: /api/trips/code/541215 200 done 957ms (headers 956ms)
- trace: /api/trips/code/541215/photos 200 done 1941ms (headers 1941ms)
- shots: 

## map-odd `/my`
- console: pageerror: /tripmaker.co.il/api/trips/code/936483/day-recs due to access control checks.
- trace: /api/trips/code/709052 200 done 2589ms (headers 2589ms)
- trace: /api/trips/code/258764 200 done 2863ms (headers 2862ms)
- trace: /api/trips/code/655188 200 done 3688ms (headers 3687ms)
- trace: /api/trips/code/328619 200 done 7174ms (headers 7174ms)
- trace: /api/trips/code/328619/photos 200 done 7836ms (headers 7836ms)
- trace: /api/trips/code/328619 200 done 13216ms (headers 13213ms)
- trace: /api/trips/code/936483/photos 200 done 21565ms (headers 21564ms)
- trace: /api/trips/code/936483 200 done 21828ms (headers 21828ms)
- trace: /api/trips/code/936483 200 done 28027ms (headers 28026ms)
- trace: /api/trips/code/623123 200 done 36199ms (headers 36199ms)
- trace: /api/trips/code/623123/photos 200 done 36890ms (headers 36890ms)
- trace: /api/trips/code/623123 200 done 42513ms (headers 42513ms)
- trace: /api/trips/code/341815 200 done 50752ms (headers 50752ms)
- trace: /api/trips/code/341815/photos 200 done 51028ms (headers 51028ms)
- trace: /api/trips/code/341815 200 done 59636ms (headers 59636ms)
- trace: /api/trips/code/452963 200 done 68085ms (headers 68083ms)
- trace: /api/trips/code/452963/photos 200 done 69145ms (headers 69145ms)
- trace: /api/trips/code/452963 200 done 76169ms (headers 76169ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/541215`
- trace: /api/trips/code/541215 200 done 928ms (headers 928ms)
- trace: /api/trips/code/541215/photos 200 done 1276ms (headers 1275ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/541215`
- trace: /api/trips/code/541215 200 done 1390ms (headers 1390ms)
- trace: /api/trips/code/541215/photos 200 done 1400ms (headers 1400ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/541215`
- trace: /api/trips/code/541215 200 done 1619ms (headers 1618ms)
- trace: /api/trips/code/541215/photos 200 done 2902ms (headers 2901ms)
- shots: 

## trip-owner-hash-recs `/trip/541215#recs`
- trace: /api/trips/code/541215 200 done 887ms (headers 886ms)
- trace: /api/trips/code/541215/photos 200 done 1543ms (headers 1543ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 2391ms (headers 2391ms)
- trace: /api/trips/code/590346/photos 200 done 3724ms (headers 3724ms)
- trace: /api/trips/code/590346 200 done 6573ms (headers 6573ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 1693ms (headers 1693ms)
- trace: /api/trips/code/590346/photos 200 done 1869ms (headers 1869ms)
- trace: /api/trips/code/590346 200 done 5871ms (headers 5871ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 1365ms (headers 1365ms)
- trace: /api/trips/code/590346/photos 200 done 1366ms (headers 1366ms)
- trace: /api/trips/code/590346 200 done 5458ms (headers 5458ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/709052 200 done 3201ms (headers 3200ms)
- trace: /api/trips/code/258764 200 done 3493ms (headers 3492ms)
- trace: /api/trips/code/655188 200 done 4329ms (headers 4326ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/709052 200 done 3888ms (headers 3884ms)
- trace: /api/trips/code/258764 200 done 4159ms (headers 4154ms)
- trace: /api/trips/code/655188 200 done 4462ms (headers 4462ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/541215`
- trace: /api/trips/code/541215 200 done 1118ms (headers 1117ms)
- trace: /api/trips/code/541215/photos 200 done 2521ms (headers 2521ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/709052 200 done 3255ms (headers 3253ms)
- trace: /api/trips/code/258764 200 done 3522ms (headers 3521ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/709052 200 done 4000ms (headers 3995ms)
- trace: /api/trips/code/258764 200 done 4274ms (headers 4271ms)
- trace: /api/trips/code/655188 200 done 4541ms (headers 4540ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/541215`
- trace: /api/trips/code/541215 200 done 1073ms (headers 1073ms)
- trace: /api/trips/code/541215/photos 200 done 1370ms (headers 1370ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/709052 200 done 2597ms (headers 2595ms)
- trace: /api/trips/code/258764 200 done 2868ms (headers 2867ms)
- trace: /api/trips/code/655188 200 done 3146ms (headers 3146ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/541215`
- trace: /api/trips/code/541215 200 done 822ms (headers 821ms)
- trace: /api/trips/code/541215/photos 200 done 1129ms (headers 1128ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg

## web-glow `/trip/541215`
- trace: /api/trips/code/541215 200 done 1064ms (headers 1060ms)
- trace: /api/trips/code/541215/photos 200 done 1167ms (headers 1166ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/541215?ask=flag`
- trace: /api/trips/code/541215 200 done 1787ms (headers 1786ms)
- trace: /api/trips/code/541215/photos 200 done 2628ms (headers 2599ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/541215?ask=ear`
- trace: /api/trips/code/541215 200 done 1348ms (headers 1347ms)
- trace: /api/trips/code/541215/photos 200 done 1581ms (headers 1581ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/541215?ask=tail`
- trace: /api/trips/code/541215 200 done 1708ms (headers 1707ms)
- trace: /api/trips/code/541215/photos 200 done 3360ms (headers 3304ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/541215?ask=old`
- trace: /api/trips/code/541215/photos 200 done 1814ms (headers 1814ms)
- trace: /api/trips/code/541215 200 done 2202ms (headers 2202ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/541215`
- trace: /api/trips/code/541215 200 done 1627ms (headers 1625ms)
- trace: /api/trips/code/541215/photos 200 done 2586ms (headers 2586ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/541215`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/541215 200 done 1749ms (headers 1748ms)
- trace: /api/trips/code/541215/photos 200 done 2974ms (headers 2974ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/541215`
- trace: /api/trips/code/541215 200 done 2358ms (headers 2352ms)
- trace: /api/trips/code/541215/photos 200 done 2365ms (headers 2364ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
