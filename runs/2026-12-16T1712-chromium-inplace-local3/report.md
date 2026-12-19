# QA walk · 2026-12-16 17:10 UTC

site https://tripmaker.co.il · engine chromium · owner trip 349880 (deleted after)

**30 findings**: mixed-row 22, tiny-target 8

## trip-owner-days `/trip/349880`
- R2 mixed-row (trip-owner-days): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-days/overview): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולוותיקן" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-days/day-moved): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/day-moved): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/day-moved): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-days/day-moved): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 4" — heights 64/64, radius 0px vs 12px, bare
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-days/overview): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולוותיקן" 26×26
- step not done: /api/trips/code/349880/photos 200 done 2795ms (headers 2794ms)
- step not done: /api/trips/code/349880 200 done 2823ms (headers 2819ms)
- step not done: daysWalk: drag: ["קולוסיאום ופורום","בדיקת כותרת"] (expected the typed title first)
- shots: trip-owner-days--overview.jpg, trip-owner-days--title-typed.jpg, trip-owner-days--day-moved.jpg, trip-owner-days--touch-lifted.jpg

## trip-owner-dayask `/trip/349880`
- R2 mixed-row (trip-owner-dayask): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-dayask/opened-from-list): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-dayask/opened-from-list): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- R2 mixed-row (trip-owner-dayask/opened-from-list): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" | a.clw-link "להצעת ביטוח" — heights 26/23, radius 50% vs 999px, boxed
- R2 mixed-row (trip-owner-dayask/opened-from-list): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולוותיקן" | a.clw-link "לפרטים" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-dayask/opened-from-list): button.cl-check "סימון כבוצע: ביטוח נסיעות לחו״ל" 26×26
- R10 tiny-target (trip-owner-dayask/opened-from-list): button.cl-check "סימון כבוצע: כרטיסים לקולוסיאום ולוותיקן" 26×26
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 1 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 1" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 2 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 2" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 3 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 3" — heights 64/64, radius 0px vs 12px, bare
- R2 mixed-row (trip-owner-dayask/back-to-list): button.dv-grip "גרירת יום 4 למקום אחר (לחיצה ארוכה)" | button.dv-open "התחנות של יום 4" — heights 64/64, radius 0px vs 12px, bare
- step not done: /api/trips/code/349880 200 done 746ms (headers 745ms)
- step not done: /api/trips/code/349880/photos 200 done 1504ms (headers 1503ms)
- shots: trip-owner-dayask--opened-from-list.jpg, trip-owner-dayask--back-to-list.jpg
