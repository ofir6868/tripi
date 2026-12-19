# QA walk · 2026-12-16 08:52 UTC

site https://tripmaker.co.il · engine chromium · owner trip 175402 (deleted after)

**6 findings**: mixed-row 4, tiny-target 2

## trip-owner-toggle `/trip/175402`
- R2 mixed-row (trip-owner-toggle/toggle-tap-max-5ms_lit-at-once): a.crumb "‹ חזרה לכל הטיולים" | button#tt-gear.tt-gear "פעולות לטיול: שיתוף והגדרות" — heights 19/34, radius 0px vs 50%, bare+boxed
- R2 mixed-row (trip-owner-toggle/toggle-tap-max-5ms_lit-at-once): button.cl-check "סימון כבוצע: eSIM לחו״ל" | a.clw-link "לרכישת eSIM" — heights 26/23, radius 50% vs 999px, boxed
- R10 tiny-target (trip-owner-toggle/toggle-tap-max-5ms_lit-at-once): button.cl-check "סימון כבוצע: eSIM לחו״ל" 26×26
- step not done: /api/trips/code/175402/photos 200 done 1676ms (headers 1676ms)
- step not done: /api/trips/code/175402 200 done 2264ms (headers 2260ms)
- shots: trip-owner-toggle--toggle-tap-max-5ms-lit-at-once.jpg, trip-owner-toggle--swap-blank-0ms.jpg, trip-owner-toggle--slide-1.jpg, trip-owner-toggle--slide-2.jpg, trip-owner-toggle--slide-3.jpg, trip-owner-toggle--slide-4.jpg
