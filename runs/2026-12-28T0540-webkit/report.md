# QA walk · 2026-12-28 04:49 UTC

site https://tripmaker.co.il · engine webkit · owner trip 133954 (deleted after)

## ✓ every step was done

**42 different findings** (78 sightings): overlap 11, english 5, mixed-row 1, cut-text 3, too-many-choices 1, empty-fold 5, route-buried 3, below-dock 3, check-failed 1, under-status-bar 9

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone

### - check-failed
- page.evaluate: Target crashed  — trip-owner-fast-recs/2s

### R12 cut-text
- span.cl-notetext "הכרטיסים לקולוסיאום, מוזיאוני הוותיקן, ג" — screens/31-checklist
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
- a.sc-map "מפה" top 16 < 59 — ask-flag/bubble and 3 more scenes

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
- button.map-btn.map-back "חזרה למסלול" ⟷ button.map-day.no-pins "יום 5 ד׳" — lands/map-day

## screens `/my`
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/238982 200 done 13975ms (headers 13974ms)
- trace: /api/trips/code/376995 200 done 14263ms (headers 14263ms)
- trace: /api/trips/code/268693 200 done 14560ms (headers 14560ms)
- trace: /api/trips/code/268693 200 done 33532ms (headers 33532ms)
- trace: /api/trips/code/268693/photos 200 done 34395ms (headers 34395ms)
- trace: /api/trips/code/984004 200 done 44240ms (headers 44239ms)
- trace: /api/trips/code/984004/photos 200 done 44671ms (headers 44671ms)
- trace: /api/trips/code/984004 200 done 52471ms (headers 52471ms)
- trace: /api/trips/code/268693 200 done 53226ms (headers 53224ms)
- trace: /api/trips/code/268693/photos 200 done 53657ms (headers 53657ms)
- trace: /api/trips/code/268693 200 done 58819ms (headers 58819ms)
- trace: /api/trips/code/268693 200 done 62619ms (headers 62619ms)
- trace: /api/trips/code/268693/photos 200 done 63058ms (headers 63058ms)
- trace: /api/trips/code/268693 200 done 71954ms (headers 71954ms)
- trace: /api/trips/code/268693/photos 200 done 72513ms (headers 72513ms)
- trace: /api/trips/code/268693 200 done 80718ms (headers 80717ms)
- trace: /api/trips/code/268693/photos 200 done 81857ms (headers 81857ms)
- trace: /api/trips/code/268693/photos 200 done 93350ms (headers 93349ms)
- trace: /api/trips/code/268693 200 done 93548ms (headers 93545ms)
- trace: /api/trips/code/268693 200 done 110121ms (headers 110121ms)
- trace: /api/trips/code/268693/photos 200 done 110502ms (headers 110501ms)
- trace: /api/trips/code/268693 200 done 121919ms (headers 121916ms)
- trace: /api/trips/code/268693/photos 200 done 122680ms (headers 122679ms)
- trace: /api/trips/code/268693 200 done 133496ms (headers 133495ms)
- trace: /api/trips/code/268693/photos 200 done 133981ms (headers 133981ms)
- trace: /api/trips/code/268693 200 done 149262ms (headers 149262ms)
- trace: /api/trips/code/268693/photos 200 done 149338ms (headers 149338ms)
- trace: /api/trips/code/268693 200 done 157950ms (headers 157949ms)
- trace: /api/trips/code/268693/photos 200 done 158387ms (headers 158387ms)
- trace: /api/trips/code/268693 200 done 172410ms (headers 172410ms)
- trace: /api/trips/code/268693/photos 200 done 172660ms (headers 172660ms)
- trace: /api/trips/code/268693 200 done 182977ms (headers 182976ms)
- trace: /api/trips/code/268693/photos 200 done 183321ms (headers 183321ms)
- trace: /api/trips/code/268693 200 done 192319ms (headers 192318ms)
- trace: /api/trips/code/268693/photos 200 done 192463ms (headers 192463ms)
- trace: /api/trips/code/268693 200 done 198262ms (headers 198261ms)
- trace: /api/trips/code/268693/photos 200 done 198738ms (headers 198735ms)
- trace: /api/trips/code/268693 200 done 204450ms (headers 204449ms)
- trace: /api/trips/code/268693/photos 200 done 204618ms (headers 204618ms)
- trace: /api/trips/code/268693 200 done 210417ms (headers 210416ms)
- trace: /api/trips/code/268693/photos 200 done 210599ms (headers 210598ms)
- trace: /api/trips/code/268693 200 done 220803ms (headers 220801ms)
- trace: /api/trips/code/268693/photos 200 done 221461ms (headers 221461ms)
- trace: /api/trips/code/268693 200 done 230866ms (headers 230866ms)
- trace: /api/trips/code/268693/photos 200 done 230951ms (headers 230951ms)
- trace: /api/trips/code/268693 200 done 242284ms (headers 242284ms)
- trace: /api/trips/code/268693/photos 200 done 242492ms (headers 242491ms)
- trace: /api/trips/code/268693/photos 200 done 248915ms (headers 248915ms)
- trace: /api/trips/code/268693 200 done 249141ms (headers 249140ms)
- trace: /api/trips/code/376995 200 done 255397ms (headers 255397ms)
- trace: /api/trips/code/376995/photos 200 done 255501ms (headers 255500ms)
- trace: /api/trips/code/238982 200 done 263505ms (headers 263504ms)
- trace: /api/trips/code/238982/photos 200 done 263940ms (headers 263939ms)
- trace: /api/trips/code/238982 200 done 270954ms (headers 270954ms)
- trace: /api/trips/code/376995/photos 200 done 272280ms (headers 272279ms)
- trace: /api/trips/code/376995 200 done 272670ms (headers 272670ms)
- trace: /api/trips/code/268693 200 done 282554ms (headers 282554ms)
- trace: /api/trips/code/268693/photos 200 done 283301ms (headers 283300ms)
- trace: /api/trips/code/268693 200 done 292625ms (headers 292625ms)
- trace: /api/trips/code/268693/photos 200 done 292811ms (headers 292810ms)
- trace: /api/trips/code/268693 200 done 303315ms (headers 303262ms)
- trace: /api/trips/code/268693/photos 200 done 303661ms (headers 303658ms)
- trace: /api/trips/code/268693 200 done 315892ms (headers 315892ms)
- trace: /api/trips/code/268693/photos 200 done 316737ms (headers 316737ms)
- trace: /api/trips/code/268693 200 done 322519ms (headers 322518ms)
- trace: /api/trips/code/268693/photos 200 done 322687ms (headers 322686ms)
- trace: /api/trips/code/590346 200 done 339098ms (headers 339098ms)
- trace: /api/trips/code/590346/photos 200 done 340206ms (headers 340206ms)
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
- console: pageerror: /tripmaker.co.il/api/trips/code/219403 due to access control checks.
- console: Failed to load resource: the server responded with a status of 401 (Unauthorized)
- request: 401 /api/auth/back
- trace: /api/trips/code/219403 200 done 8546ms (headers 8546ms)
- trace: /api/trips/code/219403/photos 200 done 8775ms (headers 8771ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## chat-open-twice `/`
- console: Failed to load resource: the server responded with a status of 404 (Not Found)
- request: 404 /api/trips/code/599275
- trace: /api/trips/code/599275 200 done 11512ms (headers 11512ms)
- trace: /api/trips/code/599275/photos 200 done 11851ms (headers 11851ms)
- trace: /api/trips/code/599275 404 done 17448ms (headers 17448ms)
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 745ms (headers 743ms)
- trace: /api/trips/code/731502/photos 200 done 961ms (headers 961ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-pressed-twice `/plan`
- trace: /api/trips/code/723541/photos 200 done 7179ms (headers 7178ms)
- trace: /api/trips/code/723541 200 done 7817ms (headers 7814ms)
- shots: plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/133954`
- trace: /api/trips/code/133954/photos 200 done 1736ms (headers 1736ms)
- trace: /api/trips/code/133954 200 done 2047ms (headers 2047ms)
- trace: /api/trips/code/133954 200 done 10478ms (headers 10478ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/133954`
- trace: /api/trips/code/133954 200 done 946ms (headers 946ms)
- trace: /api/trips/code/133954/photos 200 done 1727ms (headers 1718ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/133954`
- trace: /api/trips/code/133954 200 done 2277ms (headers 2275ms)
- trace: /api/trips/code/133954/photos 200 done 2582ms (headers 2578ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/133954`
- trace: /api/trips/code/133954 200 done 769ms (headers 769ms)
- trace: /api/trips/code/133954/photos 200 done 1081ms (headers 1081ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/133954`
- trace: /api/trips/code/133954 200 done 1534ms (headers 1534ms)
- trace: /api/trips/code/133954/photos 200 done 4482ms (headers 4482ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/133954`
- trace: /api/trips/code/133954 200 done 720ms (headers 720ms)
- trace: /api/trips/code/133954/photos 200 done 975ms (headers 975ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/133954`
- trace: /api/trips/code/133954 200 done 851ms (headers 850ms)
- trace: /api/trips/code/133954/photos 200 done 946ms (headers 946ms)
- trace: /api/trips/code/133954/photos 200 done 15545ms (headers 15545ms)
- trace: /api/trips/code/133954 200 done 17600ms (headers 17598ms)
- trace: files POST 200 {"id":71,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/133954/photos 200 done 21032ms (headers 21029ms)
- trace: /api/trips/code/133954 200 done 22777ms (headers 22777ms)
- trace: /api/trips/code/133954 200 done 29926ms (headers 29926ms)
- trace: /api/trips/code/133954/photos 200 done 30395ms (headers 30395ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/133954`
- trace: /api/trips/code/133954 200 done 801ms (headers 800ms)
- trace: /api/trips/code/133954/photos 200 done 1082ms (headers 1081ms)
- trace: /api/trips/code/133954 200 done 7412ms (headers 7406ms)
- trace: /api/trips/code/133954/photos 200 done 8070ms (headers 8070ms)
- trace: /api/trips/code/133954 200 done 22029ms (headers 22028ms)
- trace: /api/trips/code/133954 200 done 25772ms (headers 25772ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/238982 200 done 1962ms (headers 1962ms)
- trace: /api/trips/code/376995 200 done 2268ms (headers 2266ms)
- trace: /api/trips/code/268693 200 done 2583ms (headers 2582ms)
- trace: /api/trips/code/517114 200 done 4108ms (headers 4108ms)
- trace: /api/trips/code/517114/photos 200 done 4588ms (headers 4587ms)
- trace: /api/trips/code/517114 200 done 10535ms (headers 10535ms)
- trace: /api/trips/code/207304/photos 200 done 29922ms (headers 29922ms)
- trace: /api/trips/code/207304 200 done 30134ms (headers 30133ms)
- trace: /api/trips/code/207304 200 done 37233ms (headers 37233ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/238982 200 done 2551ms (headers 2551ms)
- trace: /api/trips/code/376995 200 done 2848ms (headers 2847ms)
- trace: /api/trips/code/268693 200 done 3130ms (headers 3130ms)
- trace: /api/trips/code/682203 200 done 5005ms (headers 5005ms)
- trace: /api/trips/code/682203/photos 200 done 5703ms (headers 5703ms)
- trace: /api/trips/code/682203 200 done 12696ms (headers 12696ms)
- trace: /api/trips/code/682203 200 done 37684ms (headers 37684ms)
- trace: /api/trips/code/682203 200 done 46721ms (headers 46721ms)
- trace: /api/trips/code/682203 200 done 51352ms (headers 51352ms)
- trace: /api/trips/code/682203 200 done 62069ms (headers 62068ms)
- trace: /api/trips/code/660786 200 done 106764ms (headers 106764ms)
- trace: /api/trips/code/660786/photos 200 done 107062ms (headers 107062ms)
- trace: /api/trips/code/660786 200 done 113791ms (headers 113791ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/133954`
- trace: /api/trips/code/133954 200 done 783ms (headers 782ms)
- trace: /api/trips/code/133954/photos 200 done 1052ms (headers 1045ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/133954`
- trace: /api/trips/code/133954 200 done 744ms (headers 743ms)
- trace: /api/trips/code/133954/photos 200 done 1521ms (headers 1521ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/133954`
- trace: /api/trips/code/133954/photos 200 done 1118ms (headers 1117ms)
- trace: /api/trips/code/133954 200 done 1832ms (headers 1831ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/133954`
- trace: /api/trips/code/133954 200 done 1129ms (headers 1129ms)
- trace: /api/trips/code/133954/photos 200 done 1391ms (headers 1391ms)
- trace: /api/trips/code/133954 200 done 21628ms (headers 21627ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/238982 200 done 1989ms (headers 1989ms)
- trace: /api/trips/code/376995 200 done 2284ms (headers 2284ms)
- trace: /api/trips/code/268693 200 done 2574ms (headers 2573ms)
- trace: /api/trips/code/459181 200 done 6684ms (headers 6684ms)
- trace: /api/trips/code/459181/photos 200 done 7009ms (headers 7008ms)
- trace: /api/trips/code/459181 200 done 13275ms (headers 13275ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/133954`
- trace: /api/trips/code/133954 200 done 988ms (headers 986ms)
- trace: /api/trips/code/133954/photos 200 done 1065ms (headers 1063ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/133954`
- trace: /api/trips/code/133954/photos 200 done 1539ms (headers 1538ms)
- trace: /api/trips/code/133954 200 done 2288ms (headers 2288ms)
- shots: trip-owner-toggle--toggle-tap-max-7ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/133954`
- trace: /api/trips/code/133954/photos 200 done 1660ms (headers 1659ms)
- trace: /api/trips/code/133954 200 done 2155ms (headers 2154ms)
- trace: /api/trips/code/133954 200 done 61988ms (headers 61988ms)
- trace: /api/trips/code/133954/photos 200 done 62616ms (headers 62616ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/133954`
- trace: /api/trips/code/133954 200 done 1270ms (headers 1268ms)
- trace: /api/trips/code/133954/photos 200 done 1865ms (headers 1865ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1594ms (headers 1592ms)
- trace: /api/trips/code/590346/photos 200 done 2726ms (headers 2724ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/133954`
- trace: /api/trips/code/133954 200 done 813ms (headers 812ms)
- trace: /api/trips/code/133954/photos 200 done 1123ms (headers 1123ms)
- trace: /api/trips/code/133954 200 done 7142ms (headers 7138ms)
- trace: /api/trips/code/133954/photos 200 done 12655ms (headers 12655ms)
- shots: map-wide--first-screen.jpg, map-wide--map.jpg, map-wide--stop.jpg

## map-odd `/my`
- trace: /api/trips/code/238982 200 done 2837ms (headers 2836ms)
- trace: /api/trips/code/376995 200 done 3114ms (headers 3114ms)
- trace: /api/trips/code/268693 200 done 3418ms (headers 3417ms)
- trace: /api/trips/code/764316 200 done 9142ms (headers 9140ms)
- trace: /api/trips/code/764316/photos 200 done 9615ms (headers 9614ms)
- trace: /api/trips/code/920761 200 done 22164ms (headers 22164ms)
- trace: /api/trips/code/920761/photos 200 done 22170ms (headers 22165ms)
- trace: /api/trips/code/545486/photos 200 done 35607ms (headers 35607ms)
- trace: /api/trips/code/545486 200 done 35872ms (headers 35872ms)
- trace: /api/trips/code/545486 200 done 42102ms (headers 42073ms)
- trace: /api/trips/code/356113 200 done 47829ms (headers 47828ms)
- trace: /api/trips/code/356113/photos 200 done 48453ms (headers 48453ms)
- trace: /api/trips/code/356113 200 done 54038ms (headers 54038ms)
- trace: /api/trips/code/356113 200 done 58090ms (headers 58089ms)
- trace: /api/trips/code/662744 200 done 61953ms (headers 61949ms)
- trace: /api/trips/code/662744/photos 200 done 63280ms (headers 63280ms)
- trace: /api/trips/code/662744 200 done 68470ms (headers 68470ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/133954`
- trace: /api/trips/code/133954 200 done 901ms (headers 901ms)
- trace: /api/trips/code/133954/photos 200 done 1837ms (headers 1837ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/133954`
- trace: /api/trips/code/133954/photos 200 done 1670ms (headers 1669ms)
- trace: /api/trips/code/133954 200 done 2073ms (headers 2073ms)
- trace: shot 2s: page.screenshot: Timeout 30000ms exceeded.
- trace: shot 5s: page.screenshot: Target crashed 
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/133954`
- trace: /api/trips/code/133954/photos 200 done 1620ms (headers 1620ms)
- trace: /api/trips/code/133954 200 done 2132ms (headers 2132ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/133954#recs`
- trace: /api/trips/code/133954 200 done 1787ms (headers 1787ms)
- trace: /api/trips/code/133954/photos 200 done 2386ms (headers 2386ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 959ms (headers 957ms)
- trace: /api/trips/code/590346/photos 200 done 1402ms (headers 1402ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 957ms (headers 957ms)
- trace: /api/trips/code/590346/photos 200 done 998ms (headers 961ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 822ms (headers 821ms)
- trace: /api/trips/code/590346/photos 200 done 1189ms (headers 1189ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/238982 200 done 2053ms (headers 2052ms)
- trace: /api/trips/code/376995 200 done 2337ms (headers 2337ms)
- trace: /api/trips/code/268693 200 done 2634ms (headers 2633ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/238982 200 done 2241ms (headers 2241ms)
- trace: /api/trips/code/376995 200 done 2544ms (headers 2542ms)
- trace: /api/trips/code/268693 200 done 2854ms (headers 2853ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/133954`
- trace: /api/trips/code/133954 200 done 875ms (headers 875ms)
- trace: /api/trips/code/133954/photos 200 done 1111ms (headers 1111ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/238982 200 done 2128ms (headers 2128ms)
- trace: /api/trips/code/376995 200 done 2417ms (headers 2417ms)
- trace: /api/trips/code/268693 200 done 2701ms (headers 2701ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/238982 200 done 2317ms (headers 2317ms)
- trace: /api/trips/code/376995 200 done 2620ms (headers 2619ms)
- trace: /api/trips/code/268693 200 done 2926ms (headers 2926ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/133954`
- trace: /api/trips/code/133954 200 done 756ms (headers 756ms)
- trace: /api/trips/code/133954/photos 200 done 1008ms (headers 1007ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/238982 200 done 2747ms (headers 2747ms)
- trace: /api/trips/code/376995 200 done 3049ms (headers 3046ms)
- trace: /api/trips/code/268693 200 done 3353ms (headers 3353ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/133954`
- trace: /api/trips/code/133954 200 done 800ms (headers 799ms)
- trace: /api/trips/code/133954/photos 200 done 1912ms (headers 1910ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg

## web-glow `/trip/133954`
- trace: /api/trips/code/133954 200 done 1589ms (headers 1586ms)
- trace: /api/trips/code/133954/photos 200 done 2430ms (headers 2426ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/133954?ask=flag`
- trace: /api/trips/code/133954 200 done 1359ms (headers 1359ms)
- trace: /api/trips/code/133954/photos 200 done 2562ms (headers 2562ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/133954?ask=ear`
- trace: /api/trips/code/133954 200 done 988ms (headers 988ms)
- trace: /api/trips/code/133954/photos 200 done 1224ms (headers 1223ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/133954?ask=tail`
- trace: /api/trips/code/133954 200 done 1432ms (headers 1431ms)
- trace: /api/trips/code/133954/photos 200 done 1674ms (headers 1673ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/133954?ask=old`
- trace: /api/trips/code/133954 200 done 901ms (headers 901ms)
- trace: /api/trips/code/133954/photos 200 done 1689ms (headers 1680ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/133954`
- trace: /api/trips/code/133954 200 done 815ms (headers 814ms)
- trace: /api/trips/code/133954/photos 200 done 1074ms (headers 1074ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/133954`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/133954/photos 200 done 1753ms (headers 1751ms)
- trace: /api/trips/code/133954 200 done 2249ms (headers 2249ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/133954`
- trace: /api/trips/code/133954/photos 200 done 1724ms (headers 1723ms)
- trace: /api/trips/code/133954 200 done 2113ms (headers 2112ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
