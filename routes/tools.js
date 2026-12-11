const express = require('express');
const { stampAssets } = require('../lib/asset-version');
const split = require('../lib/seo-split');

// Free tools: pages a traveller uses, not only reads, and sends on to the group — so
// they spread without anyone posting them. Same caching as the marketing pages
// (routes/seo.js): a day at the edge, dropped on every deploy.
const router = express.Router();
const DAY = 60 * 60 * 24;

router.get(split.PATH, (_req, res) => {
  res.set('Vercel-CDN-Cache-Control', `max-age=${DAY}`).set('Cache-Control', `public, max-age=${DAY}`)
    .type('html').send(stampAssets(split.renderSplit()));
});

module.exports = router;
