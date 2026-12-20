// Flight prices for one leg — the search behind the transport tab's flight sheet.
// Everything about the source, the shekels and the fallbacks lives in
// lib/flight-search.js; this file only validates and limits.
//
// Both routes are GETs that read the database (the usage meters and the shared cache in
// lib/api-budget.js), so api/index.js no longer lists them as answering without it. Both
// always answer 200 with { ok } — a provider that is down, capped or not configured is
// something the sheet explains, not an error page.
const express = require('express');
const { search, cheapestAround } = require('../lib/flight-search');
const { rateLimiter } = require('../lib/rate-limit');

const router = express.Router();

// a search is a paid-for-by-someone call upstream; a person comparing days and
// passengers does a few a minute, a scraper does hundreds
const searchLimit = rateLimiter({ windowMs: 60 * 1000, max: 30, error: 'יותר מדי חיפושים — נסו שוב בעוד דקה' });
const daysLimit = rateLimiter({ windowMs: 60 * 1000, max: 8, error: 'יותר מדי חיפושים — נסו שוב בעוד דקה' });

const pick = (q) => ({
  from: q.from, to: q.to, date: q.date,
  adults: q.adults, children: q.children, infants: q.infants, cabin: q.cabin,
});

router.get('/api/flights/search', searchLimit.middleware, async (req, res) => {
  const r = await search(pick(req.query));
  if (r.reason === 'bad_query') return res.status(400).json(r);
  res.set('Cache-Control', 'private, max-age=300');
  res.json(r);
});

router.get('/api/flights/days', daysLimit.middleware, async (req, res) => {
  const r = await cheapestAround(pick(req.query));
  if (r.reason === 'bad_query') return res.status(400).json(r);
  res.set('Cache-Control', 'private, max-age=300');
  res.json(r);
});

module.exports = router;
