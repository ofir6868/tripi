// What our own guide to a place leads with, as facts for the build (added 2026-12-22): two
// Sicily weeks in a row left out Etna and Taormina, the two the guide opens on. The model
// is not told to include them — it is handed the list and the guide's own days, with what
// the guide gives up on a shorter trip, and picks what fits this trip's length and people.
const { DESTINATIONS } = require('./seo');
const { GUIDES } = require('./seo-guides');

const plain = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const BY_NAME = new Map(DESTINATIONS.map((d) => [plain(d.dest), d]));

// the destination's (or the area's) Hebrew name → one short paragraph, '' with no guide
function guideFacts(name) {
  const d = BY_NAME.get(plain(name));
  if (!d) return '';
  const it = (GUIDES[d.slug] || {}).itinerary;
  const lead = (d.highlights || []).map(plain).filter(Boolean).join(' · ');
  const days = it && Array.isArray(it.days) ? it.days.map((x) => `${plain(x[0])} ${plain(x[1])}: ${plain(x[2])}`).join(' | ') : '';
  if (!lead && !days) return '';
  return `${d.dest}, מתוך המדריך שלנו. המקומות המובילים: ${lead}.` +
    (days ? ` ${plain(it.h)}: ${days}${it.sub ? ` (${plain(it.sub)})` : ''}` : '').slice(0, 1200);
}

module.exports = { guideFacts };
