# QA walk · 2027-01-02 06:53 UTC

site https://tripmaker.co.il · engine webkit · owner trip 301390 (deleted after)

## ✗ 3 failed steps
- **plan-no-ai-empty**: : locator.count: Target crashed 
- **trip-owner-ready**: readyWalk: locator.count: Target page, context or browser has been closed
- **map-wide**: mapWide: page.setViewportSize: Target page, context or browser has been closed

**44 different findings** (79 sightings): overlap 16, english 3, mixed-row 1, cut-text 3, check-failed 1, too-many-choices 1, empty-fold 4, under-status-bar 13, route-buried 1, below-dock 1

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit

### - check-failed
- page.evaluate: Target crashed  — plan-no-ai-empty/trip

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone and 1 more scenes

### R4 route-buried
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R15 below-dock
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/23-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/26-reminders

### R12 cut-text
- span.cl-notetext "במסלול צפויים הקולוסיאום, מוזיאוני הוותי" — screens/31-checklist
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days

### R4 empty-fold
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
- button#draft-finish-btn.btn.btn-amber "שמירת הטיול" top -19 < 59 — web-tabs/day-sheet
- button.tt-head "לפני הטיול" top 43 < 59 — web-tabs/day-sheet
- button.tt-head "מזג אוויר" top 43 < 59 — web-tabs/day-sheet
- a.sc-map "מפה" top -17 < 59 — ask-flag/bubble and 2 more scenes
- a.sc-map "מפה" top 16 < 59 — ask-tail/bubble

