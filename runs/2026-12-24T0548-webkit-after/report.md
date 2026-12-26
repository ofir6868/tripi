# QA walk · 2026-12-24 05:41 UTC

site https://tripmaker.co.il · engine webkit · owner trip 713402 (deleted after)

## ✗ 1 failed steps
- **screens**: everyScreen: screens not reached: checklist-edit: locator.click: Timeout 6000ms exceeded.

**12 different findings** (13 sightings): overlap 6, english 4, mixed-row 1, cut-text 1

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit

### R12 cut-text
- span.cl-notetext "כרטיסים לקולוסיאום, למוזיאוני הוותיקן, ל" — screens/30-checklist

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/22-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/25-reminders
- span.nb-sum "Sculpture by Gian Lorenzo Bernini": "Sculpture by Gian Lorenzo Bernini" — screens/33-nearby

### R2 overlap
- a.my-next "30 ימים ליציאה הטיול הבא · בתכנון רומא ב" ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים" — screens
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby
- button#recs-btn.action-btn.tab-btn "המלצות" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/33-nearby

## screens `/my`
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/869744 200 done 12074ms (headers 12074ms)
- trace: /api/trips/code/388795 200 done 12322ms (headers 12322ms)
- trace: /api/trips/code/815698 200 done 14630ms (headers 14630ms)
- trace: /api/trips/code/815698/photos 200 done 30018ms (headers 30018ms)
- trace: /api/trips/code/815698 200 done 30174ms (headers 30173ms)
- trace: /api/trips/code/815698 200 done 38256ms (headers 38255ms)
- trace: /api/trips/code/483656 200 done 38882ms (headers 38881ms)
- trace: /api/trips/code/483656/photos 200 done 39276ms (headers 39276ms)
- trace: /api/trips/code/815698 200 done 47704ms (headers 47704ms)
- trace: /api/trips/code/815698/photos 200 done 48104ms (headers 48102ms)
- trace: /api/trips/code/815698 200 done 52359ms (headers 52357ms)
- trace: /api/trips/code/815698 200 done 60935ms (headers 60934ms)
- trace: /api/trips/code/815698/photos 200 done 61175ms (headers 61175ms)
- trace: /api/trips/code/815698 200 done 68444ms (headers 68442ms)
- trace: /api/trips/code/815698/photos 200 done 69544ms (headers 69544ms)
- trace: /api/trips/code/815698 200 done 76413ms (headers 76413ms)
- trace: /api/trips/code/815698/photos 200 done 76587ms (headers 76587ms)
- trace: /api/trips/code/815698 200 done 88540ms (headers 88540ms)
- trace: /api/trips/code/815698/photos 200 done 88859ms (headers 88858ms)
- trace: /api/trips/code/815698 200 done 105015ms (headers 105013ms)
- trace: /api/trips/code/815698/photos 200 done 105287ms (headers 105285ms)
- trace: /api/trips/code/815698 200 done 115119ms (headers 115119ms)
- trace: /api/trips/code/815698/photos 200 done 115978ms (headers 115977ms)
- trace: /api/trips/code/815698 200 done 126017ms (headers 126017ms)
- trace: /api/trips/code/815698/photos 200 done 126322ms (headers 126322ms)
- trace: /api/trips/code/815698 200 done 140468ms (headers 140466ms)
- trace: /api/trips/code/815698/photos 200 done 140672ms (headers 140672ms)
- trace: /api/trips/code/815698 200 done 148997ms (headers 148997ms)
- trace: /api/trips/code/815698/photos 200 done 149429ms (headers 149428ms)
- trace: /api/trips/code/815698 200 done 158875ms (headers 158875ms)
- trace: /api/trips/code/815698/photos 200 done 159161ms (headers 159161ms)
- trace: /api/trips/code/815698 200 done 167650ms (headers 167650ms)
- trace: /api/trips/code/815698/photos 200 done 167834ms (headers 167834ms)
- trace: /api/trips/code/815698 200 done 173530ms (headers 173530ms)
- trace: /api/trips/code/815698/photos 200 done 173866ms (headers 173866ms)
- trace: /api/trips/code/815698 200 done 179495ms (headers 179495ms)
- trace: /api/trips/code/815698/photos 200 done 179566ms (headers 179566ms)
- trace: /api/trips/code/815698 200 done 185392ms (headers 185390ms)
- trace: /api/trips/code/815698/photos 200 done 186353ms (headers 186316ms)
- trace: /api/trips/code/815698 200 done 195303ms (headers 195303ms)
- trace: /api/trips/code/815698/photos 200 done 196152ms (headers 196151ms)
- trace: /api/trips/code/815698 200 done 201118ms (headers 201117ms)
- trace: /api/trips/code/815698/photos 200 done 201524ms (headers 201524ms)
- trace: /api/trips/code/815698 200 done 212566ms (headers 212565ms)
- trace: /api/trips/code/815698/photos 200 done 213569ms (headers 213569ms)
- trace: /api/trips/code/815698 200 done 218883ms (headers 218883ms)
- trace: /api/trips/code/815698/photos 200 done 219326ms (headers 219321ms)
- trace: /api/trips/code/388795 200 done 224700ms (headers 224699ms)
- trace: /api/trips/code/388795/photos 200 done 225159ms (headers 225159ms)
- trace: /api/trips/code/388795 200 done 231996ms (headers 231996ms)
- trace: /api/trips/code/869744 200 done 232769ms (headers 232769ms)
- trace: /api/trips/code/869744/photos 200 done 233091ms (headers 233091ms)
- trace: /api/trips/code/869744 200 done 239233ms (headers 239232ms)
- trace: /api/trips/code/388795 200 done 241916ms (headers 241913ms)
- trace: /api/trips/code/388795/photos 200 done 242290ms (headers 242290ms)
- trace: /api/trips/code/815698 200 done 256105ms (headers 256105ms)
- trace: /api/trips/code/815698/photos 200 done 256340ms (headers 256340ms)
- trace: /api/trips/code/815698 200 done 269417ms (headers 269417ms)
- trace: /api/trips/code/815698/photos 200 done 269732ms (headers 269732ms)
- trace: /api/trips/code/815698 200 done 278754ms (headers 278753ms)
- trace: /api/trips/code/815698/photos 200 done 279214ms (headers 279213ms)
- trace: /api/trips/code/815698 200 done 289110ms (headers 289109ms)
- trace: /api/trips/code/815698/photos 200 done 289494ms (headers 289493ms)
- trace: /api/trips/code/815698 200 done 295205ms (headers 295205ms)
- trace: /api/trips/code/815698/photos 200 done 295968ms (headers 295964ms)
- trace: /api/trips/code/590346 200 done 309976ms (headers 309976ms)
- trace: /api/trips/code/590346/photos 200 done 310352ms (headers 310351ms)
- trace: /api/trips/code/590346 200 done 313479ms (headers 313478ms)
- shots: screens--01-home.jpg, screens--02-plan.jpg, screens--03-my-trips.jpg, screens--04-my-trip-menu.jpg, screens--05-trip-top.jpg, screens--06-trip-draft.jpg, screens--07-trip-day.jpg, screens--08-trip-all-days.jpg, screens--09-trip-ready-open.jpg, screens--10-stop.jpg, screens--11-stop-edit.jpg, screens--12-flight.jpg, screens--13-add-stop.jpg, screens--14-add-stop-by-hand.jpg, screens--15-trip-menu.jpg, screens--16-who-is-in.jpg, screens--17-dates.jpg, screens--18-tzafi.jpg, screens--19-friends.jpg, screens--20-money.jpg, screens--21-money-add.jpg, screens--22-hotels.jpg, screens--23-hotel-form.jpg, screens--24-transport.jpg, screens--25-reminders.jpg, screens--26-reminders-offers.jpg, screens--27-reminders-empty.jpg, screens--28-reminder-form.jpg, screens--29-reminder.jpg, screens--30-checklist.jpg, screens--32-documents.jpg, screens--33-nearby.jpg, screens--34-where-to-fly.jpg, screens--35-guide.jpg, screens--36-someone-elses-trip.jpg

## trip-owner-fresh-photos `/trip/713402`
- trace: /api/trips/code/713402 200 done 962ms (headers 961ms)
- trace: /api/trips/code/713402/photos 200 done 4898ms (headers 4898ms)
- trace: /api/trips/code/713402 200 done 7617ms (headers 7617ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg
