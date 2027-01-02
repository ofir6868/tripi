# QA walk · 2027-01-01 07:23 UTC

site https://tripmaker.co.il · engine webkit · owner trip 922732 (deleted after)

## ✗ 3 failed steps
- **chat-open-twice**: chatOpenedTwice: locator.count: Target crashed 
- **weather-towns**: weatherTowns: open-meteo 429
- **map-wide**: mapWide: page.setViewportSize: Target page, context or browser has been closed

**43 different findings** (79 sightings): overlap 15, english 5, mixed-row 1, cut-text 3, empty-fold 5, too-many-choices 2, route-buried 2, under-status-bar 9, below-dock 1

### R2 mixed-row
- button.btn.btn-amber "שמירה" | button.btn.btn-ghost "ביטול" | button.sm-del "מחיקת התחנה" — heights 44/44/40, radius 999px vs 50%, boxed — screens/11-stop-edit

### R15 below-dock
- 10px of page below the dock, the floor covers 0px of 44 — swipe-drag-textbefore

### R7 too-many-choices
- 10 separate things to do in one sheet (10 targets) — trip-owner-transit/other-phone
- 10 separate things to do in one sheet (11 targets) — trip-owner-motion/leg

### R4 route-buried
- the first stop starts 1.1 screens down — trip-owner-ready/parts-open
- the first stop starts 1.0 screens down — swipe-drag-textbefore

### R12 cut-text
- span.cl-notetext "המסלול כולל אתרים עם כניסה בתאריך ובשעה " — screens/31-checklist
- span.ms-title "מוזיאוני הותיקן והקפלה הסיסטינית ← בזילי" — trip-owner-map/all-days
- span.ms-title "טיסה מתל אביב לרומא ← ערב בטרסטוורה" — trip-owner-map/all-days

### R8 english
- span.day-chip.day-hotel "צ'ק-אין · Hotel Artemide": "צ'ק-אין · Hotel Artemide" — screens/05-trip-top
- h3 "Hotel Artemide": "Hotel Artemide" — screens/23-hotels
- b "צ׳ק-אין · Hotel Artemide": "צ׳ק-אין · Hotel Artemide" — screens/26-reminders
- span.day-chip.day-hotel "צ'ק-אין · Hotel Gracery Shinjuku": "צ'ק-אין · Hotel Gracery Shinjuku" — trip-owner-ready/first-screen
- div.nb-name "לינהHotel Gracery Shinjuku": "Hotel Gracery Shinjuku" — trip-owner-ready/first-screen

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
- a.sc-map "מפה" top 30 < 59 — ask-flag/bubble and 3 more scenes

### R2 overlap
- a.my-next "30 ימים ליציאה הטיול הבא · בתכנון רומא ב" ⟷ button.mt-more.mn-more "פעולות לרומא בארבעה ימים" — screens and 6 more scenes
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ button.nb-main "2 פורום רומאנום ★ 4.8 (149K)·מוזיאון·520" — screens/34-nearby
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ button.nb-main "2 פורום רומאנום ★ 4.8 (149K)·מוזיאון·520" — screens/34-nearby
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ button.nb-main "2 פורום רומאנום ★ 4.8 (149K)·מוזיאון·520" — screens/34-nearby
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.nb-main "2 פורום רומאנום ★ 4.8 (149K)·מוזיאון·520" — screens/34-nearby
- button#recs-btn.action-btn.tab-btn "המלצות" ⟷ button.nb-main "2 פורום רומאנום ★ 4.8 (149K)·מוזיאון·520" — screens/34-nearby
- a.my-next "🧭 120 ימים ליציאה הטיול הבא · בתכנון טי" ⟷ button.mt-more.mn-more "פעולות לטיול שחיכה" — long-away/my
- button#itinerary-btn.action-btn.tab-btn "מסלול" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-friends-btn.action-btn.tab-btn "חברים" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#hotels-btn.action-btn.secondary "מלונות" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#tt-transport-btn.action-btn.tab-btn "תחבורה" ⟷ button.dv-stay-btn "יום אחד פחות בוייטנאם" — lands/scrolled-day4
- button#recs-btn.action-btn.tab-btn "תכנון" ⟷ h3.dv-land-head "🇻🇳 וייטנאם 4 ימים" — lands/scrolled-day4
- button#recs-btn.action-btn.tab-btn "תכנון" ⟷ button.dv-stay-btn "יום אחד יותר בוייטנאם" — lands/scrolled-day4
- button.map-btn.map-back "חזרה למסלול" ⟷ button.map-day.no-pins "יום 5 א׳" — lands/map-day

## screens `/my`
- console: Failed to load resource: the server responded with a status of 403 (Forbidden)
- request: 403 /api/trips/code/590346/checklist
- trace: /api/trips/code/704564 200 done 10471ms (headers 10469ms)
- trace: /api/trips/code/260910 200 done 10728ms (headers 10726ms)
- trace: /api/trips/code/540742 200 done 10974ms (headers 10968ms)
- trace: /api/trips/code/540742/photos 200 done 31328ms (headers 31327ms)
- trace: /api/trips/code/540742 200 done 31354ms (headers 31354ms)
- trace: /api/trips/code/902410 200 done 41292ms (headers 41292ms)
- trace: /api/trips/code/902410/photos 200 done 42637ms (headers 42637ms)
- trace: /api/trips/code/902410 200 done 49383ms (headers 49383ms)
- trace: /api/trips/code/540742 200 done 50088ms (headers 50088ms)
- trace: /api/trips/code/540742/photos 200 done 50283ms (headers 50282ms)
- trace: /api/trips/code/540742 200 done 55326ms (headers 55325ms)
- trace: /api/trips/code/540742 200 done 59387ms (headers 59387ms)
- trace: /api/trips/code/540742/photos 200 done 60283ms (headers 60283ms)
- trace: /api/trips/code/540742 200 done 68321ms (headers 68320ms)
- trace: /api/trips/code/540742/photos 200 done 69180ms (headers 69179ms)
- trace: /api/trips/code/540742 200 done 76922ms (headers 76921ms)
- trace: /api/trips/code/540742/photos 200 done 77474ms (headers 77474ms)
- trace: /api/trips/code/540742 200 done 89564ms (headers 89564ms)
- trace: /api/trips/code/540742/photos 200 done 89687ms (headers 89686ms)
- trace: /api/trips/code/540742 200 done 105853ms (headers 105853ms)
- trace: /api/trips/code/540742/photos 200 done 106041ms (headers 106040ms)
- trace: /api/trips/code/540742 200 done 117384ms (headers 117383ms)
- trace: /api/trips/code/540742/photos 200 done 117560ms (headers 117556ms)
- trace: /api/trips/code/540742 200 done 128938ms (headers 128937ms)
- trace: /api/trips/code/540742/photos 200 done 129690ms (headers 129689ms)
- trace: /api/trips/code/540742 200 done 143996ms (headers 143996ms)
- trace: /api/trips/code/540742/photos 200 done 144142ms (headers 144142ms)
- trace: /api/trips/code/540742 200 done 152731ms (headers 152726ms)
- trace: /api/trips/code/540742/photos 200 done 152812ms (headers 152812ms)
- trace: /api/trips/code/540742/photos 200 done 166323ms (headers 166319ms)
- trace: /api/trips/code/540742 200 done 166805ms (headers 166805ms)
- trace: /api/trips/code/540742/photos 200 done 176988ms (headers 176988ms)
- trace: /api/trips/code/540742 200 done 178042ms (headers 178042ms)
- trace: /api/trips/code/540742 200 done 186264ms (headers 186263ms)
- trace: /api/trips/code/540742/photos 200 done 186353ms (headers 186352ms)
- trace: /api/trips/code/540742 200 done 192618ms (headers 192617ms)
- trace: /api/trips/code/540742/photos 200 done 192818ms (headers 192817ms)
- trace: /api/trips/code/540742 200 done 199069ms (headers 199069ms)
- trace: /api/trips/code/540742/photos 200 done 199270ms (headers 199270ms)
- trace: /api/trips/code/540742 200 done 205120ms (headers 205119ms)
- trace: /api/trips/code/540742/photos 200 done 205312ms (headers 205311ms)
- trace: /api/trips/code/540742 200 done 215226ms (headers 215226ms)
- trace: /api/trips/code/540742/photos 200 done 215980ms (headers 215978ms)
- trace: /api/trips/code/540742 200 done 224390ms (headers 224390ms)
- trace: /api/trips/code/540742/photos 200 done 224866ms (headers 224863ms)
- trace: /api/trips/code/540742 200 done 234669ms (headers 234667ms)
- trace: /api/trips/code/540742/photos 200 done 235431ms (headers 235431ms)
- trace: /api/trips/code/540742 200 done 241167ms (headers 241166ms)
- trace: /api/trips/code/540742/photos 200 done 241346ms (headers 241340ms)
- trace: /api/trips/code/260910 200 done 247416ms (headers 247416ms)
- trace: /api/trips/code/260910/photos 200 done 247607ms (headers 247607ms)
- trace: /api/trips/code/704564 200 done 255709ms (headers 255709ms)
- trace: /api/trips/code/704564/photos 200 done 255916ms (headers 255915ms)
- trace: /api/trips/code/704564 200 done 261494ms (headers 261494ms)
- trace: /api/trips/code/704564 200 done 264655ms (headers 264654ms)
- trace: /api/trips/code/260910 200 done 265425ms (headers 265425ms)
- trace: /api/trips/code/260910/photos 200 done 265614ms (headers 265613ms)
- trace: /api/trips/code/540742/photos 200 done 276458ms (headers 276457ms)
- trace: /api/trips/code/540742 200 done 276838ms (headers 276837ms)
- trace: /api/trips/code/540742 200 done 286568ms (headers 286566ms)
- trace: /api/trips/code/540742/photos 200 done 286664ms (headers 286661ms)
- trace: /api/trips/code/540742 200 done 296704ms (headers 296704ms)
- trace: /api/trips/code/540742/photos 200 done 297473ms (headers 297473ms)
- trace: /api/trips/code/540742 200 done 309856ms (headers 309856ms)
- trace: /api/trips/code/540742/photos 200 done 310014ms (headers 310014ms)
- trace: /api/trips/code/540742 200 done 315502ms (headers 315501ms)
- trace: /api/trips/code/540742/photos 200 done 315686ms (headers 315685ms)
- trace: /api/trips/code/590346 200 done 330786ms (headers 330786ms)
- trace: /api/trips/code/590346/photos 200 done 331741ms (headers 331739ms)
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
- console: pageerror: /tripmaker.co.il/api/trips/code/959675 due to access control checks.
- console: Failed to load resource: the server responded with a status of 401 (Unauthorized)
- request: 401 /api/auth/back
- trace: /api/trips/code/959675/photos 200 done 10542ms (headers 10542ms)
- trace: /api/trips/code/959675 200 done 11041ms (headers 11041ms)
- shots: long-away--first-moment.jpg, long-away--my.jpg, long-away--trip.jpg, long-away--home.jpg

