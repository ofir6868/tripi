# TripMaker · איפה כל דבר נמצא, ומה ידוע רק מתוך העבודה

נכתב ב-2026-12-11, כדי שאפשר יהיה להפעיל ולבנות מחדש את האתר בלי הזיכרון של אף סשן Claude.
העקרונות ב-`PLAYBOOK.md`, המשתנים ב-`README.md`, הגיבוי והשחזור ב-`tools/db-rotation-runbook.md`.
כאן: המפה שמסביב, ומה שנשמר עד עכשיו רק בזיכרון של Claude. בלי סודות — רק איפה הם שמורים.

## המפה

| מה | איפה | חשבון |
|---|---|---|
| קוד | GitHub `ofir6868/tripi` (ציבורי) | החשבון האישי של הבעלים |
| אירוח | Vercel, פרויקט `tripmaker` (team "ofir's projects", תוכנית Hobby), פריסה מ-`main` | הבעלים הוא החבר היחיד ב-team |
| מסד נתונים | Neon `tripmaker-db` דרך ה-Marketplace של Vercel (חינמי, 100 CU-h בחודש) | דרך חשבון Vercel |
| גיבוי מסד | escrow מוצפן בענף `db-rotation-backups` של הריפו, מ-workflow יומי (`.github/workflows/db-backup.yml`) | מפתח הפענוח `DB_BACKUP_KEY` שמור **רק** במשתני הסביבה של Vercel |
| דומיין `tripmaker.co.il` | רשם **MyNames**, נרשם 2026-08-21, שנתי | החשבון של הבעלים ב-MyNames |
| DNS | Cloudflare (nameservers של Cloudflare), הדומיין מחובר לפרויקט ב-Vercel | החשבון האישי של הבעלים |
| AI | OpenAI (`OPENAI_API_KEY`); הבעלים בחר להישאר עליו (2026-11-02) | |
| Google | Places API (`GOOGLE_PLACES_API_KEY`), התחברות עם Google, Search Console | פרויקט Google Cloud של הבעלים |
| אנליטיקס | PostHog project 247096 — **משותף עם דף הנחיתה של Practik**, לסנן לפי host; וגם Vercel Web Analytics | |
| פוש | VAPID (`VAPID_*` ב-Vercel) | |
| שעון הרגעים | Vercel Queues, הודעה מושהית לכל תזכורת (`lib/clock.js` → `api/reminder-queue.js`), חינם עד מיליון פעולות בחודש. רשת ביטחון: ה-cron היומי ו-`moments-clock.yml` | |

## לדעת לפני שנוגעים

- **הגיבוי** רץ מ-2026-12-11 ב-GitHub Actions (`.github/workflows/db-backup.yml`), כל יום ב-06:10 UTC:
  הריצה מזדהה ב-OIDC, מושכת מ-`/api/cron/backup` דאמפ מכווץ ומוצפן ב-`DB_BACKUP_KEY` (המפתח לא יוצא
  מ-Vercel), ושומרת אותו בענף `db-rotation-backups` עם ה-`GITHUB_TOKEN` של הריצה — בלי טוקן אישי שפג.
  נשמרים: האחרון, 14 ימים אחרונים, ואחד לכל חודש. ריצה שנכשלת נצבעת אדום ו-GitHub שולח מייל.
  לפני כן הגיבוי היה תלוי בטוקן אישי שפג, ולא נשמר אף גיבוי בין 2026-09-05 ל-2026-12-11.
- `DB_BACKUP_KEY` צריך להישמר גם מחוץ ל-Vercel (מנהל סיסמאות), אחרת גיבוי שקיים לא נפתח
  אם הגישה ל-Vercel אובדת.
- **Neon:** לא להעיר את המסד בטיימרים, בדיקות בריאות או עלייה קרה — המכסה החינמית היא 100 CU-h בחודש.
- **Google Places:** מסך "בסביבה" כהה = מכסת SearchNearby של 30 ביום ב-Google Console נגמרה.
  הלוגים של Vercel נשמרים רק שעה.
- **Photon** מוגבל כשהוא נקרא מ-Vercel (נמצא 2026-11-29); אימות מקומות נשען על Google Text Search.
- האתר עבר מ-Render ל-Vercel ב-2026-09-21, המסד ל-Neon ב-2026-10-25. משתני `RENDER_*`
  ו-`IMPORT_FROM_DATABASE_URL` בקוד הם שאריות של המעבר.

## החלטות מוצר (מהעבודה עם הבעלים)

- מובייל קודם, תמיד. אחרי כל פיצ'ר UI — סבב שני של ליטוש פרטים קטנים.
- זרימת היצירה המונפשת היא ה-`/plan` לכולם; דף הטיול בטאבים בתחתית + גלגל שיניים לכולם.
- הכסף הוא "מי חייב למי" (בסגנון Splitwise); תקציב אופציונלי מאחורי הגלגל.
- שימור: רוב המבקרים עוזבים באמצע הצ'אט, לכן דף המסלול עם ההמלצות מוצג ראשון (2026-11-16).
- ריצת צמיחה אוטונומית כל יומיים (Claude, מתוזמנת): UX, פחות לחיצות, דפי נחיתה, בלוג;
  משנה גם שינויים גדולים בלי אישור. כל דו"ח שלה נותן מדידה לפני/אחרי והכרעה לכל שינוי.
  אם חשבון Claude נסגר — הריצה הזו נעלמת, והקוד והלוגיקה נשארים כאן.

## גישה לגוגל בלי מפתח ובלי מחשב

- זהות אחת: חשבון השירות `seo-bot` (פרויקט seo-bot-013481), שאליו GitHub Actions של tripi ו-practik-law
  נכנסים בלי מפתח (OIDC). הוקם ב-`tools/seo/google-setup.sh` דרך Cloud Shell (עובד גם מהטלפון).
- אינדוקס בגוגל: `seo-index.yml` → ענף `seo-status`.
- מספרי Google Cloud (בקשות Places לפי שיטה, 429, אילו API פתוחים): `gcp-read.yml` → ענף `gcp-status`.
  צריך פעם אחת `tools/gcp/grant-read.sh` ב-Cloud Shell (הרשאות קריאה בלבד לפרויקט של Maps).
  שאלה חד-פעמית ל-gcloud: שורה ב-`tools/gcp/ask.txt` (רק services/monitoring list/describe), דוחפים, קוראים מהענף.
  הריפו ציבורי, ולכן מזהי פרויקטים ומיילים מוסתרים בפלט.

## חידושים ותשלומים לעקוב אחריהם

- `tripmaker.co.il` — חידוש שנתי ב-MyNames (אוגוסט), מתבצע רק אם יש בחשבון "נקודות רישום".
- Vercel Hobby ו-Neon חינמי — בלי תשלום, אבל עם מכסות (ראו למעלה).
