# QA walk · 2026-12-30 04:48 UTC

site https://tripmaker.co.il · engine webkit · owner trip 338345 (deleted after)

## ✗ 2 failed steps
- **plan-no-ai-empty**: : locator.count: Target crashed 
- **map-wide**: mapWide: page.setViewportSize: Target page, context or browser has been closed

**43 different findings** (78 sightings): overlap 16, english 4, mixed-row 1, cut-text 3, check-failed 1, too-many-choices 1, empty-fold 4, route-buried 2, under-status-bar 10, below-dock 1

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit

### - check-failed
- page.evaluate: Target crashed  — plan-no-ai-empty/trip

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone and 1 more scenes

### R15 below-dock
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R12 cut-text
- span.cl-notetext "הקולוסיאום, מוזיאוני הוותיקן וגלריית בור" — screens/31-checklist
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/23-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/26-reminders
- span.day-chip.day-hotel "צ'ק-אין · Hotel Gracery Shinjuku": "צ'ק-אין · Hotel Gracery Shinjuku" — trip-owner-ready/first-screen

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
- a.sc-map "מפה" top 30 < 59 — ask-flag/bubble
- a.sc-map "מפה" top -3 < 59 — ask-ear/bubble and 2 more scenes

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
- console: Failed to load resource: the server responded with a status of 404 (Not Found)
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 404 /api/nearby/photo?r=places%2FChIJqUCGZ09gLxMRLM42IPpl0co%2Fphotos%2FAf18TIq3o_14MmOn6VN1LfpENqDglwkBRnKDSSrkRb72JZhzYpuGlsFV1bDVnAp6NnBlp2EGHQ0UQ0vTWS8kF52HHc-WVpfoteOqjuoE8hjDgpWSdbRWbBf_8XJlwjui
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/613338 200 done 12940ms (headers 12938ms)
- trace: /api/trips/code/321222 200 done 13222ms (headers 13222ms)
- trace: /api/trips/code/800066 200 done 13494ms (headers 13494ms)
- trace: /api/trips/code/800066 200 done 35100ms (headers 35099ms)
- trace: /api/trips/code/800066/photos 200 done 35383ms (headers 35383ms)
- trace: /api/trips/code/622802 200 done 46092ms (headers 46092ms)
- trace: /api/trips/code/622802/photos 200 done 46176ms (headers 46175ms)
- trace: /api/trips/code/622802 200 done 55429ms (headers 55429ms)
- trace: /api/trips/code/800066 200 done 57223ms (headers 57222ms)
- trace: /api/trips/code/800066/photos 200 done 57336ms (headers 57336ms)
- trace: /api/trips/code/800066 200 done 62021ms (headers 62021ms)
- trace: /api/trips/code/800066 200 done 68608ms (headers 68608ms)
- trace: /api/trips/code/800066/photos 200 done 69418ms (headers 69418ms)
- trace: /api/trips/code/800066/photos 200 done 83558ms (headers 83557ms)
- trace: /api/trips/code/800066 200 done 84238ms (headers 84237ms)
- trace: /api/trips/code/800066 200 done 97574ms (headers 97574ms)
- trace: /api/trips/code/800066/photos 200 done 97760ms (headers 97759ms)
- trace: /api/trips/code/800066 200 done 117843ms (headers 117843ms)
- trace: /api/trips/code/800066/photos 200 done 117844ms (headers 117844ms)
- trace: /api/trips/code/800066 200 done 142706ms (headers 142706ms)
- trace: /api/trips/code/800066/photos 200 done 142932ms (headers 142929ms)
- trace: /api/trips/code/800066 200 done 158419ms (headers 158419ms)
- trace: /api/trips/code/800066/photos 200 done 158419ms (headers 158419ms)
- trace: /api/trips/code/800066 200 done 172708ms (headers 172707ms)
- trace: /api/trips/code/800066/photos 200 done 172708ms (headers 172708ms)
- trace: /api/trips/code/800066 200 done 190324ms (headers 190324ms)
- trace: /api/trips/code/800066/photos 200 done 191306ms (headers 191303ms)
- trace: /api/trips/code/800066 200 done 201786ms (headers 201785ms)
- trace: /api/trips/code/800066/photos 200 done 202648ms (headers 202647ms)
- trace: /api/trips/code/800066/photos 200 done 221438ms (headers 221438ms)
- trace: /api/trips/code/800066 200 done 221918ms (headers 221918ms)
- trace: /api/trips/code/800066 200 done 235965ms (headers 235965ms)
- trace: /api/trips/code/800066/photos 200 done 236034ms (headers 236034ms)
- trace: /api/trips/code/800066 200 done 248473ms (headers 248473ms)
- trace: /api/trips/code/800066/photos 200 done 248769ms (headers 248473ms)
- trace: /api/trips/code/800066 200 done 254403ms (headers 254403ms)
- trace: /api/trips/code/800066/photos 200 done 255174ms (headers 255174ms)
- trace: /api/trips/code/800066 200 done 261579ms (headers 261579ms)
- trace: /api/trips/code/800066/photos 200 done 261706ms (headers 261705ms)
- trace: /api/trips/code/800066 200 done 268102ms (headers 268102ms)
- trace: /api/trips/code/800066/photos 200 done 268238ms (headers 268238ms)
- trace: /api/trips/code/800066 200 done 281848ms (headers 281841ms)
- trace: /api/trips/code/800066/photos 200 done 282063ms (headers 282063ms)
- trace: /api/trips/code/800066 200 done 292354ms (headers 292354ms)
- trace: /api/trips/code/800066/photos 200 done 293234ms (headers 293234ms)
- trace: /api/trips/code/800066/photos 200 done 306623ms (headers 306622ms)
- trace: /api/trips/code/800066 200 done 307166ms (headers 307165ms)
- trace: /api/trips/code/800066 200 done 313524ms (headers 313524ms)
- trace: /api/trips/code/800066/photos 200 done 313690ms (headers 313689ms)
- trace: /api/trips/code/321222 200 done 320658ms (headers 320658ms)
- trace: /api/trips/code/321222/photos 200 done 320811ms (headers 320811ms)
- trace: /api/trips/code/321222 200 done 329315ms (headers 329315ms)
- trace: /api/trips/code/613338 200 done 330656ms (headers 330655ms)
- trace: /api/trips/code/613338/photos 200 done 330823ms (headers 330822ms)
- trace: /api/trips/code/613338 200 done 337647ms (headers 337645ms)
- trace: /api/trips/code/321222/photos 200 done 341380ms (headers 341380ms)
- trace: /api/trips/code/321222 200 done 341915ms (headers 341915ms)
- trace: /api/trips/code/800066 200 done 357305ms (headers 357304ms)
- trace: /api/trips/code/800066/photos 200 done 357459ms (headers 357459ms)
- trace: /api/trips/code/800066 200 done 373220ms (headers 373220ms)
- trace: /api/trips/code/800066/photos 200 done 373370ms (headers 373370ms)
- trace: /api/trips/code/800066 200 done 383530ms (headers 383529ms)
- trace: /api/trips/code/800066/photos 200 done 383670ms (headers 383670ms)
- trace: /api/trips/code/800066 200 done 400301ms (headers 400301ms)
- trace: /api/trips/code/800066/photos 200 done 400598ms (headers 400595ms)
- trace: /api/trips/code/800066 200 done 407175ms (headers 407175ms)
- trace: /api/trips/code/800066/photos 200 done 407260ms (headers 407260ms)
- trace: /api/trips/code/590346 200 done 425407ms (headers 425407ms)
- trace: /api/trips/code/590346/photos 200 done 425756ms (headers 425755ms)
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
- console: pageerror: /tripmaker.co.il/api/trips/code/997517 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.9&longitude=12.49&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: Failed to load resource: the server responded with a status of 401 (Unauthorized)
- request: 401 /api/auth/back
- trace: /api/trips/code/997517/photos 200 done 10463ms (headers 10463ms)
- trace: /api/trips/code/997517 200 done 11145ms (headers 11143ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## chat-open-twice `/`
- console: Failed to load resource: the server responded with a status of 404 (Not Found)
- request: 404 /api/trips/code/646675
- trace: /api/trips/code/646675 200 done 11247ms (headers 11246ms)
- trace: /api/trips/code/646675/photos 200 done 11558ms (headers 11557ms)
- trace: /api/trips/code/646675 404 done 17162ms (headers 17162ms)
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502/photos 200 done 1013ms (headers 1013ms)
- trace: /api/trips/code/731502 200 done 1395ms (headers 1395ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-pressed-twice `/plan`
- trace: /api/trips/code/512030 200 done 16824ms (headers 16823ms)
- trace: /api/trips/code/512030/photos 200 done 17083ms (headers 17083ms)
- trace: /api/trips/code/512030 200 done 23719ms (headers 23719ms)
- shots: plan-pressed-twice--before.jpg, plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-no-ai `/plan`
- trace: /api/trips/code/783564/photos 200 done 41925ms (headers 41924ms)
- trace: /api/trips/code/783564 200 done 42147ms (headers 42110ms)
- shots: plan-no-ai--ask.jpg, plan-no-ai--offer.jpg, plan-no-ai--trip.jpg

## plan-no-ai-empty `/plan`
- trace: /api/trips/code/852876/photos 200 done 44936ms (headers 44936ms)
- trace: /api/trips/code/852876 200 done 45283ms (headers 45283ms)
- trace: shot trip: page.screenshot: Target crashed 
- shots: plan-no-ai-empty--ask.jpg, plan-no-ai-empty--offer.jpg, plan-no-ai-empty--trip.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/338345`
- trace: /api/trips/code/338345 200 done 1170ms (headers 1170ms)
- trace: /api/trips/code/338345/photos 200 done 1354ms (headers 1354ms)
- trace: /api/trips/code/338345 200 done 10908ms (headers 10907ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/338345`
- trace: /api/trips/code/338345 200 done 1656ms (headers 1656ms)
- trace: /api/trips/code/338345/photos 200 done 2293ms (headers 2293ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/338345`
- trace: /api/trips/code/338345/photos 200 done 2787ms (headers 2787ms)
- trace: /api/trips/code/338345 200 done 2788ms (headers 2788ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/338345`
- trace: /api/trips/code/338345 200 done 1552ms (headers 1552ms)
- trace: /api/trips/code/338345/photos 200 done 2298ms (headers 2297ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/338345`
- trace: /api/trips/code/338345 200 done 1713ms (headers 1712ms)
- trace: /api/trips/code/338345/photos 200 done 4771ms (headers 4769ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/338345`
- trace: /api/trips/code/338345/photos 200 done 1673ms (headers 1672ms)
- trace: /api/trips/code/338345 200 done 2058ms (headers 2058ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/338345`
- trace: /api/trips/code/338345/photos 200 done 1566ms (headers 1566ms)
- trace: /api/trips/code/338345 200 done 2065ms (headers 2065ms)
- trace: /api/trips/code/338345/photos 200 done 18511ms (headers 18509ms)
- trace: /api/trips/code/338345 200 done 22534ms (headers 22534ms)
- trace: files POST 200 {"id":75,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/338345/photos 200 done 27062ms (headers 27061ms)
- trace: /api/trips/code/338345 200 done 28868ms (headers 28865ms)
- trace: /api/trips/code/338345 200 done 36474ms (headers 36474ms)
- trace: /api/trips/code/338345/photos 200 done 36558ms (headers 36558ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/338345`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/338345 200 done 860ms (headers 860ms)
- trace: /api/trips/code/338345/photos 200 done 1165ms (headers 1164ms)
- trace: /api/trips/code/338345 200 done 17629ms (headers 17629ms)
- trace: /api/trips/code/338345/photos 200 done 18594ms (headers 18593ms)
- trace: /api/trips/code/338345 200 done 35891ms (headers 35891ms)
- trace: /api/trips/code/338345 200 done 38344ms (headers 38344ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/613338 200 done 1985ms (headers 1983ms)
- trace: /api/trips/code/321222 200 done 2235ms (headers 2235ms)
- trace: /api/trips/code/800066 200 done 2497ms (headers 2490ms)
- trace: /api/trips/code/112930 200 done 4964ms (headers 4963ms)
- trace: /api/trips/code/112930/photos 200 done 5909ms (headers 5906ms)
- trace: /api/trips/code/112930 200 done 12574ms (headers 12573ms)
- trace: /api/trips/code/260497/photos 200 done 34490ms (headers 34489ms)
- trace: /api/trips/code/260497 200 done 34708ms (headers 34708ms)
- trace: /api/trips/code/260497 200 done 41535ms (headers 41535ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=13.7999&longitude=100.5506&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=18.787&longitude=98.9866&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=19.8903&longitude=102.137&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=21.0293&longitude=105.8355&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=17.9706&longitude=102.6187&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.9139&longitude=108.3405&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=15.49&longitude=101.41&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /tiles.openfreemap.org/fonts/Noto%20Sans%20Bold/0-255.pbf due to access control checks.
- trace: /api/trips/code/613338 200 done 2583ms (headers 2582ms)
- trace: /api/trips/code/321222 200 done 2841ms (headers 2840ms)
- trace: /api/trips/code/800066 200 done 3083ms (headers 3083ms)
- trace: /api/trips/code/842802 200 done 4764ms (headers 4763ms)
- trace: /api/trips/code/842802/photos 200 done 6076ms (headers 6075ms)
- trace: /api/trips/code/842802 200 done 12740ms (headers 12739ms)
- trace: /api/trips/code/842802 200 done 43946ms (headers 43946ms)
- trace: /api/trips/code/842802 200 done 53477ms (headers 53476ms)
- trace: /api/trips/code/842802 200 done 59051ms (headers 59051ms)
- trace: /api/trips/code/842802 200 done 71695ms (headers 71694ms)
- trace: /api/trips/code/526386 200 done 123005ms (headers 123004ms)
- trace: /api/trips/code/526386/photos 200 done 123743ms (headers 123743ms)
- trace: /api/trips/code/526386 200 done 130415ms (headers 130414ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/338345`
- trace: /api/trips/code/338345 200 done 1482ms (headers 1481ms)
- trace: /api/trips/code/338345/photos 200 done 1883ms (headers 1882ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/338345`
- trace: /api/trips/code/338345 200 done 1546ms (headers 1544ms)
- trace: /api/trips/code/338345/photos 200 done 2459ms (headers 2459ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/338345`
- trace: /api/trips/code/338345 200 done 1569ms (headers 1565ms)
- trace: /api/trips/code/338345/photos 200 done 2291ms (headers 2291ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/338345`
- trace: /api/trips/code/338345/photos 200 done 1565ms (headers 1565ms)
- trace: /api/trips/code/338345 200 done 2063ms (headers 2063ms)
- trace: /api/trips/code/338345 200 done 27515ms (headers 27514ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/613338 200 done 3035ms (headers 3035ms)
- trace: /api/trips/code/321222 200 done 3374ms (headers 3374ms)
- trace: /api/trips/code/800066 200 done 3611ms (headers 3611ms)
- trace: /api/trips/code/800435 200 done 5261ms (headers 5260ms)
- trace: /api/trips/code/800435/photos 200 done 5574ms (headers 5574ms)
- trace: /api/trips/code/800435 200 done 11936ms (headers 11935ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/338345`
- trace: /api/trips/code/338345 200 done 741ms (headers 740ms)
- trace: /api/trips/code/338345/photos 200 done 1763ms (headers 1763ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/338345`
- trace: /api/trips/code/338345 200 done 866ms (headers 866ms)
- trace: /api/trips/code/338345/photos 200 done 1146ms (headers 1146ms)
- shots: trip-owner-toggle--toggle-tap-max-16ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/338345`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.893&longitude=12.483&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- trace: /api/trips/code/338345 200 done 1517ms (headers 1454ms)
- trace: /api/trips/code/338345/photos 200 done 2123ms (headers 2122ms)
- trace: /api/trips/code/338345/photos 200 done 78864ms (headers 78864ms)
- trace: /api/trips/code/338345 200 done 78864ms (headers 78864ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/338345`
- trace: /api/trips/code/338345/photos 200 done 1449ms (headers 1449ms)
- trace: /api/trips/code/338345 200 done 1628ms (headers 1628ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1426ms (headers 1426ms)
- trace: /api/trips/code/590346 200 done 1626ms (headers 1626ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/338345`
- trace: /api/trips/code/338345 200 done 731ms (headers 730ms)
- trace: /api/trips/code/338345/photos 200 done 1024ms (headers 1024ms)
- shots: 

## map-odd `/my`
- console: pageerror: /api.open-meteo.com/v1/forecast?latitude=41.9&longitude=12.49&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16 due to access control checks.
- console: pageerror: /tripmaker.co.il/api/trips/code/759892/day-recs due to access control checks.
- trace: /api/trips/code/613338 200 done 2287ms (headers 2287ms)
- trace: /api/trips/code/321222 200 done 2546ms (headers 2545ms)
- trace: /api/trips/code/800066 200 done 2811ms (headers 2811ms)
- trace: /api/trips/code/782208 200 done 6686ms (headers 6685ms)
- trace: /api/trips/code/782208/photos 200 done 7197ms (headers 7197ms)
- trace: /api/trips/code/842650 200 done 22382ms (headers 22381ms)
- trace: /api/trips/code/842650/photos 200 done 23196ms (headers 23195ms)
- trace: /api/trips/code/816212 200 done 37348ms (headers 37348ms)
- trace: /api/trips/code/816212/photos 200 done 38295ms (headers 38295ms)
- trace: /api/trips/code/816212 200 done 43258ms (headers 43258ms)
- trace: /api/trips/code/759892 200 done 52168ms (headers 52168ms)
- trace: /api/trips/code/759892/photos 200 done 52629ms (headers 52628ms)
- trace: /api/trips/code/759892 200 done 59688ms (headers 59688ms)
- trace: /api/trips/code/861476 200 done 69815ms (headers 69815ms)
- trace: /api/trips/code/861476/photos 200 done 70274ms (headers 70274ms)
- trace: /api/trips/code/861476 200 done 77156ms (headers 77156ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/338345`
- trace: /api/trips/code/338345 200 done 1485ms (headers 1485ms)
- trace: /api/trips/code/338345/photos 200 done 1842ms (headers 1841ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/338345`
- trace: /api/trips/code/338345 200 done 1044ms (headers 1044ms)
- trace: /api/trips/code/338345/photos 200 done 1427ms (headers 1426ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/338345`
- trace: /api/trips/code/338345 200 done 1613ms (headers 1613ms)
- trace: /api/trips/code/338345/photos 200 done 2248ms (headers 2244ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/338345#recs`
- trace: /api/trips/code/338345/photos 200 done 1748ms (headers 1747ms)
- trace: /api/trips/code/338345 200 done 2538ms (headers 2534ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1008ms (headers 1007ms)
- trace: /api/trips/code/590346/photos 200 done 1686ms (headers 1685ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 896ms (headers 895ms)
- trace: /api/trips/code/590346/photos 200 done 1462ms (headers 1461ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 890ms (headers 890ms)
- trace: /api/trips/code/590346/photos 200 done 1352ms (headers 1352ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/613338 200 done 2531ms (headers 2531ms)
- trace: /api/trips/code/321222 200 done 2779ms (headers 2779ms)
- trace: /api/trips/code/800066 200 done 3021ms (headers 3021ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/613338 200 done 2893ms (headers 2893ms)
- trace: /api/trips/code/321222 200 done 3155ms (headers 3155ms)
- trace: /api/trips/code/800066 200 done 3437ms (headers 3436ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/338345`
- trace: /api/trips/code/338345 200 done 994ms (headers 993ms)
- trace: /api/trips/code/338345/photos 200 done 1957ms (headers 1956ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/613338 200 done 2572ms (headers 2572ms)
- trace: /api/trips/code/321222 200 done 2847ms (headers 2846ms)
- trace: /api/trips/code/800066 200 done 3118ms (headers 3115ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/613338 200 done 3582ms (headers 3581ms)
- trace: /api/trips/code/321222 200 done 3847ms (headers 3847ms)
- trace: /api/trips/code/800066 200 done 4084ms (headers 4084ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/338345`
- trace: /api/trips/code/338345 200 done 952ms (headers 951ms)
- trace: /api/trips/code/338345/photos 200 done 2163ms (headers 2162ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/613338 200 done 3429ms (headers 3428ms)
- trace: /api/trips/code/321222 200 done 3684ms (headers 3683ms)
- trace: /api/trips/code/800066 200 done 3938ms (headers 3936ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/338345`
- trace: /api/trips/code/338345 200 done 926ms (headers 924ms)
- trace: /api/trips/code/338345/photos 200 done 1190ms (headers 1190ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg

## web-glow `/trip/338345`
- trace: /api/trips/code/338345 200 done 861ms (headers 858ms)
- trace: /api/trips/code/338345/photos 200 done 1156ms (headers 1155ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/338345?ask=flag`
- trace: /api/trips/code/338345/photos 200 done 1767ms (headers 1767ms)
- trace: /api/trips/code/338345 200 done 2995ms (headers 2991ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/338345?ask=ear`
- trace: /api/trips/code/338345/photos 200 done 1069ms (headers 1069ms)
- trace: /api/trips/code/338345 200 done 1587ms (headers 1587ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/338345?ask=tail`
- trace: /api/trips/code/338345 200 done 2326ms (headers 2324ms)
- trace: /api/trips/code/338345/photos 200 done 2699ms (headers 2699ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/338345?ask=old`
- trace: /api/trips/code/338345/photos 200 done 1678ms (headers 1675ms)
- trace: /api/trips/code/338345 200 done 2597ms (headers 2597ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/338345`
- trace: /api/trips/code/338345 200 done 694ms (headers 693ms)
- trace: /api/trips/code/338345/photos 200 done 972ms (headers 971ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/338345`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/338345/photos 200 done 1670ms (headers 1670ms)
- trace: /api/trips/code/338345 200 done 2185ms (headers 2181ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/338345`
- trace: /api/trips/code/338345/photos 200 done 1140ms (headers 1140ms)
- trace: /api/trips/code/338345 200 done 1902ms (headers 1902ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
