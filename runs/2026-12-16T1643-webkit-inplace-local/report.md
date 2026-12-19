# QA walk · 2026-12-16 16:41 UTC

site https://tripmaker.co.il · engine webkit · owner trip 180516 (deleted after)

**34 findings**: mixed-row 27, tiny-target 5, english 1, overlap 1

## trip-owner-days `/trip/180516`
- R2 mixed-row (trip-owner-days): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-days/stop-over-list): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/stop-over-list): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/stop-over-list): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/stop-over-list): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 4" — heights 64/64, radius 0px vs 12px, bare
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולפורום" 26×26
- R8 english (trip-owner-days/stop-over-list): span.imp-text "Trevi Fountain": "Trevi Fountain"
- step not done: /api/trips/code/180516/photos 200 done 1979ms (headers 1979ms)
- step not done: /api/trips/code/180516 200 done 1980ms (headers 1980ms)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--day-open-in-place.jpg, trip-owner-days--stop-over-list.jpg

## trip-owner-dayask `/trip/180516`
- R2 mixed-row (trip-owner-dayask): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-dayask): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-dayask): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 overlap (trip-owner-dayask/back-to-list): button#nav-menu-btn.btn.btn-ghost "תפריט" ⟷ button.dv-open "התחנות של יום 1"
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 4" — heights 64/64, radius 0px vs 12px, bare
- step not done: /api/trips/code/180516 200 done 1519ms (headers 1518ms)
- step not done: /api/trips/code/180516/photos 200 done 1883ms (headers 1879ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg
