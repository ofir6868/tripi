# QA walk · 2026-12-16 08:52 UTC

site https://tripmaker.co.il · engine webkit · owner trip 529033 (deleted after)

**6 findings**: mixed-row 4, tiny-target 2

## trip-owner-toggle `/trip/529033`
- R2 mixed-row (trip-owner-toggle/toggle-tap-max-10ms_lit-at-once): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-toggle/toggle-tap-max-10ms_lit-at-once): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-toggle/toggle-tap-max-10ms_lit-at-once): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/529033 200 done 1400ms (headers 1399ms)
- step not done: /api/trips/code/529033/photos 200 done 1403ms (headers 1403ms)
- shots: trip-owner-toggle--toggle-tap-max-10ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg
