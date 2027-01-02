# QA walk · 2026-12-29 04:49 UTC

site https://tripmaker.co.il · engine webkit · owner trip 131148 (deleted after)

## ✓ every step was done

**42 different findings** (77 sightings): overlap 11, english 5, mixed-row 1, cut-text 3, too-many-choices 1, empty-fold 5, route-buried 3, below-dock 3, under-status-bar 10

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone and 1 more scenes

### R12 cut-text
- span.cl-notetext "הכרטיסים לקולוסיאום, למוזיאוני הוותיקן, " — screens/31-checklist
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.4 screens down — map-wide/first-screen
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R15 below-dock
- 33px of page below the dock, the floor covers 0px of 58 — map-wide/first-screen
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
- a.sc-map "מפה" top 16 < 59 — ask-flag/bubble and 1 more scenes
- a.sc-map "מפה" top -17 < 59 — ask-ear/bubble and 1 more scenes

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
- button.map-btn.map-back "חזרה למסלול" ⟷ button.map-day.no-pins "יום 5 ה׳" — lands/map-day

## screens `/my`
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/858127 200 done 12502ms (headers 12501ms)
- trace: /api/trips/code/154130 200 done 12785ms (headers 12776ms)
- trace: /api/trips/code/811452 200 done 13061ms (headers 13061ms)
- trace: /api/trips/code/811452 200 done 30849ms (headers 30849ms)
- trace: /api/trips/code/811452/photos 200 done 31361ms (headers 31361ms)
- trace: /api/trips/code/210508 200 done 41373ms (headers 41373ms)
- trace: /api/trips/code/210508/photos 200 done 41655ms (headers 41654ms)
- trace: /api/trips/code/811452 200 done 46330ms (headers 46328ms)
- trace: /api/trips/code/811452/photos 200 done 46781ms (headers 46780ms)
- trace: /api/trips/code/811452 200 done 51465ms (headers 51465ms)
- trace: /api/trips/code/811452 200 done 54955ms (headers 54954ms)
- trace: /api/trips/code/811452/photos 200 done 55250ms (headers 55250ms)
- trace: /api/trips/code/811452 200 done 67262ms (headers 67262ms)
- trace: /api/trips/code/811452/photos 200 done 68024ms (headers 68024ms)
- trace: /api/trips/code/811452 200 done 79497ms (headers 79497ms)
- trace: /api/trips/code/811452/photos 200 done 80410ms (headers 80409ms)
- trace: /api/trips/code/811452/photos 200 done 95374ms (headers 95374ms)
- trace: /api/trips/code/811452 200 done 95547ms (headers 95547ms)
- trace: /api/trips/code/811452 200 done 112428ms (headers 112428ms)
- trace: /api/trips/code/811452/photos 200 done 112824ms (headers 112823ms)
- trace: /api/trips/code/811452 200 done 122889ms (headers 122889ms)
- trace: /api/trips/code/811452/photos 200 done 123319ms (headers 123319ms)
- trace: /api/trips/code/811452 200 done 134433ms (headers 134432ms)
- trace: /api/trips/code/811452/photos 200 done 134621ms (headers 134618ms)
- trace: /api/trips/code/811452 200 done 148469ms (headers 148469ms)
- trace: /api/trips/code/811452/photos 200 done 149266ms (headers 149266ms)
- trace: /api/trips/code/811452 200 done 157851ms (headers 157851ms)
- trace: /api/trips/code/811452/photos 200 done 157941ms (headers 157941ms)
- trace: /api/trips/code/811452 200 done 171928ms (headers 171928ms)
- trace: /api/trips/code/811452/photos 200 done 172191ms (headers 172190ms)
- trace: /api/trips/code/811452 200 done 181381ms (headers 181381ms)
- trace: /api/trips/code/811452/photos 200 done 181810ms (headers 181810ms)
- trace: /api/trips/code/811452 200 done 190517ms (headers 190517ms)
- trace: /api/trips/code/811452/photos 200 done 190708ms (headers 190708ms)
- trace: /api/trips/code/811452 200 done 196805ms (headers 196804ms)
- trace: /api/trips/code/811452/photos 200 done 197322ms (headers 197322ms)
- trace: /api/trips/code/811452 200 done 202871ms (headers 202871ms)
- trace: /api/trips/code/811452/photos 200 done 203244ms (headers 203244ms)
- trace: /api/trips/code/811452 200 done 208384ms (headers 208381ms)
- trace: /api/trips/code/811452/photos 200 done 208763ms (headers 208538ms)
- trace: /api/trips/code/811452 200 done 218156ms (headers 218154ms)
- trace: /api/trips/code/811452/photos 200 done 218532ms (headers 218531ms)
- trace: /api/trips/code/811452 200 done 227635ms (headers 227635ms)
- trace: /api/trips/code/811452/photos 200 done 227818ms (headers 227817ms)
- trace: /api/trips/code/811452 200 done 238552ms (headers 238552ms)
- trace: /api/trips/code/811452/photos 200 done 238844ms (headers 238843ms)
- trace: /api/trips/code/811452 200 done 243840ms (headers 243839ms)
- trace: /api/trips/code/811452/photos 200 done 244321ms (headers 244320ms)
- trace: /api/trips/code/154130 200 done 249963ms (headers 249963ms)
- trace: /api/trips/code/154130/photos 200 done 250374ms (headers 250370ms)
- trace: /api/trips/code/154130 200 done 258146ms (headers 258146ms)
- trace: /api/trips/code/858127 200 done 258964ms (headers 258964ms)
- trace: /api/trips/code/858127/photos 200 done 259358ms (headers 259358ms)
- trace: /api/trips/code/858127 200 done 265427ms (headers 265427ms)
- trace: /api/trips/code/154130 200 done 267574ms (headers 267573ms)
- trace: /api/trips/code/154130/photos 200 done 267706ms (headers 267706ms)
- trace: /api/trips/code/811452 200 done 281536ms (headers 281536ms)
- trace: /api/trips/code/811452/photos 200 done 281654ms (headers 281654ms)
- trace: /api/trips/code/811452/photos 200 done 294298ms (headers 294298ms)
- trace: /api/trips/code/811452 200 done 294543ms (headers 294543ms)
- trace: /api/trips/code/811452 200 done 303765ms (headers 303731ms)
- trace: /api/trips/code/811452/photos 200 done 303912ms (headers 303912ms)
- trace: /api/trips/code/811452 200 done 315555ms (headers 315555ms)
- trace: /api/trips/code/811452/photos 200 done 316229ms (headers 316229ms)
- trace: /api/trips/code/811452 200 done 321514ms (headers 321514ms)
- trace: /api/trips/code/811452/photos 200 done 322047ms (headers 322047ms)
- trace: /api/trips/code/590346 200 done 336397ms (headers 336397ms)
- trace: /api/trips/code/590346/photos 200 done 337345ms (headers 337345ms)
- shots: screens--01-home.jpg, screens--02-plan.jpg, screens--03-my-trips.jpg, screens--04-my-trip-menu.jpg, screens--05-trip-top.jpg, screens--06-trip-draft.jpg, screens--07-trip-day.jpg, screens--08-trip-all-days.jpg, screens--09-trip-ready-open.jpg, screens--10-stop.jpg, screens--11-stop-edit.jpg, screens--12-flight.jpg, screens--13-add-stop.jpg, screens--14-add-stop-by-hand.jpg, screens--15-trip-menu.jpg, screens--16-trip-menu-export.jpg, screens--17-who-is-in.jpg, screens--18-dates.jpg, screens--19-tzafi.jpg, screens--20-friends.jpg, screens--21-money.jpg, screens--22-money-add.jpg, screens--23-hotels.jpg, screens--24-hotel-form.jpg, screens--25-transport.jpg, screens--26-reminders.jpg, screens--27-reminders-offers.jpg, screens--28-reminders-empty.jpg, screens--29-reminder-form.jpg, screens--30-reminder.jpg, screens--31-checklist.jpg, screens--32-checklist-edit.jpg, screens--33-documents.jpg, screens--34-nearby.jpg, screens--35-where-to-fly.jpg, screens--36-guide.jpg, screens--37-someone-elses-trip.jpg

## home `/`
- shots: home--t300ms.jpg, home--t900ms.jpg, home--t2000ms.jpg, home--full.jpg

## asks-ai `/plan`
- console: Failed to load resource: the server responded with a status of 428 (Unknown Error)
- request: 428 /api/ai/plan-chat-read
- shots: asks-ai--question.jpg

## asks-leave `/`
- shots: asks-leave--settings.jpg, asks-leave--confirm.jpg, asks-leave--after.jpg

## long-away `/`
- console: pageerror: /tripmaker.co.il/api/trips/code/301689 due to access control checks.
- console: pageerror: /s3.amazonaws.com/elevation-tiles-prod/terrarium/1/1/0.png due to access control checks.
- console: pageerror: /s3.amazonaws.com/elevation-tiles-prod/terrarium/1/1/1.png due to access control checks.
- console: pageerror: /s3.amazonaws.com/elevation-tiles-prod/terrarium/1/0/0.png due to access control checks.
- console: pageerror: /s3.amazonaws.com/elevation-tiles-prod/terrarium/1/0/1.png due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/1/0/1 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/1/1/1 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/1/0/0 due to access control checks.
- request: 401 /api/auth/back
- trace: /api/trips/code/301689 200 done 8857ms (headers 8857ms)
- trace: /api/trips/code/301689/photos 200 done 8874ms (headers 8873ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## chat-open-twice `/`
- console: Failed to load resource: the server responded with a status of 404 (Not Found)
- request: 404 /api/trips/code/128447
- trace: /api/trips/code/128447 200 done 10726ms (headers 10726ms)
- trace: /api/trips/code/128447/photos 200 done 10968ms (headers 10965ms)
- trace: /api/trips/code/128447 404 done 18156ms (headers 18153ms)
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 717ms (headers 716ms)
- trace: /api/trips/code/731502/photos 200 done 1005ms (headers 1005ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-pressed-twice `/plan`
- trace: /api/trips/code/658659 200 done 13027ms (headers 13026ms)
- trace: /api/trips/code/658659/photos 200 done 13951ms (headers 13951ms)
- trace: /api/trips/code/658659 200 done 19346ms (headers 19346ms)
- shots: plan-pressed-twice--before.jpg, plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-no-ai `/plan`
- trace: /api/trips/code/302342 200 done 31626ms (headers 31625ms)
- trace: /api/trips/code/302342/photos 200 done 31842ms (headers 31842ms)
- shots: plan-no-ai--ask.jpg, plan-no-ai--offer.jpg, plan-no-ai--trip.jpg

## plan-no-ai-empty `/plan`
- trace: /api/trips/code/149695/photos 200 done 32679ms (headers 32677ms)
- trace: /api/trips/code/149695 200 done 33269ms (headers 33268ms)
- shots: plan-no-ai-empty--ask.jpg, plan-no-ai-empty--offer.jpg, plan-no-ai-empty--trip.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/131148`
- trace: /api/trips/code/131148 200 done 1466ms (headers 1466ms)
- trace: /api/trips/code/131148/photos 200 done 2435ms (headers 2124ms)
- trace: /api/trips/code/131148 200 done 8607ms (headers 8606ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/131148`
- trace: /api/trips/code/131148/photos 200 done 1789ms (headers 1788ms)
- trace: /api/trips/code/131148 200 done 2263ms (headers 2263ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/131148`
- trace: /api/trips/code/131148 200 done 1268ms (headers 1267ms)
- trace: /api/trips/code/131148/photos 200 done 1544ms (headers 1544ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/131148`
- trace: /api/trips/code/131148 200 done 969ms (headers 967ms)
- trace: /api/trips/code/131148/photos 200 done 1293ms (headers 1293ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/131148`
- trace: /api/trips/code/131148 200 done 1054ms (headers 1054ms)
- trace: /api/trips/code/131148/photos 200 done 5266ms (headers 5266ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/131148`
- trace: /api/trips/code/131148 200 done 706ms (headers 706ms)
- trace: /api/trips/code/131148/photos 200 done 1496ms (headers 1496ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/131148`
- trace: /api/trips/code/131148 200 done 695ms (headers 694ms)
- trace: /api/trips/code/131148/photos 200 done 955ms (headers 955ms)
- trace: /api/trips/code/131148/photos 200 done 22916ms (headers 22915ms)
- trace: /api/trips/code/131148 200 done 25052ms (headers 25051ms)
- trace: files POST 200 {"id":73,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/131148/photos 200 done 28590ms (headers 28586ms)
- trace: /api/trips/code/131148 200 done 30392ms (headers 30389ms)
- trace: /api/trips/code/131148 200 done 35285ms (headers 35284ms)
- trace: /api/trips/code/131148/photos 200 done 35636ms (headers 35619ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/131148`
- trace: /api/trips/code/131148 200 done 718ms (headers 717ms)
- trace: /api/trips/code/131148/photos 200 done 804ms (headers 804ms)
- trace: /api/trips/code/131148 200 done 15616ms (headers 15612ms)
- trace: /api/trips/code/131148/photos 200 done 16017ms (headers 16017ms)
- trace: /api/trips/code/131148 200 done 29365ms (headers 29364ms)
- trace: /api/trips/code/131148 200 done 33182ms (headers 33180ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/858127 200 done 1636ms (headers 1635ms)
- trace: /api/trips/code/154130 200 done 1868ms (headers 1868ms)
- trace: /api/trips/code/811452 200 done 2105ms (headers 2099ms)
- trace: /api/trips/code/317844 200 done 4423ms (headers 4420ms)
- trace: /api/trips/code/317844/photos 200 done 4901ms (headers 4901ms)
- trace: /api/trips/code/317844 200 done 11119ms (headers 11118ms)
- trace: /api/trips/code/372817 200 done 28909ms (headers 28909ms)
- trace: /api/trips/code/372817/photos 200 done 29673ms (headers 29673ms)
- trace: /api/trips/code/372817 200 done 35655ms (headers 35654ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=13.7999&longitude=100.5506&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=18.787&longitude=98.9866&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=19.8903&longitude=102.137&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=21.0293&longitude=105.8355&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=17.9706&longitude=102.6187&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.9139&longitude=108.3405&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.49&longitude=101.41&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/858127 200 done 1765ms (headers 1764ms)
- trace: /api/trips/code/154130 200 done 1995ms (headers 1995ms)
- trace: /api/trips/code/811452 200 done 2222ms (headers 2222ms)
- trace: /api/trips/code/791505 200 done 3913ms (headers 3913ms)
- trace: /api/trips/code/791505/photos 200 done 4588ms (headers 4588ms)
- trace: /api/trips/code/791505 200 done 11249ms (headers 11249ms)
- trace: /api/trips/code/791505 200 done 34995ms (headers 34995ms)
- trace: /api/trips/code/791505 200 done 43223ms (headers 43220ms)
- trace: /api/trips/code/791505 200 done 47681ms (headers 47681ms)
- trace: /api/trips/code/791505 200 done 58380ms (headers 58380ms)
- trace: /api/trips/code/173097 200 done 106499ms (headers 106499ms)
- trace: /api/trips/code/173097/photos 200 done 107256ms (headers 107255ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/131148`
- trace: /api/trips/code/131148 200 done 697ms (headers 697ms)
- trace: /api/trips/code/131148/photos 200 done 1009ms (headers 1007ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/131148`
- trace: /api/trips/code/131148 200 done 812ms (headers 810ms)
- trace: /api/trips/code/131148/photos 200 done 922ms (headers 921ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/131148`
- trace: /api/trips/code/131148 200 done 974ms (headers 974ms)
- trace: /api/trips/code/131148/photos 200 done 1637ms (headers 1637ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/131148`
- trace: /api/trips/code/131148/photos 200 done 1660ms (headers 1660ms)
- trace: /api/trips/code/131148 200 done 2166ms (headers 2165ms)
- trace: /api/trips/code/131148 200 done 31299ms (headers 31299ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/858127 200 done 2608ms (headers 2608ms)
- trace: /api/trips/code/154130 200 done 2834ms (headers 2834ms)
- trace: /api/trips/code/811452 200 done 3059ms (headers 3059ms)
- trace: /api/trips/code/286102 200 done 6727ms (headers 6727ms)
- trace: /api/trips/code/286102/photos 200 done 7647ms (headers 7647ms)
- trace: /api/trips/code/286102 200 done 13570ms (headers 13569ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/131148`
- trace: /api/trips/code/131148 200 done 765ms (headers 764ms)
- trace: /api/trips/code/131148/photos 200 done 1066ms (headers 1065ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/131148`
- trace: /api/trips/code/131148/photos 200 done 1527ms (headers 1527ms)
- trace: /api/trips/code/131148 200 done 1989ms (headers 1988ms)
- shots: trip-owner-toggle--toggle-tap-max-7ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/131148`
- trace: /api/trips/code/131148 200 done 927ms (headers 926ms)
- trace: /api/trips/code/131148/photos 200 done 1683ms (headers 1682ms)
- trace: /api/trips/code/131148 200 done 64594ms (headers 64593ms)
- trace: /api/trips/code/131148/photos 200 done 64685ms (headers 64685ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/131148`
- trace: /api/trips/code/131148 200 done 824ms (headers 824ms)
- trace: /api/trips/code/131148/photos 200 done 1115ms (headers 1115ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 911ms (headers 911ms)
- trace: /api/trips/code/590346/photos 200 done 1246ms (headers 1245ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/131148`
- trace: /api/trips/code/131148 200 done 895ms (headers 895ms)
- trace: /api/trips/code/131148/photos 200 done 1803ms (headers 1803ms)
- trace: /api/trips/code/131148 200 done 5677ms (headers 5677ms)
- trace: /api/trips/code/131148/photos 200 done 6694ms (headers 6693ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- console: pageerror: /tripmaker.co.il/api/trips/code/128822/day-recs due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.9&longitude=12.49&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/858127 200 done 2487ms (headers 2486ms)
- trace: /api/trips/code/154130 200 done 2722ms (headers 2721ms)
- trace: /api/trips/code/811452 200 done 2949ms (headers 2948ms)
- trace: /api/trips/code/956811 200 done 6797ms (headers 6797ms)
- trace: /api/trips/code/956811/photos 200 done 7296ms (headers 7295ms)
- trace: /api/trips/code/128822 200 done 19460ms (headers 19460ms)
- trace: /api/trips/code/128822/photos 200 done 20428ms (headers 20428ms)
- trace: /api/trips/code/925807 200 done 32024ms (headers 32024ms)
- trace: /api/trips/code/925807/photos 200 done 32695ms (headers 32694ms)
- trace: /api/trips/code/925807 200 done 38049ms (headers 38048ms)
- trace: /api/trips/code/726898 200 done 43821ms (headers 43820ms)
- trace: /api/trips/code/726898/photos 200 done 44102ms (headers 44102ms)
- trace: /api/trips/code/726898 200 done 50310ms (headers 50307ms)
- trace: /api/trips/code/210294 200 done 57776ms (headers 57776ms)
- trace: /api/trips/code/210294/photos 200 done 58234ms (headers 58233ms)
- trace: /api/trips/code/210294 200 done 64130ms (headers 64130ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/131148`
- trace: /api/trips/code/131148 200 done 815ms (headers 814ms)
- trace: /api/trips/code/131148/photos 200 done 1720ms (headers 1720ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/131148`
- trace: /api/trips/code/131148 200 done 721ms (headers 721ms)
- trace: /api/trips/code/131148/photos 200 done 869ms (headers 869ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/131148`
- trace: /api/trips/code/131148 200 done 1354ms (headers 1354ms)
- trace: /api/trips/code/131148/photos 200 done 2022ms (headers 2021ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/131148#recs`
- trace: /api/trips/code/131148 200 done 904ms (headers 904ms)
- trace: /api/trips/code/131148/photos 200 done 904ms (headers 904ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 955ms (headers 955ms)
- trace: /api/trips/code/590346/photos 200 done 955ms (headers 955ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 688ms (headers 687ms)
- trace: /api/trips/code/590346/photos 200 done 1517ms (headers 1516ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 778ms (headers 778ms)
- trace: /api/trips/code/590346/photos 200 done 1078ms (headers 1078ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/858127 200 done 2065ms (headers 2065ms)
- trace: /api/trips/code/154130 200 done 2307ms (headers 2307ms)
- trace: /api/trips/code/811452 200 done 2538ms (headers 2537ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/858127 200 done 2173ms (headers 2173ms)
- trace: /api/trips/code/154130 200 done 2418ms (headers 2418ms)
- trace: /api/trips/code/811452 200 done 2659ms (headers 2659ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/131148`
- trace: /api/trips/code/131148 200 done 811ms (headers 811ms)
- trace: /api/trips/code/131148/photos 200 done 1615ms (headers 1614ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/858127 200 done 1816ms (headers 1816ms)
- trace: /api/trips/code/154130 200 done 2100ms (headers 2100ms)
- trace: /api/trips/code/811452 200 done 2340ms (headers 2339ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/858127 200 done 2246ms (headers 2246ms)
- trace: /api/trips/code/154130 200 done 2488ms (headers 2488ms)
- trace: /api/trips/code/811452 200 done 2725ms (headers 2725ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/131148`
- trace: /api/trips/code/131148 200 done 839ms (headers 838ms)
- trace: /api/trips/code/131148/photos 200 done 1683ms (headers 1682ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/858127 200 done 2462ms (headers 2462ms)
- trace: /api/trips/code/154130 200 done 2693ms (headers 2693ms)
- trace: /api/trips/code/811452 200 done 2932ms (headers 2932ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/131148`
- trace: /api/trips/code/131148 200 done 739ms (headers 738ms)
- trace: /api/trips/code/131148/photos 200 done 973ms (headers 973ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg

## web-glow `/trip/131148`
- trace: /api/trips/code/131148 200 done 1326ms (headers 1326ms)
- trace: /api/trips/code/131148/photos 200 done 2078ms (headers 2078ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/131148?ask=flag`
- trace: /api/trips/code/131148 200 done 1511ms (headers 1510ms)
- trace: /api/trips/code/131148/photos 200 done 2227ms (headers 2226ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/131148?ask=ear`
- trace: /api/trips/code/131148 200 done 747ms (headers 747ms)
- trace: /api/trips/code/131148/photos 200 done 990ms (headers 990ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/131148?ask=tail`
- trace: /api/trips/code/131148 200 done 1402ms (headers 1400ms)
- trace: /api/trips/code/131148/photos 200 done 2220ms (headers 2219ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/131148?ask=old`
- trace: /api/trips/code/131148 200 done 1393ms (headers 1393ms)
- trace: /api/trips/code/131148/photos 200 done 2161ms (headers 2161ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/131148`
- trace: /api/trips/code/131148/photos 200 done 1461ms (headers 1461ms)
- trace: /api/trips/code/131148 200 done 1941ms (headers 1941ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/131148`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/131148 200 done 830ms (headers 829ms)
- trace: /api/trips/code/131148/photos 200 done 1080ms (headers 1079ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/131148`
- trace: /api/trips/code/131148 200 done 875ms (headers 875ms)
- trace: /api/trips/code/131148/photos 200 done 1680ms (headers 1679ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