## own-link `/`
- trace: /api/trips/code/917741/photos 200 done 5175ms (headers 5174ms)
- trace: /api/trips/code/917741 200 done 5650ms (headers 5641ms)
- trace: /api/trips/code/917741 200 done 11698ms (headers 11698ms)
- trace: /api/trips/code/917741 200 done 43679ms (headers 43679ms)
- trace: /api/trips/code/917741/photos 200 done 44352ms (headers 44350ms)
- shots: own-link--sheet.jpg, own-link--second-phone.jpg, own-link--first-phone.jpg

## real-places `/plan`
- shots: real-places--said.jpg

## chat-open-twice `/`
- trace: /api/trips/code/150818 200 done 10682ms (headers 10682ms)
- trace: /api/trips/code/150818/photos 200 done 10867ms (headers 10866ms)
- trace: shot chat: page.screenshot: Target crashed 
- shots: chat-open-twice--chat.jpg

## asks-report `/trip/731502`
- trace: /api/trips/code/731502/photos 200 done 774ms (headers 774ms)
- trace: /api/trips/code/731502 200 done 1180ms (headers 1180ms)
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
- trace: /api/trips/code/919556 200 done 13724ms (headers 13724ms)
- trace: /api/trips/code/919556/photos 200 done 13730ms (headers 13730ms)
- trace: /api/trips/code/919556 200 done 19420ms (headers 19420ms)
- shots: plan-pressed-twice--before.jpg, plan-pressed-twice--pressed.jpg, plan-pressed-twice--building.jpg

## plan-no-ai `/plan`
- trace: /api/trips/code/267870/photos 200 done 33833ms (headers 33833ms)
- trace: /api/trips/code/267870 200 done 34141ms (headers 34141ms)
- shots: plan-no-ai--ask.jpg, plan-no-ai--offer.jpg, plan-no-ai--trip.jpg

## plan-no-ai-empty `/plan`
- trace: /api/trips/code/283976 200 done 33868ms (headers 33867ms)
- trace: /api/trips/code/283976/photos 200 done 33873ms (headers 33872ms)
- shots: plan-no-ai-empty--ask.jpg, plan-no-ai-empty--offer.jpg, plan-no-ai-empty--trip.jpg

## plan-type-dest `/plan`
- shots: plan-type-dest--typed.jpg, plan-type-dest--picked-0-6s.jpg, plan-type-dest--picked-3s.jpg

## trip-owner `/trip/922732`
- trace: /api/trips/code/922732/photos 200 done 1488ms (headers 1488ms)
- trace: /api/trips/code/922732 200 done 1931ms (headers 1926ms)
- trace: /api/trips/code/922732 200 done 8850ms (headers 8850ms)
- shots: trip-owner--t300ms.jpg, trip-owner--t900ms.jpg, trip-owner--t2000ms.jpg, trip-owner--t4000ms.jpg, trip-owner--t7000ms.jpg, trip-owner--full.jpg, trip-owner--scroll00.jpg, trip-owner--scroll01.jpg, trip-owner--scroll02.jpg, trip-owner--scroll03.jpg

