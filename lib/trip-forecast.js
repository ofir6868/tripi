// The trip's own forecast, day by day, for צפי's prompt (routes/ai.js recs, routes/plan.js).
//
// צפי could always check the weather with a tool — but only when asked. A traveller
// planning a park for a day that will rain should hear it without asking, the way the
// page shows "צפוי גשם" on that day (public/js/trip-rain.js). So a dated trip that the
// 16-day forecast reaches gets its days in the prompt, each with its area's forecast,
// and one rule: on a rainy day suggest covered places, and say so when an outdoor stop
// sits on a wet day while a dry day near it has room for it. Nothing for an undated or
// far-off trip, and nothing about the weather on a dry day.
//
// Same free Open-Meteo, same day-long cache as lib/weather.js. A slow answer never holds
// a turn: past BUDGET_MS the block is simply left out.
const weather = require('./weather');
const clock = require('./trip-clock');
const bases = require('../public/js/trip-bases.js');

const BUDGET_MS = 2500;
const RAIN_CODES = (c) => (c >= 61 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;

// wet enough to change a plan: rain (not drizzle) with a real chance of it
function isWet(f) {
  if (!f) return false;
  const rainy = Number.isFinite(f.code) ? RAIN_CODES(f.code) : /גשם|ממטר|סופ/.test(f.desc || '');
  return rainy && (f.rain_pct == null || f.rain_pct >= 50);
}

// the area a day is spent in: its stops' area, else the destination before it
function areaOfDay(items, day, fallback) {
  const own = items.filter((it) => it.day_number === day && it.area && it.category !== 'נסיעה');
  return own.length ? own[own.length - 1].area : fallback;
}

async function forecastDays(trip, items) {
  if (!trip || !trip.start_date || !trip.days) return [];
  const dests = (Array.isArray(trip.destinations) ? trip.destinations : [])
    .filter((d) => d && d.name && Number.isFinite(+d.lat) && Number.isFinite(+d.lon));
  if (!dests.length) return [];
  const byName = new Map(dests.map((d) => [d.name, d]));
  const days = [];
  let last = dests[0].name;
  for (let n = 1; n <= trip.days; n++) {
    const area = areaOfDay(items || [], n, last);
    last = byName.has(area) ? area : last;
    days.push({ day: n, date: clock.dayDate(trip, n), area: last });
  }
  // a route that moves inside one destination (Palermo → Syracuse, both "סיציליה") is asked
  // about where each day is spent, the same towns the page shows (public/js/trip-bases.js)
  const beds = bases.compute(trip, items || []).filter((b) => b.lat != null);
  if (beds.length > 1 && beds.length <= 8) {
    for (const d of days) {
      const b = beds.find((x) => d.day >= x.from && d.day <= x.to) || (d.day === trip.days ? beds[beds.length - 1] : null);
      if (!b) continue;
      const key = b.one ? d.area : b.town || d.area;
      if (!byName.has(key)) byName.set(key, b);
      d.area = key;
    }
  }
  const from = days[0].date, to = days[days.length - 1].date;
  const per = new Map();
  for (const name of new Set(days.map((d) => d.area))) {
    const d = byName.get(name);
    const rows = await weather.forecast(+d.lat, +d.lon, from, to).catch(() => []);
    per.set(name, new Map(rows.map((r) => [r.date, r])));
  }
  return days.map((d) => ({ ...d, f: per.get(d.area)?.get(d.date) || null })).filter((d) => d.f);
}

function blockOf(trip, days) {
  if (!days.length) return '';
  const multi = new Set(days.map((d) => d.area)).size > 1;
  const lines = days.map((d) => {
    const f = d.f;
    const rain = f.rain_pct != null ? `, סיכוי לגשם ${f.rain_pct}%` : '';
    return `- יום ${d.day}${multi ? ` (${d.area})` : ''}: ${f.desc || '—'}, ${f.max}°/${f.min}°${rain}${isWet(f) ? ' ← יום גשום' : ''}`;
  });
  return `
תחזית לימי הטיול (Open-Meteo, מתעדכנת יומית — זו התחזית, לא ממוצע):
${lines.join('\n')}
מזג אוויר במסלול: ביום שמסומן "יום גשום", מקומות שתציעו לאותו יום הם בעיקר מקורים (מוזיאון, שוק מקורה, גלריה, בית קפה, ספא, קניון היסטורי) או כאלה שגשם לא מקלקל. כשבמסלול יש ביום גשום תחנות בחוץ (טבע, חוף, נוף, פארק, מזרקה, כיכר, תצפית) ויש יום יבש קרוב באותו אזור, אמרו זאת במשפט אחד כשזה רלוונטי לשאלה והציעו להעביר רק אותן ליום היבש — לא להחליף ימים שלמים, כדי לא להכניס לגשם את התחנות בחוץ של היום השני. על יום יבש לא מדברים על מזג האוויר.`;
}

// the prompt block, or '' — never throws, never waits more than BUDGET_MS
async function promptBlock(trip, items) {
  let timer;
  try {
    const days = await Promise.race([
      forecastDays(trip, items),
      new Promise((r) => { timer = setTimeout(() => r([]), BUDGET_MS); }),
    ]);
    return blockOf(trip, days);
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { promptBlock, isWet, _test: { blockOf, forecastDays } };
