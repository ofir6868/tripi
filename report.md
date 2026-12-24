# QA walk · 2026-12-24 12:50 UTC

site https://tripmaker.co.il · engine webkit · owner trip 110280 (deleted after)

## ✓ every step was done

**12 different findings** (13 sightings): overlap 6, english 4, mixed-row 1, cut-text 1

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit

### R12 cut-text
- span.cl-notetext "בקולוסיאום, במוזיאוני הוותיקן ובגלריה בו" — screens/31-checklist

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/23-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/26-reminders
- span.nb-sum "Sculpture by Gian Lorenzo Bernini": "Sculpture by Gian Lorenzo Bernini" — screens/34-nearby

### R2 overlap
- a.my-next "30 ימים ליציאה הטיול הבא · בתכנון רומא ב" ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים" — screens
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/34-nearby
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/34-nearby
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/34-nearby
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/34-nearby
- button#recs-btn.action-btn.tab-btn "המלצות" ⟷ button.nb-main "2 מרחצאות דיוקלטיאנוס 2.8K קוראים בחודש·" — screens/34-nearby

## screens `/my`
- console: Failed to load resource: the server responded with a status of 404 (Not Found)
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 404 /cdn-cgi/rum?
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/924444 200 done 11364ms (headers 11339ms)
- trace: /api/trips/code/395628 200 done 11670ms (headers 11670ms)
- trace: /api/trips/code/716750 200 done 11960ms (headers 11960ms)
- trace: /api/trips/code/924444 200 done 23549ms (headers 23549ms)
- trace: /api/trips/code/395628 200 done 23846ms (headers 23845ms)
- trace: /api/trips/code/716750 200 done 24139ms (headers 24138ms)
- trace: /api/trips/code/924444 200 done 30086ms (headers 30085ms)
- trace: /api/trips/code/395628 200 done 30420ms (headers 30416ms)
- trace: /api/trips/code/716750 200 done 30720ms (headers 30720ms)
- trace: /api/trips/code/716750/photos 200 done 34593ms (headers 34592ms)
- trace: /api/trips/code/716750 200 done 35027ms (headers 35026ms)
- trace: /api/trips/code/418593 200 done 43906ms (headers 43905ms)
- trace: /api/trips/code/418593/photos 200 done 44239ms (headers 44237ms)
- trace: /api/trips/code/716750 200 done 52825ms (headers 52825ms)
- trace: /api/trips/code/716750/photos 200 done 53265ms (headers 53265ms)
- trace: /api/trips/code/716750 200 done 62437ms (headers 62437ms)
- trace: /api/trips/code/716750/photos 200 done 63590ms (headers 63590ms)
- trace: /api/trips/code/716750 200 done 71538ms (headers 71538ms)
- trace: /api/trips/code/716750/photos 200 done 71964ms (headers 71964ms)
- trace: /api/trips/code/716750 200 done 79496ms (headers 79495ms)
- trace: /api/trips/code/716750/photos 200 done 79672ms (headers 79672ms)
- trace: /api/trips/code/716750 200 done 92322ms (headers 92322ms)
- trace: /api/trips/code/716750/photos 200 done 92986ms (headers 92986ms)
- trace: /api/trips/code/716750 200 done 110340ms (headers 110340ms)
- trace: /api/trips/code/716750/photos 200 done 110517ms (headers 110516ms)
- trace: /api/trips/code/716750 200 done 123108ms (headers 123107ms)
- trace: /api/trips/code/716750/photos 200 done 123286ms (headers 123286ms)
- trace: /api/trips/code/716750 200 done 134575ms (headers 134574ms)
- trace: /api/trips/code/716750/photos 200 done 134882ms (headers 134882ms)
- trace: /api/trips/code/716750 200 done 150300ms (headers 150299ms)
- trace: /api/trips/code/716750/photos 200 done 150478ms (headers 150478ms)
- trace: /api/trips/code/716750 200 done 158885ms (headers 158885ms)
- trace: /api/trips/code/716750/photos 200 done 159065ms (headers 159065ms)
- trace: /api/trips/code/716750/photos 200 done 173608ms (headers 173608ms)
- trace: /api/trips/code/716750 200 done 173637ms (headers 173637ms)
- trace: /api/trips/code/716750 200 done 185091ms (headers 185088ms)
- trace: /api/trips/code/716750/photos 200 done 185353ms (headers 185326ms)
- trace: /api/trips/code/716750 200 done 194977ms (headers 194977ms)
- trace: /api/trips/code/716750/photos 200 done 195147ms (headers 195147ms)
- trace: /api/trips/code/716750 200 done 201483ms (headers 201482ms)
- trace: /api/trips/code/716750/photos 200 done 201670ms (headers 201670ms)
- trace: /api/trips/code/716750/photos 200 done 207013ms (headers 207013ms)
- trace: /api/trips/code/716750 200 done 207524ms (headers 207524ms)
- trace: /api/trips/code/716750 200 done 213881ms (headers 213881ms)
- trace: /api/trips/code/716750/photos 200 done 214066ms (headers 214065ms)
- trace: /api/trips/code/716750 200 done 224058ms (headers 224057ms)
- trace: /api/trips/code/716750/photos 200 done 224158ms (headers 224158ms)
- trace: /api/trips/code/716750 200 done 229567ms (headers 229566ms)
- trace: /api/trips/code/716750/photos 200 done 230331ms (headers 230331ms)
- trace: /api/trips/code/716750/photos 200 done 241857ms (headers 241856ms)
- trace: /api/trips/code/716750 200 done 242258ms (headers 242258ms)
- trace: /api/trips/code/716750 200 done 247819ms (headers 247819ms)
- trace: /api/trips/code/716750/photos 200 done 248072ms (headers 248071ms)
- trace: /api/trips/code/395628 200 done 254236ms (headers 254235ms)
- trace: /api/trips/code/395628/photos 200 done 254425ms (headers 254424ms)
- trace: /api/trips/code/395628 200 done 262181ms (headers 262181ms)
- trace: /api/trips/code/924444 200 done 263299ms (headers 263299ms)
- trace: /api/trips/code/924444/photos 200 done 263425ms (headers 263423ms)
- trace: /api/trips/code/924444 200 done 269499ms (headers 269499ms)
- trace: /api/trips/code/395628 200 done 272437ms (headers 272437ms)
- trace: /api/trips/code/395628/photos 200 done 272633ms (headers 272632ms)
- trace: /api/trips/code/716750 200 done 282579ms (headers 282578ms)
- trace: /api/trips/code/716750/photos 200 done 283359ms (headers 283358ms)
- trace: /api/trips/code/716750 200 done 292294ms (headers 292293ms)
- trace: /api/trips/code/716750/photos 200 done 292447ms (headers 292447ms)
- trace: /api/trips/code/716750 200 done 302407ms (headers 302406ms)
- trace: /api/trips/code/716750/photos 200 done 302618ms (headers 302618ms)
- trace: /api/trips/code/716750 200 done 313916ms (headers 313916ms)
- trace: /api/trips/code/716750/photos 200 done 314744ms (headers 314743ms)
- trace: /api/trips/code/716750 200 done 320205ms (headers 320205ms)
- trace: /api/trips/code/716750/photos 200 done 320356ms (headers 320356ms)
- trace: /api/trips/code/590346 200 done 336543ms (headers 336542ms)
- trace: /api/trips/code/590346/photos 200 done 336930ms (headers 336930ms)
- trace: /api/trips/code/590346 200 done 340536ms (headers 340536ms)
- shots: screens--01-home.jpg, screens--02-plan.jpg, screens--03-my-trips.jpg, screens--04-my-trip-menu.jpg, screens--05-trip-top.jpg, screens--06-trip-draft.jpg, screens--07-trip-day.jpg, screens--08-trip-all-days.jpg, screens--09-trip-ready-open.jpg, screens--10-stop.jpg, screens--11-stop-edit.jpg, screens--12-flight.jpg, screens--13-add-stop.jpg, screens--14-add-stop-by-hand.jpg, screens--15-trip-menu.jpg, screens--16-trip-menu-export.jpg, screens--17-who-is-in.jpg, screens--18-dates.jpg, screens--19-tzafi.jpg, screens--20-friends.jpg, screens--21-money.jpg, screens--22-money-add.jpg, screens--23-hotels.jpg, screens--24-hotel-form.jpg, screens--25-transport.jpg, screens--26-reminders.jpg, screens--27-reminders-offers.jpg, screens--28-reminders-empty.jpg, screens--29-reminder-form.jpg, screens--30-reminder.jpg, screens--31-checklist.jpg, screens--32-checklist-edit.jpg, screens--33-documents.jpg, screens--34-nearby.jpg, screens--35-where-to-fly.jpg, screens--36-guide.jpg, screens--37-someone-elses-trip.jpg