### R2 overlap
- a.my-next "30 ימים ליציאה הטיול הבא · בתכנון רומא ב" ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים" — screens and 1 more scenes
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.nb-main "2 פורום רומאנום ★ 4.8 (149K)·מוזיאון·520" — screens/34-nearby
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.nb-main "2 פורום רומאנום ★ 4.8 (149K)·מוזיאון·520" — screens/34-nearby
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.nb-main "2 פורום רומאנום ★ 4.8 (149K)·מוזיאון·520" — screens/34-nearby
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.nb-main "2 פורום רומאנום ★ 4.8 (149K)·מוזיאון·520" — screens/34-nearby
- button#recs-btn.action-btn.tab-btn "המלצות" ⟷ button.nb-main "2 פורום רומאנום ★ 4.8 (149K)·מוזיאון·520" — screens/34-nearby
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
- trace: /api/trips/code/918471 200 done 13834ms (headers 13833ms)
- trace: /api/trips/code/206763 200 done 14128ms (headers 14128ms)
- trace: /api/trips/code/474484 200 done 14430ms (headers 14430ms)
- trace: /api/trips/code/474484 200 done 30705ms (headers 30705ms)
- trace: /api/trips/code/474484/photos 200 done 31161ms (headers 31161ms)
- trace: /api/trips/code/808024 200 done 40100ms (headers 40100ms)
- trace: /api/trips/code/808024/photos 200 done 41093ms (headers 41090ms)
- trace: /api/trips/code/474484 200 done 49423ms (headers 49421ms)
- trace: /api/trips/code/474484/photos 200 done 49735ms (headers 49735ms)
- trace: /api/trips/code/474484 200 done 54837ms (headers 54836ms)
- trace: /api/trips/code/474484 200 done 57929ms (headers 57925ms)
- trace: /api/trips/code/474484/photos 200 done 58304ms (headers 58304ms)
- trace: /api/trips/code/474484 200 done 70911ms (headers 70909ms)
- trace: /api/trips/code/474484/photos 200 done 70959ms (headers 70959ms)
- trace: /api/trips/code/474484/photos 200 done 82556ms (headers 82556ms)
- trace: /api/trips/code/474484 200 done 82758ms (headers 82757ms)
- trace: /api/trips/code/474484/photos 200 done 94640ms (headers 94640ms)
- trace: /api/trips/code/474484 200 done 95052ms (headers 95045ms)
- trace: /api/trips/code/474484 200 done 110808ms (headers 110807ms)
- trace: /api/trips/code/474484/photos 200 done 111093ms (headers 111093ms)
- trace: /api/trips/code/474484 200 done 122216ms (headers 122215ms)
- trace: /api/trips/code/474484/photos 200 done 122501ms (headers 122501ms)
- trace: /api/trips/code/474484 200 done 132506ms (headers 132506ms)
- trace: /api/trips/code/474484/photos 200 done 132803ms (headers 132803ms)
- trace: /api/trips/code/474484 200 done 146466ms (headers 146466ms)
- trace: /api/trips/code/474484/photos 200 done 146795ms (headers 146795ms)
- trace: /api/trips/code/474484 200 done 155642ms (headers 155641ms)
- trace: /api/trips/code/474484/photos 200 done 155928ms (headers 155928ms)
- trace: /api/trips/code/474484 200 done 168679ms (headers 168679ms)
- trace: /api/trips/code/474484/photos 200 done 169425ms (headers 169425ms)
- trace: /api/trips/code/474484/photos 200 done 179549ms (headers 179548ms)
- trace: /api/trips/code/474484 200 done 180224ms (headers 180223ms)
- trace: /api/trips/code/474484 200 done 188117ms (headers 188117ms)
- trace: /api/trips/code/474484/photos 200 done 188869ms (headers 188869ms)
- trace: /api/trips/code/474484 200 done 194278ms (headers 194277ms)
- trace: /api/trips/code/474484/photos 200 done 194682ms (headers 194682ms)
- trace: /api/trips/code/474484 200 done 199185ms (headers 199185ms)
- trace: /api/trips/code/474484/photos 200 done 199479ms (headers 199479ms)
- trace: /api/trips/code/474484 200 done 204678ms (headers 204678ms)
- trace: /api/trips/code/474484/photos 200 done 205439ms (headers 205438ms)
- trace: /api/trips/code/474484 200 done 214452ms (headers 214452ms)
- trace: /api/trips/code/474484/photos 200 done 214808ms (headers 214808ms)
- trace: /api/trips/code/474484 200 done 223223ms (headers 223222ms)
- trace: /api/trips/code/474484/photos 200 done 223441ms (headers 223441ms)
- trace: /api/trips/code/474484 200 done 233592ms (headers 233591ms)
- trace: /api/trips/code/474484/photos 200 done 234363ms (headers 234363ms)
- trace: /api/trips/code/474484 200 done 239840ms (headers 239839ms)
- trace: /api/trips/code/474484/photos 200 done 240432ms (headers 240432ms)
- trace: /api/trips/code/206763 200 done 245862ms (headers 245862ms)
- trace: /api/trips/code/206763/photos 200 done 246121ms (headers 246121ms)
- trace: /api/trips/code/206763 200 done 252453ms (headers 252452ms)
- trace: /api/trips/code/918471 200 done 254852ms (headers 254852ms)
- trace: /api/trips/code/918471/photos 200 done 255080ms (headers 255079ms)
- trace: /api/trips/code/206763 200 done 262869ms (headers 262869ms)
- trace: /api/trips/code/206763/photos 200 done 263168ms (headers 263167ms)
- trace: /api/trips/code/474484 200 done 277012ms (headers 277011ms)
- trace: /api/trips/code/474484/photos 200 done 277205ms (headers 277203ms)
- trace: /api/trips/code/474484 200 done 290171ms (headers 290171ms)
- trace: /api/trips/code/474484/photos 200 done 290270ms (headers 290270ms)
- trace: /api/trips/code/474484 200 done 299313ms (headers 299313ms)
- trace: /api/trips/code/474484/photos 200 done 299698ms (headers 299698ms)
- trace: /api/trips/code/474484 200 done 312490ms (headers 312489ms)
- trace: /api/trips/code/474484/photos 200 done 312642ms (headers 312642ms)
- trace: /api/trips/code/474484/photos 200 done 318468ms (headers 318468ms)
- trace: /api/trips/code/474484 200 done 318754ms (headers 318753ms)
- trace: /api/trips/code/590346/photos 200 done 332922ms (headers 332921ms)
- trace: /api/trips/code/590346 200 done 333073ms (headers 333073ms)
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
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/0/2 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/0/3 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/1/0 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/1/1 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/1/2 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/1/3 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/2/0 due to access control checks.
- console: pageerror: /server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/2/1 due to access control checks.
- request: 401 /api/auth/back
- trace: /api/trips/code/241291/photos 200 done 9304ms (headers 9304ms)
- trace: /api/trips/code/241291 200 done 9536ms (headers 9535ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## own-link `/`
- trace: /api/trips/code/660604 200 done 4969ms (headers 4969ms)
- trace: /api/trips/code/660604/photos 200 done 5243ms (headers 5243ms)
- trace: /api/trips/code/660604 200 done 10796ms (headers 10796ms)
- trace: /api/trips/code/660604 200 done 41266ms (headers 41260ms)
- trace: /api/trips/code/660604/photos 200 done 41460ms (headers 41460ms)
- shots: own-link--sheet.jpg, own-link--second-phone.jpg, own-link--first-phone.jpg

## real-places `/plan`
- shots: real-places--said.jpg

## chat-open-twice `/`
- console: Failed to load resource: the server responded with a status of 404 (Not Found)
- request: 404 /api/trips/code/233212
- trace: /api/trips/code/233212 200 done 10664ms (headers 10663ms)
- trace: /api/trips/code/233212/photos 200 done 10883ms (headers 10882ms)
- trace: /api/trips/code/233212 404 done 17352ms (headers 17352ms)
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 719ms (headers 719ms)
- trace: /api/trips/code/731502/photos 200 done 991ms (headers 991ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-weak-gpu `/plan`
- shots: 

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
- trace: /api/trips/code/802549 200 done 14973ms (headers 14973ms)
- trace: /api/trips/code/802549/photos 200 done 15051ms (headers 15051ms)
- trace: /api/trips/code/802549 200 done 20988ms (headers 20987ms)
- shots: plan-pressed-twice--before.jpg, plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-no-ai `/plan`
- trace: /api/trips/code/543598 200 done 35553ms (headers 35552ms)
- trace: /api/trips/code/543598/photos 200 done 35965ms (headers 35965ms)
- shots: plan-no-ai--ask.jpg, plan-no-ai--offer.jpg, plan-no-ai--trip.jpg

## plan-no-ai-empty `/plan`
- trace: /api/trips/code/499375 200 done 36934ms (headers 36933ms)
- trace: /api/trips/code/499375/photos 200 done 37195ms (headers 37195ms)
- trace: shot trip: page.screenshot: Timeout 30000ms exceeded.
- shots: plan-no-ai-empty--ask.jpg, plan-no-ai-empty--offer.jpg, plan-no-ai-empty--trip.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/301390`
- trace: /api/trips/code/301390 200 done 750ms (headers 749ms)
- trace: /api/trips/code/301390/photos 200 done 1013ms (headers 1010ms)
- trace: /api/trips/code/301390 200 done 8505ms (headers 8505ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/301390`
- trace: /api/trips/code/301390 200 done 850ms (headers 849ms)
- trace: /api/trips/code/301390/photos 200 done 1138ms (headers 1135ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/301390`
- trace: /api/trips/code/301390 200 done 1349ms (headers 1349ms)
- trace: /api/trips/code/301390/photos 200 done 1594ms (headers 1594ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/301390`
- trace: /api/trips/code/301390 200 done 738ms (headers 737ms)
- trace: /api/trips/code/301390/photos 200 done 1025ms (headers 1025ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/301390`
- trace: /api/trips/code/301390 200 done 875ms (headers 875ms)
- trace: /api/trips/code/301390/photos 200 done 4802ms (headers 4802ms)
- trace: /api/trips/code/301390 200 done 6370ms (headers 6370ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/301390`
- trace: /api/trips/code/301390 200 done 928ms (headers 927ms)
- trace: /api/trips/code/301390/photos 200 done 1741ms (headers 1740ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/301390`
- trace: /api/trips/code/301390 200 done 795ms (headers 794ms)
- trace: /api/trips/code/301390/photos 200 done 1547ms (headers 1547ms)
- trace: /api/trips/code/301390/photos 200 done 23678ms (headers 23677ms)
- trace: /api/trips/code/301390 200 done 25386ms (headers 25386ms)
- trace: files POST 200 {"id":81,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/301390/photos 200 done 29320ms (headers 29320ms)
- trace: /api/trips/code/301390 200 done 31122ms (headers 31122ms)
- trace: /api/trips/code/301390 200 done 36355ms (headers 36355ms)
- trace: /api/trips/code/301390/photos 200 done 37119ms (headers 37118ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/301390`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/301390 200 done 749ms (headers 748ms)
- trace: /api/trips/code/301390/photos 200 done 1012ms (headers 1012ms)
- trace: /api/trips/code/301390 200 done 16308ms (headers 16308ms)
- trace: /api/trips/code/301390/photos 200 done 16443ms (headers 16443ms)
- trace: /api/trips/code/301390 200 done 30068ms (headers 30067ms)
- trace: /api/trips/code/301390 200 done 32944ms (headers 32944ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/918471 200 done 2024ms (headers 2024ms)
- trace: /api/trips/code/206763 200 done 2320ms (headers 2320ms)
- trace: /api/trips/code/474484 200 done 2609ms (headers 2609ms)
- trace: /api/trips/code/438791 200 done 4399ms (headers 4397ms)
- trace: /api/trips/code/438791/photos 200 done 4870ms (headers 4869ms)
- trace: /api/trips/code/438791 200 done 11851ms (headers 11850ms)
- trace: /api/trips/code/405808 200 done 27965ms (headers 27965ms)
- trace: /api/trips/code/405808/photos 200 done 28687ms (headers 28682ms)
- trace: /api/trips/code/405808 200 done 34726ms (headers 34725ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/918471 200 done 2430ms (headers 2430ms)
- trace: /api/trips/code/206763 200 done 2722ms (headers 2722ms)
- trace: /api/trips/code/474484 200 done 3008ms (headers 3007ms)
- trace: /api/trips/code/401151 200 done 4732ms (headers 4732ms)
- trace: /api/trips/code/401151/photos 200 done 5269ms (headers 5268ms)
- trace: /api/trips/code/401151 200 done 12377ms (headers 12377ms)
- trace: /api/trips/code/401151 200 done 35867ms (headers 35867ms)
- trace: /api/trips/code/401151 200 done 44554ms (headers 44554ms)
- trace: /api/trips/code/401151 200 done 49732ms (headers 49731ms)
- trace: /api/trips/code/401151 200 done 60499ms (headers 60498ms)
- trace: /api/trips/code/471446 200 done 106256ms (headers 106256ms)
- trace: /api/trips/code/471446/photos 200 done 107213ms (headers 107209ms)
- trace: /api/trips/code/471446 200 done 113261ms (headers 113260ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/301390`
- trace: /api/trips/code/301390 200 done 886ms (headers 884ms)
- trace: /api/trips/code/301390/photos 200 done 1151ms (headers 1149ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/301390`
- trace: /api/trips/code/301390 200 done 1462ms (headers 1459ms)
- trace: /api/trips/code/301390/photos 200 done 2142ms (headers 2133ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/301390`
- trace: /api/trips/code/301390/photos 200 done 932ms (headers 932ms)
- trace: /api/trips/code/301390 200 done 1326ms (headers 1325ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/301390`
- trace: /api/trips/code/301390 200 done 970ms (headers 970ms)
- trace: /api/trips/code/301390/photos 200 done 1409ms (headers 1408ms)
- trace: /api/trips/code/301390 200 done 20554ms (headers 20552ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/918471 200 done 2094ms (headers 2092ms)
- trace: /api/trips/code/206763 200 done 2385ms (headers 2385ms)
- trace: /api/trips/code/474484 200 done 3338ms (headers 3338ms)
- trace: /api/trips/code/698290 200 done 4915ms (headers 4914ms)
- trace: /api/trips/code/698290/photos 200 done 5211ms (headers 5211ms)
- shots: 

## trip-owner-dayask `/trip/301390`
- trace: /api/trips/code/301390 200 done 721ms (headers 720ms)
- trace: /api/trips/code/301390/photos 200 done 1124ms (headers 1124ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/301390`
- trace: /api/trips/code/301390 200 done 1484ms (headers 1483ms)
- trace: /api/trips/code/301390/photos 200 done 2249ms (headers 2249ms)
- shots: trip-owner-toggle--toggle-tap-max-9ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/301390`
- trace: /api/trips/code/301390 200 done 1741ms (headers 1740ms)
- trace: /api/trips/code/301390/photos 200 done 2416ms (headers 2413ms)
- trace: /api/trips/code/301390/photos 200 done 64255ms (headers 64255ms)
- trace: /api/trips/code/301390 200 done 64643ms (headers 64643ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/301390`
- trace: /api/trips/code/301390 200 done 945ms (headers 945ms)
- trace: /api/trips/code/301390/photos 200 done 1910ms (headers 1908ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1518ms (headers 1518ms)
- trace: /api/trips/code/590346/photos 200 done 2480ms (headers 2480ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/301390`
- trace: /api/trips/code/301390/photos 200 done 957ms (headers 957ms)
- trace: /api/trips/code/301390 200 done 1419ms (headers 1419ms)
- shots: 

## map-odd `/my`
- trace: /api/trips/code/918471 200 done 2495ms (headers 2495ms)
- trace: /api/trips/code/206763 200 done 2783ms (headers 2783ms)
- trace: /api/trips/code/474484 200 done 3075ms (headers 3075ms)
- trace: /api/trips/code/264788 200 done 7399ms (headers 7397ms)
- trace: /api/trips/code/264788/photos 200 done 7852ms (headers 7852ms)
- trace: /api/trips/code/801403 200 done 18751ms (headers 18745ms)
- trace: /api/trips/code/801403/photos 200 done 18777ms (headers 18771ms)
- trace: /api/trips/code/278183/photos 200 done 30115ms (headers 30114ms)
- trace: /api/trips/code/278183 200 done 30413ms (headers 30411ms)
- trace: /api/trips/code/278183 200 done 36224ms (headers 36222ms)
- trace: /api/trips/code/228079 200 done 41465ms (headers 41465ms)
- trace: /api/trips/code/228079/photos 200 done 42100ms (headers 42100ms)
- trace: /api/trips/code/228079 200 done 49033ms (headers 49032ms)
- trace: /api/trips/code/695635 200 done 54467ms (headers 54467ms)
- trace: /api/trips/code/695635/photos 200 done 55250ms (headers 55247ms)
- trace: /api/trips/code/695635 200 done 61252ms (headers 61251ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/301390`
- trace: /api/trips/code/301390 200 done 901ms (headers 900ms)
- trace: /api/trips/code/301390/photos 200 done 1155ms (headers 1154ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/301390`
- trace: /api/trips/code/301390 200 done 803ms (headers 803ms)
- trace: /api/trips/code/301390/photos 200 done 1062ms (headers 1061ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/301390`
- trace: /api/trips/code/301390 200 done 720ms (headers 720ms)
- trace: /api/trips/code/301390/photos 200 done 953ms (headers 953ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/301390#recs`
- trace: /api/trips/code/301390 200 done 852ms (headers 851ms)
- trace: /api/trips/code/301390/photos 200 done 1643ms (headers 1643ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1330ms (headers 1330ms)
- trace: /api/trips/code/590346 200 done 1530ms (headers 1529ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 841ms (headers 841ms)
- trace: /api/trips/code/590346/photos 200 done 1378ms (headers 1377ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 939ms (headers 939ms)
- trace: /api/trips/code/590346/photos 200 done 1209ms (headers 1209ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/918471 200 done 2193ms (headers 2193ms)
- trace: /api/trips/code/206763 200 done 2493ms (headers 2491ms)
- trace: /api/trips/code/474484 200 done 2795ms (headers 2794ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/918471 200 done 2654ms (headers 2650ms)
- trace: /api/trips/code/206763 200 done 2944ms (headers 2942ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/301390`
- trace: /api/trips/code/301390 200 done 839ms (headers 839ms)
- trace: /api/trips/code/301390/photos 200 done 1068ms (headers 1068ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/918471 200 done 2163ms (headers 2163ms)
- trace: /api/trips/code/206763 200 done 2459ms (headers 2459ms)
- trace: /api/trips/code/474484 200 done 2772ms (headers 2769ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/918471 200 done 2652ms (headers 2652ms)
- trace: /api/trips/code/206763 200 done 2937ms (headers 2937ms)
- trace: /api/trips/code/474484 200 done 3245ms (headers 3242ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/301390`
- trace: /api/trips/code/301390 200 done 904ms (headers 904ms)
- trace: /api/trips/code/301390/photos 200 done 1140ms (headers 1137ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/918471 200 done 2637ms (headers 2637ms)
- trace: /api/trips/code/206763 200 done 2942ms (headers 2942ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/301390`
- trace: /api/trips/code/301390 200 done 892ms (headers 889ms)
- trace: /api/trips/code/301390/photos 200 done 1121ms (headers 1121ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/301390`
- trace: /api/trips/code/301390/photos 200 done 1096ms (headers 1095ms)
- trace: /api/trips/code/301390 200 done 1488ms (headers 1487ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/301390?ask=flag`
- trace: /api/trips/code/301390 200 done 822ms (headers 822ms)
- trace: /api/trips/code/301390/photos 200 done 1078ms (headers 1076ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/301390?ask=ear`
- trace: /api/trips/code/301390 200 done 1484ms (headers 1484ms)
- trace: /api/trips/code/301390/photos 200 done 2374ms (headers 2374ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/301390?ask=tail`
- trace: /api/trips/code/301390 200 done 2140ms (headers 2140ms)
- trace: /api/trips/code/301390/photos 200 done 2399ms (headers 2399ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/301390?ask=old`
- trace: /api/trips/code/301390 200 done 842ms (headers 842ms)
- trace: /api/trips/code/301390/photos 200 done 1084ms (headers 1084ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/301390`
- trace: /api/trips/code/301390 200 done 796ms (headers 795ms)
- trace: /api/trips/code/301390/photos 200 done 1563ms (headers 1563ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/301390`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/301390 200 done 1555ms (headers 1555ms)
- trace: /api/trips/code/301390/photos 200 done 2230ms (headers 2230ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/301390`
- trace: /api/trips/code/301390 200 done 2203ms (headers 2203ms)
- trace: /api/trips/code/301390/photos 200 done 2270ms (headers 2270ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
