// lib/video-places.js without the network: which links are videos, and the rule that a
// place is shown only when the video's own words name it.
const assert = require('assert');
const v = require('../lib/video-places');

const link = (s) => v.findVideoLink(s);
assert.strictEqual(link('תראו https://www.tiktok.com/@a.b/video/7312345678901234567?x=1 מגניב').platform, 'tiktok');
assert.strictEqual(link('תראו https://www.tiktok.com/@a.b/video/7312345678901234567 מגניב').rest, 'תראו מגניב');
assert.strictEqual(link('https://vm.tiktok.com/ZMabc123/').platform, 'tiktok');
assert.strictEqual(link('https://youtu.be/dQw4w9WgXcQ?si=x').platform, 'youtube');
assert.strictEqual(link('https://www.youtube.com/shorts/dQw4w9WgXcQ').platform, 'youtube');
assert.strictEqual(link('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3').platform, 'youtube');
assert.strictEqual(link('https://www.instagram.com/reel/C9xYz12AbC/?igsh=abc').platform, 'instagram');
// not a video, or not the platform it pretends to be
assert.strictEqual(link('https://www.instagram.com/someone/'), null);
assert.strictEqual(link('https://www.youtube.com/@channel'), null);
assert.strictEqual(link('https://tiktok.com.evil.io/@a/video/1'), null);
assert.strictEqual(link('https://evil.io/?u=https://youtu.be'), null);
assert.strictEqual(link('ftp://youtu.be/dQw4w9WgXcQ'), null);
assert.strictEqual(link('מה עושים בערב בטוקיו?'), null);

// a hashtag and the place's name are the same words; niqqud does not matter
assert.ok(v.squash('#ShibuyaSky 🌆').includes(v.squash('Shibuya Sky')));
assert.strictEqual(v.squash('קְיוֹטוֹ'), 'קיוטו');

const text = '3 spots in Tokyo you can\'t miss 🗼 #ShibuyaSky + Omoide Yokocho at night, and ramen at Fuunji! #tokyo #japantravel';
const kept = v.keepNamed([
  { quote: '#ShibuyaSky', place_query: 'Shibuya Sky, Tokyo, Japan' },
  { quote: 'Omoide Yokocho', place_query: 'Omoide Yokocho, Tokyo, Japan' },
  { quote: 'Fuunji', place_query: 'Fuunji, Shibuya, Tokyo, Japan' },
  { quote: 'Senso-ji temple', place_query: 'Senso-ji, Tokyo, Japan' }, // not in the text: a guess
  { quote: 'Omoide Yokocho', place_query: 'Omoide Yokocho, Tokyo, Japan' }, // twice
  { quote: 'at', place_query: 'At, Tokyo' }, // too short to vouch for anything
  { quote: '', place_query: 'Tokyo Tower, Tokyo, Japan' },
], text);
assert.deepStrictEqual(kept.map((p) => p.quote), ['#ShibuyaSky', 'Omoide Yokocho', 'Fuunji']);
assert.deepStrictEqual(v.keepNamed(null, text), []);

// a kind of place is not a place: "Dog Café" names no café in particular
const vlog = 'Aesthetic Tokyo Vlog ✨ TeamLab, Alice Café, Dog Café & Shibuya Sky';
assert.deepStrictEqual(v.keepNamed([
  { quote: 'TeamLab', place_query: 'teamLab Planets, Tokyo, Japan' },
  { quote: 'Alice Café', place_query: 'Alice Cafe, Tokyo, Japan' },
  { quote: 'Dog Café', place_query: 'Dog Cafe, Tokyo, Japan' },
  { quote: 'Shibuya Sky', place_query: 'Shibuya Sky, Tokyo, Japan' },
], vlog).map((p) => p.quote), ['TeamLab', 'Alice Café', 'Shibuya Sky']);
assert.deepStrictEqual(v.keepNamed([{ quote: 'בית קפה לכלבים', place_query: 'x' }], 'בית קפה לכלבים בטוקיו').length, 0);

console.log('video-places: ok');
