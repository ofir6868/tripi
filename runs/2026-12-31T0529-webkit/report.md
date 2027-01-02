# QA walk · 2026-12-31 04:49 UTC

site https://tripmaker.co.il · engine webkit · owner trip 962257 (deleted after)

## ✗ 2 failed steps
- **chat-open-twice**: chatOpenedTwice: locator.count: Target crashed 
- **map-wide**: mapWide: page.setViewportSize: Target page, context or browser has been closed

**42 different findings** (78 sightings): overlap 16, english 5, mixed-row 1, cut-text 3, too-many-choices 1, empty-fold 4, route-buried 2, under-status-bar 9, below-dock 1

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit

### R7 too-many-choices
- 10 separate things to do in one sheet (11 targets) — trip-owner-transit/other-phone and 1 more scenes

### R15 below-dock
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R12 cut-text
- span.cl-notetext "המסלול כולל את הקולוסיאום, מוזיאוני הוות" — screens/31-checklist
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days

### R4 empty-fold
- only 30% of the first screen has content — lands/map-day and 2 more scenes
- only 25% of the first screen has content — lands/map and 1 more scenes
- only 40% of the first screen has content — web-map/map
- only 15% of the first screen has content — map-odd/empty

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/23-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/26-reminders
- span.day-chip.day-hotel "צ'ק-אין · Hotel Gracery Shinjuku": "צ'ק-אין · Hotel Gracery Shinjuku" — trip-owner-ready/first-screen
- div.nb-name "לינהHotel Gracery Shinjuku": "Hotel Gracery Shinjuku" — trip-owner-ready/first-screen

