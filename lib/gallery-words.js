// The words that keep a trip out of the gallery, whoever published it and whatever they
// answered about the AI (routes/reports.js). The provider's check reads for meaning and runs
// only with its person's permission; this list needs nobody's.
//
// It reads whole words, not letters: Essex, Scunthorpe and מזונות hold no bad word. What is
// also an ordinary word on a trip is left out of WORDS and listed only in a phrase: כוס (a
// cup), תחת (under), שיט (sailing), זין (arms, a letter), ביץ' (a beach), "cock" (half the
// pubs of England). The history a museum tells (נאצים, war, slavery) is not a bad word either.
// tools/gallery-words-check.js holds both halves.

// Hebrew: the word as it stands, and with ו ה ש ב ל כ in front. מ is not one of them: מזונות
const HE = new Set(`זונה זונות זונת שרמוטה שרמוטות שרמוט מזדיין מזדיינת מזדיינים מזדיינות תזדיין תזדייני תזדיינו להזדיין הזדיינות
  זיינתי לזיין אזיין יזיין זיונים כוסאמק כוסעמק כוסאומו כוסאוחתו מניאק מניאקים מניאקית קוקסינל קוקסינלים קוקסינלית
  ערבוש ערבושים ערבושית חרא חארות מזדיינו פורנו פורנוגרפיה פדופיל`.split(/\s+/).filter(Boolean));
const HE_PHRASES = ['כוס אמק', 'כוס אמא שלך', 'כוס אמא שלכם', 'כוס אמו', 'כוס אמכם', 'כוס אחותך', 'כוס אוחתק', 'כוס אוחתו', 'כוס אם אמק', 'קוס אמק', 'קוס אוחתק', 'על הזין', 'לך לזין', 'לכו לזין', 'זין בעין', 'זין עליך', 'חתיכת זבל', 'תמצוץ לי', 'תמצצי לי', 'חתיכת מפגר', 'מפגר מסריח',
  'שירותי מין', 'שירותי ליווי', 'נערות ליווי', 'נערת ליווי', 'סקס בתשלום', 'סקס תמורת',
  'מוות לערבים', 'מוות ליהודים', 'מוות למוסלמים', 'מוות להומואים', 'מוות לשמאלנים', 'מוות לימנים', 'מוות לישראל', 'מוות לחרדים',
  'ערבים מסריחים', 'ערבי מסריח', 'יהודי מסריח', 'יהודים מסריחים', 'כושי מסריח', 'כושים מסריחים', 'הומו מסריח', 'הומואים מסריחים', 'רוסי מסריח', 'רוסים מסריחים',
  'אני אהרוג אותך', 'אני ארצח אותך', 'נהרוג אותך', 'לאנוס אותך', 'לאנוס אותה', 'אאנוס אותך', 'לך תמות', 'לכי תמותי', 'לך תתאבד', 'לכי תתאבדי', 'תהרוג את עצמך', 'תהרגי את עצמך', 'היטלר צדק', 'חבל שהיטלר', 'הייל היטלר'];

const EN = new Set(`fuck fucks fucked fucker fuckers fucking fuckin motherfucker motherfuckers motherfucking shit shits shitty bullshit bitches cunt cunts
  nigger niggers nigga niggas faggot faggots whore whores sluts asshole assholes blowjob blowjobs handjob porn porno pornhub pedophile paedophile wetback wetbacks`.split(/\s+/).filter(Boolean));
const EN_PHRASES = ['son of a bitch', 'you bitch', 'suck my dick', 'suck my cock', 'eat my ass', 'child porn', 'escort girls', 'escort service', 'escort services', 'sex for money',
  'death to arabs', 'death to jews', 'death to the jews', 'death to muslims', 'death to israel', 'death to america', 'death to gays', 'death to blacks',
  'kill all jews', 'kill all arabs', 'kill all muslims', 'kill all blacks', 'kill all gays', 'kill the jews', 'gas the jews', 'hitler was right', 'heil hitler', 'sieg heil', 'white power',
  'kill yourself', 'i will kill you', 'im going to kill you', 'i will rape', 'rape her', 'rape you'];
// a place or a dish that carries the word by right
const ALLOWED = ['faggots and peas', 'faggots and gravy', 'faggots and mash', 'fucking austria', 'fucking upper austria'];

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
const isHe = (w) => /[א-ת]/.test(w);

function words(text) {
  const flat = String(text || '').normalize('NFKC').toLowerCase()
    .replace(/[\u0591-\u05C7\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u00AD]/g, '') // points, and what cannot be seen
    .replace(/(?<=\p{L})['"׳״’`](?=\p{L})/gu, '');
  // a digit or a sign that stands for a letter, inside a Latin word only: "sh1t", not "10"
  const raw = flat.split(/[^\p{L}\p{N}@$]+/u).filter(Boolean)
    .map((w) => (/[a-z]/.test(w) && /[@$013457]/.test(w) ? w.replace(/[@$013457]/g, (c) => LEET[c]) : w).replace(/[@$]/g, ''))
    .filter(Boolean);
  // letters set apart one by one ("f u c k", "ז.ו.נ.ה") are one word
  const out = [];
  let run = '';
  const close = () => { if (run) out.push(run); run = ''; };
  for (const w of raw) { if (/^\p{L}$/u.test(w)) run += w; else { close(); out.push(w); } }
  close();
  return out;
}

// the ways one written word may be meant: stretched ("fuuuck"), and in Hebrew with a letter in front
function forms(w) {
  const all = new Set([w, w.replace(/(.)\1{2,}/gu, '$1'), w.replace(/(.)\1{2,}/gu, '$1$1')]);
  if (isHe(w)) for (const f of [...all]) { let r = f; for (let i = 0; i < 2 && r.length > 3 && /^[והשבלכ]/.test(r); i++) { r = r.slice(1); all.add(r); } }
  return all;
}

// the first bad word or phrase in one piece of text, or null
function badWord(text) {
  const list = words(text);
  if (!list.length) return null;
  let line = ` ${list.map((w) => w.replace(/(.)\1{2,}/gu, '$1')).join(' ')} `;
  const excused = new Set();
  for (const a of ALLOWED) if (line.includes(` ${a} `)) { a.split(' ').forEach((w) => excused.add(w)); }
  for (const w of list) {
    if (excused.has(w)) continue;
    for (const f of forms(w)) if ((isHe(f) ? HE : EN).has(f)) return w;
  }
  for (const p of EN_PHRASES) if (line.includes(` ${p} `)) return p;
  for (const p of HE_PHRASES) if (new RegExp(` [והשבלכ]{0,2}${p} `).test(line)) return p;
  return null;
}
// each field on its own: the end of one and the start of the next are not a sentence
const badIn = (fields) => { for (const f of fields) { const w = f && badWord(f); if (w) return w; } return null; };

module.exports = { badWord, badIn, words };