## trip-owner-tabs `/trip/922732`
- trace: /api/trips/code/922732 200 done 742ms (headers 741ms)
- trace: /api/trips/code/922732/photos 200 done 1012ms (headers 1012ms)
- shots: trip-owner-tabs--tab0-0-25s.jpg, trip-owner-tabs--tab0-1-8s.jpg, trip-owner-tabs--tab1-0-25s.jpg, trip-owner-tabs--tab1-1-8s.jpg, trip-owner-tabs--tab2-0-25s.jpg, trip-owner-tabs--tab2-1-8s.jpg, trip-owner-tabs--tab3-0-25s.jpg, trip-owner-tabs--tab3-1-8s.jpg, trip-owner-tabs--tab4-0-25s.jpg, trip-owner-tabs--tab4-1-8s.jpg

## en-trip-owner `/trip/922732`
- trace: /api/trips/code/922732 200 done 1331ms (headers 1327ms)
- trace: /api/trips/code/922732/photos 200 done 2080ms (headers 2079ms)
- shots: en-trip-owner--t900ms.jpg, en-trip-owner--t4000ms.jpg, en-trip-owner--full.jpg

## en-trip-owner-tabs `/trip/922732`
- trace: /api/trips/code/922732 200 done 631ms (headers 630ms)
- trace: /api/trips/code/922732/photos 200 done 945ms (headers 945ms)
- shots: en-trip-owner-tabs--tab0-0-25s.jpg, en-trip-owner-tabs--tab0-1-8s.jpg, en-trip-owner-tabs--tab1-0-25s.jpg, en-trip-owner-tabs--tab1-1-8s.jpg, en-trip-owner-tabs--tab2-0-25s.jpg, en-trip-owner-tabs--tab2-1-8s.jpg, en-trip-owner-tabs--tab3-0-25s.jpg, en-trip-owner-tabs--tab3-1-8s.jpg, en-trip-owner-tabs--tab4-0-25s.jpg, en-trip-owner-tabs--tab4-1-8s.jpg

## trip-owner-fresh-photos `/trip/922732`
- trace: /api/trips/code/922732 200 done 947ms (headers 946ms)
- trace: /api/trips/code/922732/photos 200 done 4502ms (headers 4502ms)
- trace: /api/trips/code/922732 200 done 6298ms (headers 6298ms)
- shots: trip-owner-fresh-photos--t300ms.jpg, trip-owner-fresh-photos--t1200ms.jpg, trip-owner-fresh-photos--t2500ms.jpg, trip-owner-fresh-photos--t4500ms.jpg, trip-owner-fresh-photos--t7000ms.jpg

## trip-owner-globe-zoom `/trip/922732`
- trace: /api/trips/code/922732 200 done 641ms (headers 641ms)
- trace: /api/trips/code/922732/photos 200 done 917ms (headers 915ms)
- shots: trip-owner-globe-zoom--whole.jpg, trip-owner-globe-zoom--zoomed-in.jpg, trip-owner-globe-zoom--back-out.jpg

