# QA walk · 2026-12-25 05:29 UTC

site https://tripmaker.co.il · engine webkit · owner trip 881006 (deleted after)

## ✓ every step was done

**12 different findings** (13 sightings): overlap 6, english 4, mixed-row 1, cut-text 1

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit

### R12 cut-text
- span.cl-notetext "הקולוסיאום, מוזיאוני הוותיקן וגלריה בורג" — screens/31-checklist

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
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/173460 200 done 13311ms (headers 13308ms)
- trace: /api/trips/code/994838 200 done 13603ms (headers 13603ms)
- trace: /api/trips/code/590920 200 done 13907ms (headers 13907ms)
- trace: /api/trips/code/590920 200 done 34166ms (headers 34165ms)
- trace: /api/trips/code/590920/photos 200 done 34673ms (headers 34673ms)
- trace: /api/trips/code/765223 200 done 45044ms (headers 45043ms)
- trace: /api/trips/code/765223/photos 200 done 45242ms (headers 45241ms)
- trace: /api/trips/code/590920 200 done 53914ms (headers 53913ms)
- trace: /api/trips/code/590920/photos 200 done 54260ms (headers 54260ms)
- trace: /api/trips/code/590920 200 done 58825ms (headers 58825ms)
- trace: /api/trips/code/590920 200 done 63919ms (headers 63914ms)
- trace: /api/trips/code/590920/photos 200 done 64099ms (headers 64098ms)
- trace: /api/trips/code/590920 200 done 73096ms (headers 73095ms)
- trace: /api/trips/code/590920/photos 200 done 73627ms (headers 73627ms)
- trace: /api/trips/code/590920 200 done 81923ms (headers 81922ms)
- trace: /api/trips/code/590920/photos 200 done 82888ms (headers 82882ms)
- trace: /api/trips/code/590920 200 done 94791ms (headers 94790ms)
- trace: /api/trips/code/590920/photos 200 done 95091ms (headers 95091ms)
- trace: /api/trips/code/590920 200 done 111851ms (headers 111851ms)
- trace: /api/trips/code/590920/photos 200 done 112166ms (headers 112166ms)
- trace: /api/trips/code/590920 200 done 123911ms (headers 123910ms)
- trace: /api/trips/code/590920/photos 200 done 124002ms (headers 124002ms)
- trace: /api/trips/code/590920 200 done 135670ms (headers 135670ms)
- trace: /api/trips/code/590920/photos 200 done 135845ms (headers 135844ms)
- trace: /api/trips/code/590920 200 done 150498ms (headers 150497ms)
- trace: /api/trips/code/590920/photos 200 done 150676ms (headers 150675ms)
- trace: /api/trips/code/590920/photos 200 done 159632ms (headers 159632ms)
- trace: /api/trips/code/590920 200 done 159849ms (headers 159849ms)
- trace: /api/trips/code/590920 200 done 173243ms (headers 173243ms)
- trace: /api/trips/code/590920/photos 200 done 173452ms (headers 173450ms)
- trace: /api/trips/code/590920 200 done 184131ms (headers 184130ms)
- trace: /api/trips/code/590920/photos 200 done 184410ms (headers 184410ms)
- trace: /api/trips/code/590920 200 done 192883ms (headers 192882ms)
- trace: /api/trips/code/590920/photos 200 done 193052ms (headers 193051ms)
- trace: /api/trips/code/590920 200 done 198955ms (headers 198955ms)
- trace: /api/trips/code/590920/photos 200 done 199452ms (headers 199452ms)
- trace: /api/trips/code/590920 200 done 205102ms (headers 205102ms)
- trace: /api/trips/code/590920/photos 200 done 205550ms (headers 205550ms)
- trace: /api/trips/code/590920 200 done 211379ms (headers 211379ms)
- trace: /api/trips/code/590920/photos 200 done 211564ms (headers 211564ms)
- trace: /api/trips/code/590920 200 done 221241ms (headers 221238ms)
- trace: /api/trips/code/590920/photos 200 done 221683ms (headers 221683ms)
- trace: /api/trips/code/590920 200 done 227440ms (headers 227439ms)
- trace: /api/trips/code/590920/photos 200 done 227628ms (headers 227628ms)
- trace: /api/trips/code/590920 200 done 239541ms (headers 239540ms)
- trace: /api/trips/code/590920/photos 200 done 240310ms (headers 240309ms)
- trace: /api/trips/code/590920 200 done 245985ms (headers 245984ms)
- trace: /api/trips/code/590920/photos 200 done 246423ms (headers 246423ms)
- trace: /api/trips/code/994838/photos 200 done 252628ms (headers 252628ms)
- trace: /api/trips/code/994838 200 done 252846ms (headers 252843ms)
- trace: /api/trips/code/994838 200 done 260307ms (headers 260307ms)
- trace: /api/trips/code/173460 200 done 261357ms (headers 261356ms)
- trace: /api/trips/code/173460/photos 200 done 261622ms (headers 261622ms)
- trace: /api/trips/code/994838 200 done 270221ms (headers 270218ms)
- trace: /api/trips/code/994838/photos 200 done 270419ms (headers 270419ms)
- trace: /api/trips/code/590920 200 done 280849ms (headers 280844ms)
- trace: /api/trips/code/590920/photos 200 done 281598ms (headers 281593ms)
- trace: /api/trips/code/590920 200 done 291229ms (headers 291229ms)
- trace: /api/trips/code/590920/photos 200 done 291614ms (headers 291411ms)
- trace: /api/trips/code/590920 200 done 301771ms (headers 301770ms)
- trace: /api/trips/code/590920/photos 200 done 302527ms (headers 302527ms)
- trace: /api/trips/code/590920 200 done 313125ms (headers 313123ms)
- trace: /api/trips/code/590920/photos 200 done 313876ms (headers 313875ms)
- trace: /api/trips/code/590920 200 done 319558ms (headers 319554ms)
- trace: /api/trips/code/590920/photos 200 done 319923ms (headers 319923ms)
- trace: /api/trips/code/590346/photos 200 done 336439ms (headers 336439ms)
- trace: /api/trips/code/590346 200 done 336643ms (headers 336643ms)
- trace: /api/trips/code/590346 200 done 339938ms (headers 339938ms)
- shots: screens--01-home.jpg, screens--02-plan.jpg, screens--03-my-trips.jpg, screens--04-my-trip-menu.jpg, screens--05-trip-top.jpg, screens--06-trip-draft.jpg, screens--07-trip-day.jpg, screens--08-trip-all-days.jpg, screens--09-trip-ready-open.jpg, screens--10-stop.jpg, screens--11-stop-edit.jpg, screens--12-flight.jpg, screens--13-add-stop.jpg, screens--14-add-stop-by-hand.jpg, screens--15-trip-menu.jpg, screens--16-trip-menu-export.jpg, screens--17-who-is-in.jpg, screens--18-dates.jpg, screens--19-tzafi.jpg, screens--20-friends.jpg, screens--21-money.jpg, screens--22-money-add.jpg, screens--23-hotels.jpg, screens--24-hotel-form.jpg, screens--25-transport.jpg, screens--26-reminders.jpg, screens--27-reminders-offers.jpg, screens--28-reminders-empty.jpg, screens--29-reminder-form.jpg, screens--30-reminder.jpg, screens--31-checklist.jpg, screens--32-checklist-edit.jpg, screens--33-documents.jpg, screens--34-nearby.jpg, screens--35-where-to-fly.jpg, screens--36-guide.jpg, screens--37-someone-elses-trip.jpg
