# QA walk · 2026-12-24 04:49 UTC

site https://tripmaker.co.il · engine webkit · owner trip 340775 (deleted after)

## ✗ 3 failed steps
- **trip-owner-rain**: rainDay: no rain line; day chips: ☀️ 14°
- **lands**: landsWalk: page.evaluate: Target page, context or browser has been closed
- **map-wide**: mapWide: page.setViewportSize: Target page, context or browser has been closed

**40 different findings** (74 sightings): overlap 8, english 5, mixed-row 2, cut-text 3, too-many-choices 2, check-failed 1, route-buried 2, empty-fold 4, under-status-bar 12, below-dock 1

### - check-failed
- page.evaluate: Target page, context or browser has been closed — lands/day-1

### R15 below-dock
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit
- button.hg-have "כבר הזמנתי" | a.hg-search "הזמנה בבוקינג" — heights 46/46, radius 999px, bare+boxed — trip-owner-ready/next-tapped and 1 more scenes

### R7 too-many-choices
- 10 separate things to do in one sheet (10 targets) — trip-owner-transit/other-phone
- 10 separate things to do in one sheet (11 targets) — trip-owner-motion/leg

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R12 cut-text
- span.cl-notetext "הקולוסיאום, מוזיאוני הוותיקן, גלריית בור" — screens/30-checklist
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days

### R4 empty-fold
- only 40% of the first screen has content — web-map/map
- only 30% of the first screen has content — map-visitor/map and 1 more scenes
- only 15% of the first screen has content — map-odd/empty
- only 25% of the first screen has content — map-odd/one-day

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/22-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/25-reminders
- span.nb-sum "Sculpture by Gian Lorenzo Bernini": "Sculpture by Gian Lorenzo Bernini" — screens/33-nearby
- span.day-chip.day-hotel "צ'ק-אין · Hotel Gracery Shinjuku": "צ'ק-אין · Hotel Gracery Shinjuku" — trip-owner-ready/first-screen

### R2 overlap
- a.my-next "30 ימים ליציאה הטיול הבא · בתכנון רומא ב" ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים" — screens and 1 more scenes
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#recs-btn.action-btn.tab-btn "המלצות" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- a.my-next "🧭 120 ימים ליציאה הטיול הבא · בתכנון טי" ⟷ button.mt-more.mn-more "פעולות לטיול שחיכה" — long-away/my
- a.my-next "🧭 1 יום ליציאה הטיול הבא · בתכנון בדיקת" ⟷ button.mt-more.mn-more "פעולות לבדיקת מזג אוויר" — lands and 4 more scenes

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
- a.sc-map "מפה" top 16 < 59 — ask-flag/bubble and 3 more scenes