## trip-owner-transit `/trip/922732`
- trace: /api/trips/code/922732 200 done 1279ms (headers 1278ms)
- trace: /api/trips/code/922732/photos 200 done 2101ms (headers 2101ms)
- trace: /api/trips/code/922732/photos 200 done 14986ms (headers 14985ms)
- trace: /api/trips/code/922732 200 done 17467ms (headers 17466ms)
- trace: files POST 200 {"id":78,"name":"boarding-pass.png","type":"image/png","size":70}
- trace: /api/trips/code/922732/photos 200 done 21534ms (headers 21534ms)
- trace: /api/trips/code/922732 200 done 22631ms (headers 22631ms)
- trace: /api/trips/code/922732 200 done 28839ms (headers 28839ms)
- trace: /api/trips/code/922732/photos 200 done 29278ms (headers 29273ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-transit--row-before.jpg, trip-owner-transit--sheet.jpg, trip-owner-transit--saved.jpg, trip-owner-transit--ticket.jpg, trip-owner-transit--row-after.jpg, trip-owner-transit--other-phone.jpg

## trip-owner-rain `/trip/922732`
- trace: /api/trips/code/922732 200 done 611ms (headers 611ms)
- trace: /api/trips/code/922732/photos 200 done 870ms (headers 869ms)
- trace: /api/trips/code/922732 200 done 6306ms (headers 6306ms)
- trace: /api/trips/code/922732/photos 200 done 6725ms (headers 6725ms)
- trace: /api/trips/code/922732 200 done 20474ms (headers 20473ms)
- trace: /api/trips/code/922732 200 done 23947ms (headers 23946ms)
- shots: trip-owner-rain--before.jpg, trip-owner-rain--line.jpg, trip-owner-rain--swapped.jpg, trip-owner-rain--undone.jpg

## weather-towns `/my`
- trace: /api/trips/code/704564 200 done 1633ms (headers 1633ms)
- trace: /api/trips/code/260910 200 done 1869ms (headers 1866ms)
- trace: /api/trips/code/540742 200 done 2115ms (headers 2115ms)
- shots: 

## lands `/my`
- trace: /api/trips/code/704564 200 done 1714ms (headers 1714ms)
- trace: /api/trips/code/260910 200 done 1949ms (headers 1948ms)
- trace: /api/trips/code/540742 200 done 2175ms (headers 2175ms)
- trace: /api/trips/code/673603 200 done 3888ms (headers 3887ms)
- trace: /api/trips/code/673603/photos 200 done 4542ms (headers 4542ms)
- trace: /api/trips/code/673603 200 done 11268ms (headers 11265ms)
- trace: /api/trips/code/673603 200 done 36759ms (headers 36758ms)
- trace: /api/trips/code/673603 200 done 46161ms (headers 46161ms)
- trace: /api/trips/code/673603 200 done 50776ms (headers 50776ms)
- trace: /api/trips/code/673603 200 done 61723ms (headers 61722ms)
- trace: /api/trips/code/684827 200 done 110085ms (headers 110084ms)
- trace: /api/trips/code/684827/photos 200 done 110371ms (headers 110370ms)
- trace: /api/trips/code/684827 200 done 116794ms (headers 116794ms)
- shots: lands--day-1.jpg, lands--day-6.jpg, lands--list.jpg, lands--scrolled-day4.jpg, lands--scrolled-day7.jpg, lands--scrolled-day11.jpg, lands--stay-more.jpg, lands--stay-less.jpg, lands--open-day.jpg, lands--dragging.jpg, lands--day-moved.jpg, lands--map-day.jpg, lands--map.jpg, lands--map-light.jpg, lands--map-satellite.jpg, lands--one-country.jpg

## trip-owner-add-stop `/trip/922732`
- trace: /api/trips/code/922732/photos 200 done 974ms (headers 973ms)
- trace: /api/trips/code/922732 200 done 1534ms (headers 1529ms)
- shots: trip-owner-add-stop--before-tap.jpg, trip-owner-add-stop--0-3s.jpg, trip-owner-add-stop--1-8s.jpg

## trip-owner-motion `/trip/922732`
- trace: /api/trips/code/922732 200 done 1271ms (headers 1269ms)
- trace: /api/trips/code/922732/photos 200 done 1948ms (headers 1948ms)
- trace: files GET 200 �PNG

   IHDR         ĉ   IDATx�c���P �����!    IEND�B`�
- shots: trip-owner-motion--day.jpg, trip-owner-motion--open-60ms.jpg, trip-owner-motion--open-170ms.jpg, trip-owner-motion--open.jpg, trip-owner-motion--close-120ms.jpg, trip-owner-motion--closed.jpg, trip-owner-motion--deleted-120ms.jpg, trip-owner-motion--put-back-150ms.jpg, trip-owner-motion--put-back.jpg, trip-owner-motion--day2-70ms.jpg, trip-owner-motion--day2-220ms.jpg, trip-owner-motion--day2.jpg, trip-owner-motion--day1-back.jpg, trip-owner-motion--leg-60ms.jpg, trip-owner-motion--leg.jpg, trip-owner-motion--leg-close-120ms.jpg, trip-owner-motion--leg-closed.jpg

## trip-owner-strip `/trip/922732`
- trace: /api/trips/code/922732 200 done 755ms (headers 755ms)
- trace: /api/trips/code/922732/photos 200 done 1806ms (headers 1804ms)
- shots: trip-owner-strip--f2.jpg, trip-owner-strip--f3.jpg, trip-owner-strip--b2.jpg, trip-owner-strip--b3.jpg

## trip-owner-days `/trip/922732`
- trace: /api/trips/code/922732/photos 200 done 795ms (headers 795ms)
- trace: /api/trips/code/922732 200 done 1269ms (headers 1269ms)
- trace: /api/trips/code/922732 200 done 21985ms (headers 21985ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-ready `/`
- trace: /api/trips/code/704564 200 done 2184ms (headers 2183ms)
- trace: /api/trips/code/260910 200 done 2418ms (headers 2418ms)
- trace: /api/trips/code/540742 200 done 2656ms (headers 2656ms)
- trace: /api/trips/code/272529 200 done 4853ms (headers 4852ms)
- trace: /api/trips/code/272529/photos 200 done 5222ms (headers 5219ms)
- trace: /api/trips/code/272529 200 done 12118ms (headers 12117ms)
- shots: trip-owner-ready--first-screen.jpg, trip-owner-ready--top.jpg, trip-owner-ready--parts-open.jpg, trip-owner-ready--next-tapped.jpg, trip-owner-ready--transport.jpg, trip-owner-ready--transport-moves.jpg

## trip-owner-dayask `/trip/922732`
- trace: /api/trips/code/922732/photos 200 done 966ms (headers 966ms)
- trace: /api/trips/code/922732 200 done 1557ms (headers 1557ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg

## trip-owner-toggle `/trip/922732`
- trace: /api/trips/code/922732 200 done 652ms (headers 652ms)
- trace: /api/trips/code/922732/photos 200 done 947ms (headers 947ms)
- shots: trip-owner-toggle--toggle-tap-max-9ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg

## trip-owner-map `/trip/922732`
- trace: /api/trips/code/922732 200 done 1253ms (headers 1253ms)
- trace: /api/trips/code/922732/photos 200 done 2171ms (headers 2171ms)
- trace: /api/trips/code/922732 200 done 61576ms (headers 61576ms)
- trace: /api/trips/code/922732/photos 200 done 61584ms (headers 61579ms)
- shots: trip-owner-map--first-screen.jpg, trip-owner-map--open-60ms.jpg, trip-owner-map--open-150ms.jpg, trip-owner-map--map.jpg, trip-owner-map--stop.jpg, trip-owner-map--sheet.jpg, trip-owner-map--hotels-over-map.jpg, trip-owner-map--close-150ms.jpg, trip-owner-map--day-3.jpg, trip-owner-map--back-on-day-3.jpg, trip-owner-map--all-days.jpg

## web-map `/trip/922732`
- trace: /api/trips/code/922732 200 done 1575ms (headers 1574ms)
- trace: /api/trips/code/922732/photos 200 done 1796ms (headers 1796ms)
- shots: web-map--first-screen.jpg, web-map--map.jpg, web-map--stop.jpg

## map-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 1398ms (headers 1398ms)
- trace: /api/trips/code/590346/photos 200 done 2376ms (headers 2376ms)
- shots: map-visitor--first-screen.jpg, map-visitor--map.jpg, map-visitor--stop.jpg

## map-wide `/trip/922732`
- trace: /api/trips/code/922732 200 done 726ms (headers 726ms)
- trace: /api/trips/code/922732/photos 200 done 1543ms (headers 1542ms)
- shots: 

## map-odd `/my`
- trace: /api/trips/code/704564 200 done 2229ms (headers 2229ms)
- trace: /api/trips/code/260910 200 done 2465ms (headers 2463ms)
- trace: /api/trips/code/540742 200 done 2795ms (headers 2792ms)
- trace: /api/trips/code/790284 200 done 6644ms (headers 6642ms)
- trace: /api/trips/code/790284/photos 200 done 7111ms (headers 7110ms)
- trace: /api/trips/code/941530 200 done 18464ms (headers 18464ms)
- trace: /api/trips/code/941530/photos 200 done 18674ms (headers 18674ms)
- trace: /api/trips/code/976711 200 done 30757ms (headers 30754ms)
- trace: /api/trips/code/976711/photos 200 done 31628ms (headers 31627ms)
- trace: /api/trips/code/976711 200 done 37260ms (headers 37259ms)
- trace: /api/trips/code/719787 200 done 42989ms (headers 42989ms)
- trace: /api/trips/code/719787/photos 200 done 43610ms (headers 43610ms)
- trace: /api/trips/code/719787 200 done 50699ms (headers 50699ms)
- trace: /api/trips/code/820762 200 done 56982ms (headers 56981ms)
- trace: /api/trips/code/820762/photos 200 done 57724ms (headers 57723ms)
- trace: /api/trips/code/820762 200 done 63315ms (headers 63315ms)
- shots: map-odd--unplaced.jpg, map-odd--empty.jpg, map-odd--one-day.jpg, map-odd--four-views-390.jpg, map-odd--long.jpg, map-odd--towns.jpg

## trip-owner-share `/trip/922732`
- trace: /api/trips/code/922732 200 done 1009ms (headers 1009ms)
- trace: /api/trips/code/922732/photos 200 done 1770ms (headers 1770ms)
- shots: trip-owner-share--0-4s.jpg, trip-owner-share--1-8s.jpg

## trip-owner-fast-recs `/trip/922732`
- trace: /api/trips/code/922732/photos 200 done 801ms (headers 801ms)
- trace: /api/trips/code/922732 200 done 1347ms (headers 1346ms)
- shots: trip-owner-fast-recs--0-3s.jpg, trip-owner-fast-recs--2s.jpg, trip-owner-fast-recs--5s.jpg

## trip-owner-fast-add `/trip/922732`
- trace: /api/trips/code/922732 200 done 887ms (headers 887ms)
- trace: /api/trips/code/922732/photos 200 done 1144ms (headers 1144ms)
- shots: trip-owner-fast-add--0-3s.jpg, trip-owner-fast-add--2s.jpg, trip-owner-fast-add--5s.jpg

## trip-owner-hash-recs `/trip/922732#recs`
- trace: /api/trips/code/922732/photos 200 done 1655ms (headers 1655ms)
- trace: /api/trips/code/922732 200 done 2030ms (headers 2030ms)
- shots: trip-owner-hash-recs--t300ms.jpg, trip-owner-hash-recs--t1000ms.jpg, trip-owner-hash-recs--t3000ms.jpg

## trip-visitor `/trip/590346`
- trace: /api/trips/code/590346 200 done 966ms (headers 966ms)
- trace: /api/trips/code/590346/photos 200 done 1299ms (headers 1299ms)
- shots: trip-visitor--t300ms.jpg, trip-visitor--t1000ms.jpg, trip-visitor--t3000ms.jpg, trip-visitor--full.jpg

## trip-visitor-film `/trip/590346`
- trace: /api/trips/code/590346 200 done 823ms (headers 823ms)
- trace: /api/trips/code/590346/photos 200 done 1079ms (headers 1078ms)
- shots: trip-visitor-film--t100ms.jpg, trip-visitor-film--t200ms.jpg, trip-visitor-film--t300ms.jpg, trip-visitor-film--t450ms.jpg, trip-visitor-film--t600ms.jpg, trip-visitor-film--t800ms.jpg, trip-visitor-film--t1100ms.jpg, trip-visitor-film--t1500ms.jpg, trip-visitor-film--t2200ms.jpg, trip-visitor-film--t3000ms.jpg

## trip-visitor-film-warm `/trip/590346`
- trace: /api/trips/code/590346 200 done 963ms (headers 961ms)
- trace: /api/trips/code/590346/photos 200 done 964ms (headers 964ms)
- shots: trip-visitor-film-warm--t100ms.jpg, trip-visitor-film-warm--t200ms.jpg, trip-visitor-film-warm--t300ms.jpg, trip-visitor-film-warm--t450ms.jpg, trip-visitor-film-warm--t600ms.jpg, trip-visitor-film-warm--t800ms.jpg, trip-visitor-film-warm--t1100ms.jpg, trip-visitor-film-warm--t1500ms.jpg, trip-visitor-film-warm--t2200ms.jpg, trip-visitor-film-warm--t3000ms.jpg

## my-trips `/my`
- trace: /api/trips/code/704564 200 done 1996ms (headers 1996ms)
- trace: /api/trips/code/260910 200 done 2234ms (headers 2234ms)
- trace: /api/trips/code/540742 200 done 2463ms (headers 2463ms)
- shots: my-trips--t300ms.jpg, my-trips--t1500ms.jpg, my-trips--full.jpg

## where-to-fly `/where-to-fly`
- shots: where-to-fly--full.jpg

## app-home `/`
- trace: /api/trips/code/704564 200 done 2265ms (headers 2265ms)
- trace: /api/trips/code/260910 200 done 2506ms (headers 2506ms)
- trace: /api/trips/code/540742 200 done 2745ms (headers 2744ms)
- shots: app-home--t1500ms.jpg

## app-trip `/trip/922732`
- trace: /api/trips/code/922732 200 done 684ms (headers 683ms)
- trace: /api/trips/code/922732/photos 200 done 902ms (headers 902ms)
- shots: app-trip--t3000ms.jpg

## app-my `/my`
- trace: /api/trips/code/704564 200 done 2252ms (headers 2251ms)
- trace: /api/trips/code/260910 200 done 2486ms (headers 2483ms)
- trace: /api/trips/code/540742 200 done 2719ms (headers 2719ms)
- shots: app-my--t1500ms.jpg

## app-plan `/plan`
- shots: app-plan--t1500ms.jpg

## app-destinations `/destinations`
- shots: app-destinations--t1500ms.jpg

## web-home `/`
- trace: /api/trips/code/704564 200 done 2318ms (headers 2318ms)
- trace: /api/trips/code/260910 200 done 2547ms (headers 2547ms)
- trace: /api/trips/code/540742 200 done 2772ms (headers 2772ms)
- shots: web-home--t1500ms.jpg

## web-trip `/trip/922732`
- trace: /api/trips/code/922732 200 done 751ms (headers 751ms)
- trace: /api/trips/code/922732/photos 200 done 1570ms (headers 1570ms)
- shots: web-trip--t3000ms.jpg, web-trip--scroll00.jpg, web-trip--scroll01.jpg, web-trip--scroll02.jpg

## web-my `/my`
- trace: /api/trips/code/704564 200 done 2441ms (headers 2441ms)
- trace: /api/trips/code/260910 200 done 2693ms (headers 2693ms)
- trace: /api/trips/code/540742 200 done 2933ms (headers 2933ms)
- shots: web-my--t1500ms.jpg

## web-tabs `/trip/922732`
- trace: /api/trips/code/922732 200 done 663ms (headers 662ms)
- trace: /api/trips/code/922732/photos 200 done 1611ms (headers 1611ms)
- shots: web-tabs--tab0-0-25s.jpg, web-tabs--tab0-1-8s.jpg, web-tabs--tab1-0-25s.jpg, web-tabs--tab1-1-8s.jpg, web-tabs--tab2-0-25s.jpg, web-tabs--tab2-1-8s.jpg, web-tabs--tab3-0-25s.jpg, web-tabs--tab3-1-8s.jpg, web-tabs--tab4-0-25s.jpg, web-tabs--tab4-1-8s.jpg, web-tabs--all-days.jpg, web-tabs--all-days-end.jpg

## web-glow `/trip/922732`
- trace: /api/trips/code/922732 200 done 1984ms (headers 1984ms)
- trace: /api/trips/code/922732/photos 200 done 2081ms (headers 2081ms)
- shots: web-glow--glow-0.jpg, web-glow--glow-1.jpg, web-glow--glow-2.jpg, web-glow--glow-3.jpg, web-glow--scrolling.jpg, web-glow--scrolled.jpg, web-glow--page-end.jpg

## ask-flag `/trip/922732?ask=flag`
- trace: /api/trips/code/922732 200 done 2110ms (headers 2109ms)
- trace: /api/trips/code/922732/photos 200 done 2118ms (headers 2117ms)
- shots: ask-flag--bubble.jpg, ask-flag--bubble-scrolled.jpg

## ask-ear `/trip/922732?ask=ear`
- trace: /api/trips/code/922732 200 done 831ms (headers 831ms)
- trace: /api/trips/code/922732/photos 200 done 927ms (headers 927ms)
- shots: ask-ear--bubble.jpg, ask-ear--bubble-scrolled.jpg

## ask-tail `/trip/922732?ask=tail`
- trace: /api/trips/code/922732 200 done 669ms (headers 669ms)
- trace: /api/trips/code/922732/photos 200 done 1576ms (headers 1575ms)
- shots: ask-tail--bubble.jpg, ask-tail--bubble-scrolled.jpg

## ask-old `/trip/922732?ask=old`
- trace: /api/trips/code/922732 200 done 724ms (headers 724ms)
- trace: /api/trips/code/922732/photos 200 done 968ms (headers 968ms)
- shots: ask-old--bubble.jpg, ask-old--bubble-scrolled.jpg

## destinations `/destinations`
- shots: destinations--t300ms.jpg, destinations--t1500ms.jpg, destinations--full.jpg, destinations--scroll00.jpg, destinations--scroll01.jpg, destinations--scroll02.jpg, destinations--scroll03.jpg, destinations--scroll04.jpg, destinations--scroll05.jpg, destinations--scroll06.jpg, destinations--scroll07.jpg

## swipe-drag `/trip/922732`
- trace: /api/trips/code/922732 200 done 1281ms (headers 1280ms)
- trace: /api/trips/code/922732/photos 200 done 1950ms (headers 1950ms)
- shots: swipe-drag--deck.jpg, swipe-drag--after-drags.jpg, swipe-drag--ran-out.jpg

## swipe-drag-textbefore `/trip/922732`
- console: pageerror: ResizeObserver loop completed with undelivered notifications.
- trace: /api/trips/code/922732 200 done 2048ms (headers 2047ms)
- trace: /api/trips/code/922732/photos 200 done 2114ms (headers 2114ms)
- shots: swipe-drag-textbefore--deck.jpg, swipe-drag-textbefore--after-drags.jpg, swipe-drag-textbefore--ran-out.jpg

## swipe-drag-old `/trip/922732`
- trace: /api/trips/code/922732 200 done 919ms (headers 919ms)
- trace: /api/trips/code/922732/photos 200 done 1141ms (headers 1140ms)
- shots: swipe-drag-old--deck.jpg, swipe-drag-old--after-drags.jpg