### R15 under-status-bar
- a.sc-map "מפה" top 20 < 59 — web-trip/scroll02 and 1 more scenes
- button.item-del "✕" top -37 < 59 — web-trip/scroll02 and 1 more scenes
- button.tt-head "לפני הטיול" top 5 < 59 — web-tabs/tab0-1.8s
- button.tt-head "מזג אוויר" top 5 < 59 — web-tabs/tab0-1.8s
- button.active "לפי יום" top 55 < 59 — web-tabs/tab0-1.8s
- button "כל הימים" top 55 < 59 — web-tabs/tab0-1.8s
- button "מפה" top 55 < 59 — web-tabs/tab0-1.8s
- button.dv-copy "להעתיק את הימים כטקסט" top 52 < 59 — web-tabs/all-days-end
- a.sc-map "מפה" top 30 < 59 — ask-flag/bubble and 3 more scenes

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
- trace: /api/trips/code/176622 200 done 11393ms (headers 11392ms)
- trace: /api/trips/code/474703 200 done 11676ms (headers 11675ms)
- trace: /api/trips/code/663813 200 done 11957ms (headers 11957ms)
- trace: /api/trips/code/663813 200 done 32471ms (headers 32470ms)
- trace: /api/trips/code/663813/photos 200 done 33055ms (headers 33055ms)
- trace: /api/trips/code/582027 200 done 42498ms (headers 42498ms)
- trace: /api/trips/code/582027/photos 200 done 42932ms (headers 42928ms)
- trace: /api/trips/code/663813 200 done 51720ms (headers 51720ms)
- trace: /api/trips/code/663813/photos 200 done 52179ms (headers 52177ms)
- trace: /api/trips/code/663813 200 done 57337ms (headers 57336ms)
- trace: /api/trips/code/663813 200 done 61020ms (headers 61020ms)
- trace: /api/trips/code/663813/photos 200 done 61484ms (headers 61484ms)
- trace: /api/trips/code/663813 200 done 70269ms (headers 70269ms)
- trace: /api/trips/code/663813/photos 200 done 70817ms (headers 70471ms)
- trace: /api/trips/code/663813 200 done 79155ms (headers 79155ms)
- trace: /api/trips/code/663813/photos 200 done 80033ms (headers 80010ms)
- trace: /api/trips/code/663813 200 done 91973ms (headers 91973ms)
- trace: /api/trips/code/663813/photos 200 done 92146ms (headers 92146ms)
- trace: /api/trips/code/663813/photos 200 done 108905ms (headers 108905ms)
- trace: /api/trips/code/663813 200 done 109046ms (headers 109045ms)
- trace: /api/trips/code/663813 200 done 120683ms (headers 120683ms)
- trace: /api/trips/code/663813/photos 200 done 120849ms (headers 120849ms)
- trace: /api/trips/code/663813 200 done 132718ms (headers 132718ms)
- trace: /api/trips/code/663813/photos 200 done 132905ms (headers 132904ms)
- trace: /api/trips/code/663813 200 done 147715ms (headers 147715ms)
- trace: /api/trips/code/663813/photos 200 done 147814ms (headers 147814ms)
- trace: /api/trips/code/663813 200 done 156326ms (headers 156325ms)
- trace: /api/trips/code/663813/photos 200 done 156415ms (headers 156413ms)
- trace: /api/trips/code/663813 200 done 169839ms (headers 169835ms)
- trace: /api/trips/code/663813/photos 200 done 170592ms (headers 170590ms)
- trace: /api/trips/code/663813 200 done 181284ms (headers 181284ms)
- trace: /api/trips/code/663813/photos 200 done 181457ms (headers 181457ms)
- trace: /api/trips/code/663813 200 done 190130ms (headers 190129ms)
- trace: /api/trips/code/663813/photos 200 done 190319ms (headers 190319ms)
- trace: /api/trips/code/663813 200 done 196297ms (headers 196296ms)
- trace: /api/trips/code/663813/photos 200 done 196646ms (headers 196646ms)
- trace: /api/trips/code/663813/photos 200 done 202813ms (headers 202813ms)
- trace: /api/trips/code/663813 200 done 203000ms (headers 202999ms)
- trace: /api/trips/code/663813 200 done 208214ms (headers 208214ms)
- trace: /api/trips/code/663813/photos 200 done 208662ms (headers 208662ms)
- trace: /api/trips/code/663813 200 done 219182ms (headers 219182ms)
- trace: /api/trips/code/663813/photos 200 done 219283ms (headers 219283ms)
- trace: /api/trips/code/663813 200 done 228397ms (headers 228397ms)
- trace: /api/trips/code/663813/photos 200 done 228835ms (headers 228835ms)
- trace: /api/trips/code/663813 200 done 238682ms (headers 238682ms)
- trace: /api/trips/code/663813/photos 200 done 239437ms (headers 239437ms)
- trace: /api/trips/code/663813 200 done 245574ms (headers 245574ms)
- trace: /api/trips/code/663813/photos 200 done 246349ms (headers 246348ms)
- trace: /api/trips/code/474703 200 done 252164ms (headers 252161ms)
- trace: /api/trips/code/474703/photos 200 done 252322ms (headers 252322ms)
- trace: /api/trips/code/474703 200 done 259689ms (headers 259689ms)
- trace: /api/trips/code/176622 200 done 260641ms (headers 260640ms)
- trace: /api/trips/code/176622/photos 200 done 261028ms (headers 261028ms)
- trace: /api/trips/code/176622 200 done 266557ms (headers 266555ms)
- trace: /api/trips/code/474703/photos 200 done 269462ms (headers 269462ms)
- trace: /api/trips/code/474703 200 done 269683ms (headers 269682ms)
- trace: /api/trips/code/663813 200 done 279126ms (headers 279126ms)
- trace: /api/trips/code/663813/photos 200 done 279542ms (headers 279541ms)
- trace: /api/trips/code/663813 200 done 290259ms (headers 290259ms)
- trace: /api/trips/code/663813/photos 200 done 290327ms (headers 290325ms)
- trace: /api/trips/code/663813 200 done 299691ms (headers 299690ms)
- trace: /api/trips/code/663813/photos 200 done 299872ms (headers 299872ms)
- trace: /api/trips/code/663813 200 done 311037ms (headers 311035ms)
- trace: /api/trips/code/663813/photos 200 done 311449ms (headers 311448ms)
- trace: /api/trips/code/663813 200 done 317215ms (headers 317214ms)
- trace: /api/trips/code/663813/photos 200 done 317307ms (headers 317307ms)
- trace: /api/trips/code/590346/photos 200 done 333821ms (headers 333821ms)
- trace: /api/trips/code/590346 200 done 334027ms (headers 334019ms)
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
- console: pageerror: /tripmaker.co.il/api/trips/code/551262 due to access control checks.
- console: Failed to load resource: the server responded with a status of 401 (Unauthorized)
- request: 401 /api/auth/back
- trace: /api/trips/code/551262 200 done 9463ms (headers 9463ms)
- trace: /api/trips/code/551262/photos 200 done 9710ms (headers 9710ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## own-link `/`
- trace: /api/trips/code/523321 200 done 5274ms (headers 5267ms)
- trace: /api/trips/code/523321/photos 200 done 6389ms (headers 6389ms)
- trace: /api/trips/code/523321 200 done 11284ms (headers 11282ms)
- trace: /api/trips/code/523321 200 done 42439ms (headers 42439ms)
- trace: /api/trips/code/523321/photos 200 done 42609ms (headers 42609ms)
- shots: own-link--sheet.jpg, own-link--second-phone.jpg, own-link--first-phone.jpg

## real-places `/plan`
- shots: real-places--said.jpg

## chat-open-twice `/`
- trace: /api/trips/code/775130 200 done 10829ms (headers 10829ms)
- trace: /api/trips/code/775130/photos 200 done 11031ms (headers 11031ms)
- trace: shot chat: page.screenshot: Timeout 30000ms exceeded.
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502/photos 200 done 915ms (headers 915ms)
- trace: /api/trips/code/731502 200 done 1318ms (headers 1318ms)
- shots: asks-report--reasons.jpg

## plan `/plan`
- shots: plan--t300ms.jpg, plan--t900ms.jpg, plan--t2000ms.jpg, plan--t4000ms.jpg, plan--t7000ms.jpg, plan--full.jpg

## plan-pressed-twice `/plan`
- trace: /api/trips/code/764446 200 done 14400ms (headers 14400ms)
- trace: /api/trips/code/764446/photos 200 done 14736ms (headers 14736ms)
- trace: /api/trips/code/764446 200 done 20920ms (headers 20920ms)
- shots: plan-pressed-twice--before.jpg, plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-no-ai `/plan`
- trace: /api/trips/code/693297 200 done 32477ms (headers 32477ms)
- trace: /api/trips/code/693297/photos 200 done 32841ms (headers 32841ms)
- shots: plan-no-ai--ask.jpg, plan-no-ai--offer.jpg, plan-no-ai--trip.jpg

## plan-no-ai-empty `/plan`
- trace: /api/trips/code/684336 200 done 33559ms (headers 33559ms)
- trace: /api/trips/code/684336/photos 200 done 33788ms (headers 33787ms)
- shots: plan-no-ai-empty--ask.jpg, plan-no-ai-empty--offer.jpg, plan-no-ai-empty--trip.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/962257`
- trace: /api/trips/code/962257 200 done 752ms (headers 752ms)
- trace: /api/trips/code/962257/photos 200 done 1548ms (headers 1548ms)
- trace: /api/trips/code/962257 200 done 9215ms (headers 9214ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/962257`
- trace: /api/trips/code/962257 200 done 941ms (headers 940ms)
- trace: /api/trips/code/962257/photos 200 done 946ms (headers 946ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/962257`
- trace: /api/trips/code/962257 200 done 1555ms (headers 1554ms)
- trace: /api/trips/code/962257/photos 200 done 2472ms (headers 2471ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/962257`
- trace: /api/trips/code/962257 200 done 748ms (headers 748ms)
- trace: /api/trips/code/962257/photos 200 done 1090ms (headers 1090ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/962257`
- trace: /api/trips/code/962257 200 done 2180ms (headers 2180ms)
- trace: /api/trips/code/962257/photos 200 done 5693ms (headers 5692ms)
- trace: /api/trips/code/962257 200 done 7670ms (headers 7670ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/962257`
- trace: /api/trips/code/962257 200 done 970ms (headers 969ms)
- trace: /api/trips/code/962257/photos 200 done 1245ms (headers 1244ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/962257`
- trace: /api/trips/code/962257/photos 200 done 938ms (headers 938ms)
- trace: /api/trips/code/962257 200 done 1529ms (headers 1528ms)
- trace: /api/trips/code/962257/photos 200 done 16775ms (headers 16774ms)
- trace: /api/trips/code/962257 200 done 17005ms (headers 17004ms)
- trace: files POST 200 {"id":77,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/962257/photos 200 done 20942ms (headers 20941ms)
- trace: /api/trips/code/962257 200 done 22670ms (headers 22665ms)
- trace: /api/trips/code/962257 200 done 28285ms (headers 28281ms)
- trace: /api/trips/code/962257/photos 200 done 28556ms (headers 28556ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/962257`
- trace: /api/trips/code/962257 200 done 792ms (headers 792ms)
- trace: /api/trips/code/962257/photos 200 done 1047ms (headers 1047ms)
- trace: /api/trips/code/962257 200 done 7182ms (headers 7182ms)
- trace: /api/trips/code/962257/photos 200 done 7382ms (headers 7379ms)
- trace: /api/trips/code/962257 200 done 22462ms (headers 22458ms)
- trace: /api/trips/code/962257 200 done 25280ms (headers 25279ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/176622 200 done 2002ms (headers 2002ms)
- trace: /api/trips/code/474703 200 done 2294ms (headers 2293ms)
- trace: /api/trips/code/663813 200 done 2574ms (headers 2574ms)
- trace: /api/trips/code/945866 200 done 4106ms (headers 4106ms)
- trace: /api/trips/code/945866/photos 200 done 4527ms (headers 4527ms)
- trace: /api/trips/code/945866 200 done 10424ms (headers 10423ms)
- trace: /api/trips/code/546294 200 done 26895ms (headers 26894ms)
- trace: /api/trips/code/546294/photos 200 done 27162ms (headers 27161ms)
- trace: /api/trips/code/546294 200 done 33565ms (headers 33564ms)
- shots: weather-towns--one-destination-day2.jpg, weather-towns--one-destination-day4.jpg, weather-towns--one-destination-day6.jpg, weather-towns--three-destinations-day2.jpg, weather-towns--three-destinations-day4.jpg, weather-towns--three-destinations-day6.jpg

## lands `/my`
- console: Failed to load resource: the server responded with a status of 429 (Too Many Requests)
- trace: /api/trips/code/176622 200 done 2528ms (headers 2528ms)
- trace: /api/trips/code/474703 200 done 2906ms (headers 2906ms)
- trace: /api/trips/code/663813 200 done 3262ms (headers 3200ms)
- trace: /api/trips/code/239041 200 done 4828ms (headers 4826ms)
- trace: /api/trips/code/239041/photos 200 done 4889ms (headers 4889ms)
- trace: /api/trips/code/239041 200 done 11746ms (headers 11746ms)
- trace: /api/trips/code/239041 200 done 37456ms (headers 37456ms)
- trace: /api/trips/code/239041 200 done 42603ms (headers 42603ms)
- trace: /api/trips/code/239041 200 done 48189ms (headers 48188ms)
- trace: /api/trips/code/239041 200 done 52958ms (headers 52958ms)
- trace: /api/trips/code/239041 200 done 62822ms (headers 62821ms)
- trace: /api/trips/code/967871 200 done 107572ms (headers 107572ms)
- trace: /api/trips/code/967871/photos 200 done 108337ms (headers 108336ms)
- trace: /api/trips/code/967871 200 done 114900ms (headers 114899ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/962257`
- trace: /api/trips/code/962257 200 done 770ms (headers 769ms)
- trace: /api/trips/code/962257/photos 200 done 1549ms (headers 1548ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/962257`
- trace: /api/trips/code/962257 200 done 1470ms (headers 1469ms)
- trace: /api/trips/code/962257/photos 200 done 2258ms (headers 2257ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/962257`
- trace: /api/trips/code/962257 200 done 758ms (headers 758ms)
- trace: /api/trips/code/962257/photos 200 done 1044ms (headers 1044ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/962257`
- trace: /api/trips/code/962257 200 done 867ms (headers 860ms)
- trace: /api/trips/code/962257/photos 200 done 2038ms (headers 2035ms)
- trace: /api/trips/code/962257 200 done 21900ms (headers 21899ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/176622 200 done 2130ms (headers 2130ms)
- trace: /api/trips/code/474703 200 done 2509ms (headers 2508ms)
- trace: /api/trips/code/663813 200 done 2804ms (headers 2804ms)
- trace: /api/trips/code/988073 200 done 5391ms (headers 5390ms)
- trace: /api/trips/code/988073/photos 200 done 5412ms (headers 5412ms)
- trace: /api/trips/code/988073 200 done 11724ms (headers 11724ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/962257`
- trace: /api/trips/code/962257 200 done 874ms (headers 874ms)
- trace: /api/trips/code/962257/photos 200 done 1701ms (headers 1701ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/962257`
- trace: /api/trips/code/962257 200 done 1519ms (headers 1519ms)
- trace: /api/trips/code/962257/photos 200 done 2387ms (headers 2383ms)
- shots: trip-owner-toggle--toggle-tap-max-8ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/962257`
- trace: /api/trips/code/962257 200 done 1551ms (headers 1551ms)
- trace: /api/trips/code/962257/photos 200 done 2295ms (headers 2295ms)
- trace: /api/trips/code/962257 200 done 59870ms (headers 59868ms)
- trace: /api/trips/code/962257/photos 200 done 60537ms (headers 60537ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/962257`
- trace: /api/trips/code/962257 200 done 942ms (headers 940ms)
- trace: /api/trips/code/962257/photos 200 done 1199ms (headers 1198ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 990ms (headers 990ms)
- trace: /api/trips/code/590346/photos 200 done 1107ms (headers 1107ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/962257`
- trace: /api/trips/code/962257/photos 200 done 1637ms (headers 1636ms)
- trace: /api/trips/code/962257 200 done 2041ms (headers 2041ms)
- shots: 

## map-odd `/my`
- trace: /api/trips/code/176622 200 done 2482ms (headers 2481ms)
- trace: /api/trips/code/474703 200 done 2759ms (headers 2759ms)
- trace: /api/trips/code/663813 200 done 3051ms (headers 3051ms)
- trace: /api/trips/code/315076 200 done 7187ms (headers 7186ms)
- trace: /api/trips/code/315076/photos 200 done 7779ms (headers 7779ms)
- trace: /api/trips/code/801312 200 done 19834ms (headers 19833ms)
- trace: /api/trips/code/801312/photos 200 done 19900ms (headers 19899ms)
- trace: /api/trips/code/413132/photos 200 done 32010ms (headers 32008ms)
- trace: /api/trips/code/413132 200 done 32394ms (headers 32393ms)
- trace: /api/trips/code/413132 200 done 37916ms (headers 37915ms)
- trace: /api/trips/code/908358/photos 200 done 44385ms (headers 44385ms)
- trace: /api/trips/code/908358 200 done 44739ms (headers 44739ms)
- trace: /api/trips/code/908358 200 done 51748ms (headers 51748ms)
- trace: /api/trips/code/852253 200 done 58006ms (headers 58005ms)
- trace: /api/trips/code/852253/photos 200 done 59331ms (headers 59331ms)
- trace: /api/trips/code/852253 200 done 65395ms (headers 65395ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/962257`
- trace: /api/trips/code/962257/photos 200 done 1649ms (headers 1649ms)
- trace: /api/trips/code/962257 200 done 2216ms (headers 2213ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/962257`
- trace: /api/trips/code/962257 200 done 735ms (headers 734ms)
- trace: /api/trips/code/962257/photos 200 done 981ms (headers 979ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/962257`
- trace: /api/trips/code/962257 200 done 972ms (headers 972ms)
- trace: /api/trips/code/962257/photos 200 done 1068ms (headers 1068ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/962257#recs`
- trace: /api/trips/code/962257 200 done 810ms (headers 807ms)
- trace: /api/trips/code/962257/photos 200 done 1095ms (headers 1095ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 789ms (headers 789ms)
- trace: /api/trips/code/590346/photos 200 done 1017ms (headers 1017ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 1516ms (headers 1516ms)
- trace: /api/trips/code/590346/photos 200 done 1517ms (headers 1517ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 884ms (headers 884ms)
- trace: /api/trips/code/590346/photos 200 done 1219ms (headers 1219ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/176622 200 done 2198ms (headers 2195ms)
- trace: /api/trips/code/474703 200 done 2500ms (headers 2500ms)
- trace: /api/trips/code/663813 200 done 2783ms (headers 2783ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/176622 200 done 3001ms (headers 3001ms)
- trace: /api/trips/code/474703 200 done 3305ms (headers 3304ms)
- trace: /api/trips/code/663813 200 done 3583ms (headers 3583ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/962257`
- trace: /api/trips/code/962257 200 done 800ms (headers 798ms)
- trace: /api/trips/code/962257/photos 200 done 1043ms (headers 1042ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/176622 200 done 2192ms (headers 2191ms)
- trace: /api/trips/code/474703 200 done 2465ms (headers 2465ms)
- trace: /api/trips/code/663813 200 done 2740ms (headers 2739ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/176622 200 done 2188ms (headers 2188ms)
- trace: /api/trips/code/474703 200 done 2465ms (headers 2465ms)
- trace: /api/trips/code/663813 200 done 2766ms (headers 2763ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/962257`
- trace: /api/trips/code/962257 200 done 842ms (headers 841ms)
- trace: /api/trips/code/962257/photos 200 done 1078ms (headers 1078ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/176622 200 done 2216ms (headers 2216ms)
- trace: /api/trips/code/474703 200 done 2503ms (headers 2503ms)
- trace: /api/trips/code/663813 200 done 2790ms (headers 2790ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/962257`
- trace: /api/trips/code/962257 200 done 748ms (headers 748ms)
- trace: /api/trips/code/962257/photos 200 done 1655ms (headers 1655ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg

## web-glow `/trip/962257`
- trace: /api/trips/code/962257/photos 200 done 1685ms (headers 1685ms)
- trace: /api/trips/code/962257 200 done 2194ms (headers 2194ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/962257?ask=flag`
- trace: /api/trips/code/962257/photos 200 done 1652ms (headers 1651ms)
- trace: /api/trips/code/962257 200 done 2138ms (headers 2138ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/962257?ask=ear`
- trace: /api/trips/code/962257/photos 200 done 1025ms (headers 1025ms)
- trace: /api/trips/code/962257 200 done 1504ms (headers 1504ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/962257?ask=tail`
- trace: /api/trips/code/962257 200 done 1685ms (headers 1685ms)
- trace: /api/trips/code/962257/photos 200 done 1929ms (headers 1928ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/962257?ask=old`
- trace: /api/trips/code/962257/photos 200 done 1045ms (headers 1044ms)
- trace: /api/trips/code/962257 200 done 1572ms (headers 1563ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/962257`
- trace: /api/trips/code/962257/photos 200 done 1524ms (headers 1524ms)
- trace: /api/trips/code/962257 200 done 2034ms (headers 2033ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/962257`
- trace: /api/trips/code/962257 200 done 1393ms (headers 1391ms)
- trace: /api/trips/code/962257/photos 200 done 2413ms (headers 2413ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/962257`
- trace: /api/trips/code/962257 200 done 2280ms (headers 2280ms)
- trace: /api/trips/code/962257/photos 200 done 2357ms (headers 2357ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