## screens `/my`
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/999582 200 done 12702ms (headers 12701ms)
- trace: /api/trips/code/853165 200 done 13039ms (headers 13037ms)
- trace: /api/trips/code/486321 200 done 13333ms (headers 13332ms)
- trace: /api/trips/code/486321 200 done 32732ms (headers 32732ms)
- trace: /api/trips/code/486321/photos 200 done 33220ms (headers 33220ms)
- trace: /api/trips/code/795238 200 done 42679ms (headers 42678ms)
- trace: /api/trips/code/795238/photos 200 done 43666ms (headers 43666ms)
- trace: /api/trips/code/486321 200 done 51396ms (headers 51396ms)
- trace: /api/trips/code/486321/photos 200 done 52376ms (headers 52376ms)
- trace: /api/trips/code/486321 200 done 56621ms (headers 56621ms)
- trace: /api/trips/code/486321 200 done 61788ms (headers 61785ms)
- trace: /api/trips/code/486321/photos 200 done 62504ms (headers 62504ms)
- trace: /api/trips/code/486321 200 done 70834ms (headers 70833ms)
- trace: /api/trips/code/486321/photos 200 done 71802ms (headers 71798ms)
- trace: /api/trips/code/486321 200 done 79626ms (headers 79625ms)
- trace: /api/trips/code/486321/photos 200 done 79805ms (headers 79805ms)
- trace: /api/trips/code/486321/photos 200 done 92675ms (headers 92674ms)
- trace: /api/trips/code/486321 200 done 92873ms (headers 92869ms)
- trace: /api/trips/code/486321 200 done 111217ms (headers 111212ms)
- trace: /api/trips/code/486321/photos 200 done 111493ms (headers 111486ms)
- trace: /api/trips/code/486321 200 done 123830ms (headers 123830ms)
- trace: /api/trips/code/486321/photos 200 done 123956ms (headers 123953ms)
- trace: /api/trips/code/486321 200 done 136264ms (headers 136264ms)
- trace: /api/trips/code/486321/photos 200 done 136445ms (headers 136445ms)
- trace: /api/trips/code/486321 200 done 152226ms (headers 152226ms)
- trace: /api/trips/code/486321/photos 200 done 152321ms (headers 152318ms)
- trace: /api/trips/code/486321 200 done 161474ms (headers 161474ms)
- trace: /api/trips/code/486321/photos 200 done 161989ms (headers 161983ms)
- trace: /api/trips/code/486321 200 done 172037ms (headers 172037ms)
- trace: /api/trips/code/486321/photos 200 done 172791ms (headers 172787ms)
- trace: /api/trips/code/486321 200 done 181898ms (headers 181897ms)
- trace: /api/trips/code/486321/photos 200 done 182193ms (headers 182192ms)
- trace: /api/trips/code/486321 200 done 187946ms (headers 187946ms)
- trace: /api/trips/code/486321/photos 200 done 188698ms (headers 188696ms)
- trace: /api/trips/code/486321 200 done 194342ms (headers 194341ms)
- trace: /api/trips/code/486321/photos 200 done 194511ms (headers 194511ms)
- trace: /api/trips/code/486321 200 done 200689ms (headers 200688ms)
- trace: /api/trips/code/486321/photos 200 done 200868ms (headers 200867ms)
- trace: /api/trips/code/486321 200 done 212348ms (headers 212348ms)
- trace: /api/trips/code/486321/photos 200 done 212531ms (headers 212531ms)
- trace: /api/trips/code/486321 200 done 217921ms (headers 217919ms)
- trace: /api/trips/code/486321/photos 200 done 218098ms (headers 218098ms)
- trace: /api/trips/code/486321 200 done 230490ms (headers 230487ms)
- trace: /api/trips/code/486321/photos 200 done 231359ms (headers 231358ms)
- trace: /api/trips/code/486321 200 done 236483ms (headers 236483ms)
- trace: /api/trips/code/486321/photos 200 done 236935ms (headers 236935ms)
- trace: /api/trips/code/853165 200 done 243026ms (headers 243026ms)
- trace: /api/trips/code/853165/photos 200 done 243437ms (headers 243437ms)
- trace: /api/trips/code/999582 200 done 252188ms (headers 252181ms)
- trace: /api/trips/code/999582/photos 200 done 252557ms (headers 252557ms)
- trace: /api/trips/code/999582 200 done 259566ms (headers 259566ms)
- trace: /api/trips/code/853165 200 done 260634ms (headers 260633ms)
- trace: /api/trips/code/853165/photos 200 done 261026ms (headers 261025ms)
- trace: /api/trips/code/486321/photos 200 done 271562ms (headers 271560ms)
- trace: /api/trips/code/486321 200 done 271727ms (headers 271727ms)
- trace: /api/trips/code/486321 200 done 281431ms (headers 281430ms)
- trace: /api/trips/code/486321/photos 200 done 281614ms (headers 281614ms)
- trace: /api/trips/code/486321 200 done 292390ms (headers 292389ms)
- trace: /api/trips/code/486321/photos 200 done 292564ms (headers 292563ms)
- trace: /api/trips/code/486321 200 done 305112ms (headers 305112ms)
- trace: /api/trips/code/486321/photos 200 done 305299ms (headers 305299ms)
- trace: /api/trips/code/486321 200 done 310795ms (headers 310795ms)
- trace: /api/trips/code/486321/photos 200 done 311015ms (headers 311015ms)
- trace: /api/trips/code/590346 200 done 325910ms (headers 325909ms)
- trace: /api/trips/code/590346/photos 200 done 326853ms (headers 326852ms)
- trace: /api/trips/code/590346 200 done 329456ms (headers 329456ms)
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
- console: pageerror: /tripmaker.co.il/api/trips/code/324312 due to access control checks.
- console: Failed to load resource: the server responded with a status of 401 (Unauthorized)
- request: 401 /api/auth/back
- trace: /api/trips/code/324312 200 done 10998ms (headers 10996ms)
- trace: /api/trips/code/324312/photos 200 done 11202ms (headers 11202ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502 200 done 710ms (headers 709ms)
- trace: /api/trips/code/731502/photos 200 done 999ms (headers 999ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/340775`
- trace: /api/trips/code/340775 200 done 1470ms (headers 1421ms)
- trace: /api/trips/code/340775/photos 200 done 2564ms (headers 2564ms)
- trace: /api/trips/code/340775 200 done 9678ms (headers 9678ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/340775`
- trace: /api/trips/code/340775 200 done 1015ms (headers 1013ms)
- trace: /api/trips/code/340775/photos 200 done 1391ms (headers 1389ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/340775`
- trace: /api/trips/code/340775 200 done 1465ms (headers 1465ms)
- trace: /api/trips/code/340775/photos 200 done 2280ms (headers 2279ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/340775`
- trace: /api/trips/code/340775 200 done 898ms (headers 897ms)
- trace: /api/trips/code/340775/photos 200 done 1292ms (headers 1292ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/340775`
- trace: /api/trips/code/340775 200 done 887ms (headers 886ms)
- trace: /api/trips/code/340775/photos 200 done 4576ms (headers 4575ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/340775`
- trace: /api/trips/code/340775 200 done 824ms (headers 821ms)
- trace: /api/trips/code/340775/photos 200 done 1108ms (headers 1107ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/340775`
- trace: /api/trips/code/340775 200 done 1604ms (headers 1604ms)
- trace: /api/trips/code/340775/photos 200 done 2604ms (headers 2604ms)
- trace: /api/trips/code/340775/photos 200 done 16460ms (headers 16460ms)
- trace: /api/trips/code/340775 200 done 17099ms (headers 17099ms)
- trace: files POST 200 {"id":44,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/340775/photos 200 done 20230ms (headers 20230ms)
- trace: /api/trips/code/340775 200 done 22029ms (headers 22028ms)
- trace: /api/trips/code/340775/photos 200 done 28043ms (headers 28042ms)
- trace: /api/trips/code/340775 200 done 28422ms (headers 28422ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/340775`
- trace: /api/trips/code/340775 200 done 774ms (headers 774ms)
- trace: /api/trips/code/340775/photos 200 done 1055ms (headers 1054ms)
- trace: /api/trips/code/340775 200 done 8578ms (headers 8578ms)
- trace: /api/trips/code/340775/photos 200 done 9647ms (headers 9647ms)
- shots: trip-owner-rain--no-line.jpg

## weather-towns `/my`
- trace: /api/trips/code/999582 200 done 2544ms (headers 2544ms)
- trace: /api/trips/code/853165 200 done 2835ms (headers 2835ms)
- trace: /api/trips/code/486321 200 done 3334ms (headers 3332ms)
- trace: /api/trips/code/194088 200 done 6702ms (headers 6699ms)
- trace: /api/trips/code/194088/photos 200 done 7754ms (headers 7751ms)
- trace: /api/trips/code/194088 200 done 13743ms (headers 13743ms)
- trace: /api/trips/code/993916 200 done 32977ms (headers 32977ms)
- trace: /api/trips/code/993916/photos 200 done 33611ms (headers 33609ms)
- trace: /api/trips/code/993916 200 done 39851ms (headers 39850ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- trace: /api/trips/code/999582 200 done 1960ms (headers 1959ms)
- trace: /api/trips/code/853165 200 done 2252ms (headers 2248ms)
- trace: /api/trips/code/486321 200 done 2546ms (headers 2546ms)
- trace: /api/trips/code/675003 200 done 5821ms (headers 5809ms)
- trace: /api/trips/code/675003/photos 200 done 7482ms (headers 7482ms)
- trace: shot day-1: page.screenshot: Timeout 30000ms exceeded.
- shots: lands--day-1.jpg

## trip-owner-add-stop `/trip/340775`
- trace: /api/trips/code/340775 200 done 1439ms (headers 1439ms)
- trace: /api/trips/code/340775/photos 200 done 2294ms (headers 2293ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/340775`
- trace: /api/trips/code/340775 200 done 1748ms (headers 1746ms)
- trace: /api/trips/code/340775/photos 200 done 2026ms (headers 2021ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/340775`
- trace: /api/trips/code/340775 200 done 792ms (headers 792ms)
- trace: /api/trips/code/340775/photos 200 done 1833ms (headers 1833ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/340775`
- trace: /api/trips/code/340775 200 done 1485ms (headers 1485ms)
- trace: /api/trips/code/340775/photos 200 done 2654ms (headers 2643ms)
- trace: /api/trips/code/340775 200 done 23216ms (headers 23216ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/999582 200 done 2543ms (headers 2543ms)
- trace: /api/trips/code/853165 200 done 2993ms (headers 2993ms)
- trace: /api/trips/code/486321 200 done 3281ms (headers 3280ms)
- trace: /api/trips/code/211735/photos 200 done 5655ms (headers 5654ms)
- trace: /api/trips/code/211735 200 done 5949ms (headers 5949ms)
- trace: /api/trips/code/211735 200 done 13127ms (headers 13126ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/340775`
- trace: /api/trips/code/340775 200 done 880ms (headers 880ms)
- trace: /api/trips/code/340775/photos 200 done 1813ms (headers 1813ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/340775`
- trace: /api/trips/code/340775 200 done 1509ms (headers 1505ms)
- trace: /api/trips/code/340775/photos 200 done 1830ms (headers 1830ms)
- shots: trip-owner-toggle--toggle-tap-max-9ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/340775`
- trace: /api/trips/code/340775 200 done 1529ms (headers 1529ms)
- trace: /api/trips/code/340775/photos 200 done 2288ms (headers 2288ms)
- trace: /api/trips/code/340775 200 done 61250ms (headers 61249ms)
- trace: /api/trips/code/340775/photos 200 done 62216ms (headers 62215ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/340775`
- trace: /api/trips/code/340775 200 done 993ms (headers 993ms)
- trace: /api/trips/code/340775/photos 200 done 1346ms (headers 1346ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346/photos 200 done 1928ms (headers 1928ms)
- trace: /api/trips/code/590346 200 done 2569ms (headers 2568ms)
- trace: /api/trips/code/590346 200 done 8163ms (headers 8162ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/340775`
- trace: /api/trips/code/340775 200 done 1719ms (headers 1718ms)
- trace: /api/trips/code/340775/photos 200 done 2431ms (headers 2431ms)
- shots: 

## map-odd `/my`
- trace: /api/trips/code/999582 200 done 1829ms (headers 1828ms)
- trace: /api/trips/code/853165 200 done 2120ms (headers 2119ms)
- trace: /api/trips/code/486321 200 done 2456ms (headers 2456ms)
- trace: /api/trips/code/392715/photos 200 done 8462ms (headers 8462ms)
- trace: /api/trips/code/392715 200 done 8836ms (headers 8836ms)
- trace: /api/trips/code/392715 200 done 14225ms (headers 14225ms)
- trace: /api/trips/code/137048 200 done 21128ms (headers 21127ms)
- trace: /api/trips/code/137048/photos 200 done 21201ms (headers 21201ms)
- trace: /api/trips/code/137048 200 done 26826ms (headers 26826ms)
- trace: /api/trips/code/726210 200 done 33568ms (headers 33568ms)
- trace: /api/trips/code/726210/photos 200 done 33773ms (headers 33773ms)
- trace: /api/trips/code/726210 200 done 42001ms (headers 42001ms)
- trace: /api/trips/code/501289 200 done 46142ms (headers 46142ms)
- trace: /api/trips/code/501289/photos 200 done 46343ms (headers 46343ms)
- trace: /api/trips/code/501289 200 done 53461ms (headers 53460ms)
- trace: /api/trips/code/169412 200 done 60297ms (headers 60297ms)
- trace: /api/trips/code/169412/photos 200 done 61139ms (headers 61138ms)
- trace: /api/trips/code/169412 200 done 67926ms (headers 67925ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/340775`
- trace: /api/trips/code/340775 200 done 789ms (headers 789ms)
- trace: /api/trips/code/340775/photos 200 done 1775ms (headers 1775ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/340775`
- trace: /api/trips/code/340775 200 done 889ms (headers 889ms)
- trace: /api/trips/code/340775/photos 200 done 1183ms (headers 1183ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/340775`
- trace: /api/trips/code/340775/photos 200 done 1082ms (headers 1082ms)
- trace: /api/trips/code/340775 200 done 1511ms (headers 1510ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/340775#recs`
- trace: /api/trips/code/340775/photos 200 done 1661ms (headers 1661ms)
- trace: /api/trips/code/340775 200 done 2121ms (headers 2121ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 867ms (headers 866ms)
- trace: /api/trips/code/590346/photos 200 done 2044ms (headers 2043ms)
- trace: /api/trips/code/590346 200 done 4969ms (headers 4968ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 1812ms (headers 1812ms)
- trace: /api/trips/code/590346/photos 200 done 2142ms (headers 2142ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 954ms (headers 954ms)
- trace: /api/trips/code/590346/photos 200 done 2051ms (headers 2051ms)
- trace: /api/trips/code/590346 200 done 5387ms (headers 5387ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/999582 200 done 2750ms (headers 2750ms)
- trace: /api/trips/code/853165 200 done 3064ms (headers 3060ms)
- trace: /api/trips/code/486321 200 done 3347ms (headers 3347ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/999582 200 done 2703ms (headers 2699ms)
- trace: /api/trips/code/853165 200 done 2991ms (headers 2991ms)
- trace: /api/trips/code/486321 200 done 3292ms (headers 3292ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/340775`
- trace: /api/trips/code/340775 200 done 1967ms (headers 1967ms)
- trace: /api/trips/code/340775/photos 200 done 2269ms (headers 2269ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/999582 200 done 2728ms (headers 2724ms)
- trace: /api/trips/code/853165 200 done 3038ms (headers 3038ms)
- trace: /api/trips/code/486321 200 done 3340ms (headers 3339ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/999582 200 done 2665ms (headers 2662ms)
- trace: /api/trips/code/853165 200 done 3003ms (headers 3003ms)
- trace: /api/trips/code/486321 200 done 3290ms (headers 3290ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/340775`
- trace: /api/trips/code/340775 200 done 1012ms (headers 1012ms)
- trace: /api/trips/code/340775/photos 200 done 1909ms (headers 1909ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/999582 200 done 3091ms (headers 3090ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/340775`
- trace: /api/trips/code/340775 200 done 1761ms (headers 1760ms)
- trace: /api/trips/code/340775/photos 200 done 2950ms (headers 2950ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg, web-tabs--day-sheet.jpg

## web-glow `/trip/340775`
- trace: /api/trips/code/340775 200 done 911ms (headers 909ms)
- trace: /api/trips/code/340775/photos 200 done 1194ms (headers 1193ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/340775?ask=flag`
- trace: /api/trips/code/340775 200 done 1343ms (headers 1343ms)
- trace: /api/trips/code/340775/photos 200 done 2103ms (headers 2102ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/340775?ask=ear`
- trace: /api/trips/code/340775 200 done 1486ms (headers 1485ms)
- trace: /api/trips/code/340775/photos 200 done 2340ms (headers 2340ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/340775?ask=tail`
- trace: /api/trips/code/340775 200 done 968ms (headers 968ms)
- trace: /api/trips/code/340775/photos 200 done 1205ms (headers 1204ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/340775?ask=old`
- trace: /api/trips/code/340775 200 done 970ms (headers 970ms)
- trace: /api/trips/code/340775/photos 200 done 1263ms (headers 1263ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/340775`
- trace: /api/trips/code/340775/photos 200 done 1674ms (headers 1674ms)
- trace: /api/trips/code/340775 200 done 2262ms (headers 2262ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/340775`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/340775 200 done 2671ms (headers 2671ms)
- trace: /api/trips/code/340775/photos 200 done 2681ms (headers 2681ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/340775`
- trace: /api/trips/code/340775 200 done 1617ms (headers 1617ms)
- trace: /api/trips/code/340775/photos 200 done 1884ms (headers 1883ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
