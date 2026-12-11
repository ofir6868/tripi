// The currencies an expense can be typed in, and which country pays in which — one
// table that both sides read. The server only converts codes listed here (routes/trips.js
// /api/fx, lib/fx.js), so the rate cache holds a bounded set of entries; the money page
// offers the trip's own countries' currencies first, so a trip to Thailand opens on
// baht and a big trip through Peru and Bolivia offers soles and bolivianos up front.
//
// The trip's budget currency stays the one every total, split and "who owes whom" is
// counted in. An expense typed in baht is converted once, at the day's rate, when it is
// saved, and keeps its original amount beside it for the row to show.
const FX_CURRENCIES = (() => {
  const LIST = [
    { code: 'ILS', name: 'שקל', cc: ['il'] },
    { code: 'USD', name: 'דולר אמריקאי', cc: ['us', 'ec', 'pa', 'sv', 'pr'] },
    { code: 'EUR', name: 'אירו', cc: ['it', 'gr', 'es', 'pt', 'fr', 'de', 'at', 'be', 'nl', 'ie', 'cy', 'mt', 'fi', 'sk', 'si', 'ee', 'lv', 'lt', 'hr', 'lu', 'me', 'xk', 'mc', 'va', 'sm', 'ad'] },
    { code: 'GBP', name: 'לירה שטרלינג', cc: ['gb'] },
    { code: 'CHF', name: 'פרנק שווייצרי', cc: ['ch', 'li'] },
    { code: 'CZK', name: 'קורונה צ\'כית', cc: ['cz'] },
    { code: 'HUF', name: 'פורינט הונגרי', cc: ['hu'] },
    { code: 'PLN', name: 'זלוטי פולני', cc: ['pl'] },
    { code: 'RON', name: 'לאו רומני', cc: ['ro'] },
    { code: 'BGN', name: 'לב בולגרי', cc: ['bg'] },
    { code: 'DKK', name: 'כתר דני', cc: ['dk'] },
    { code: 'SEK', name: 'כתר שוודי', cc: ['se'] },
    { code: 'NOK', name: 'כתר נורווגי', cc: ['no'] },
    { code: 'ISK', name: 'כתר איסלנדי', cc: ['is'] },
    { code: 'TRY', name: 'לירה טורקית', cc: ['tr'] },
    { code: 'GEL', name: 'לארי גאורגי', cc: ['ge'] },
    { code: 'AMD', name: 'דראם ארמני', cc: ['am'] },
    { code: 'AZN', name: 'מנאט אזרי', cc: ['az'] },
    { code: 'AED', name: 'דירהם אמירתי', cc: ['ae'] },
    { code: 'EGP', name: 'לירה מצרית', cc: ['eg'] },
    { code: 'JOD', name: 'דינר ירדני', cc: ['jo'] },
    { code: 'MAD', name: 'דירהם מרוקאי', cc: ['ma'] },
    { code: 'THB', name: 'באט תאילנדי', cc: ['th'] },
    { code: 'VND', name: 'דונג וייטנאמי', cc: ['vn'] },
    { code: 'LAK', name: 'קיפ לאי', cc: ['la'] },
    { code: 'KHR', name: 'ריל קמבודי', cc: ['kh'] },
    { code: 'PHP', name: 'פסו פיליפיני', cc: ['ph'] },
    { code: 'IDR', name: 'רופיה אינדונזית', cc: ['id'] },
    { code: 'MYR', name: 'רינגיט מלזי', cc: ['my'] },
    { code: 'SGD', name: 'דולר סינגפורי', cc: ['sg'] },
    { code: 'INR', name: 'רופי הודי', cc: ['in'] },
    { code: 'NPR', name: 'רופי נפאלי', cc: ['np'] },
    { code: 'LKR', name: 'רופי סרי לנקי', cc: ['lk'] },
    { code: 'MVR', name: 'רופיה מלדיבית', cc: ['mv'] },
    { code: 'JPY', name: 'ין יפני', cc: ['jp'] },
    { code: 'KRW', name: 'וון דרום קוריאני', cc: ['kr'] },
    { code: 'CNY', name: 'יואן סיני', cc: ['cn'] },
    { code: 'HKD', name: 'דולר הונג קונגי', cc: ['hk'] },
    { code: 'TWD', name: 'דולר טאיוואני', cc: ['tw'] },
    { code: 'AUD', name: 'דולר אוסטרלי', cc: ['au'] },
    { code: 'NZD', name: 'דולר ניו זילנדי', cc: ['nz'] },
    { code: 'CAD', name: 'דולר קנדי', cc: ['ca'] },
    { code: 'MXN', name: 'פסו מקסיקני', cc: ['mx'] },
    { code: 'GTQ', name: 'קצאל גואטמלי', cc: ['gt'] },
    { code: 'CRC', name: 'קולון קוסטה ריקני', cc: ['cr'] },
    { code: 'COP', name: 'פסו קולומביאני', cc: ['co'] },
    { code: 'PEN', name: 'סול פרואני', cc: ['pe'] },
    { code: 'BOB', name: 'בוליביאנו', cc: ['bo'] },
    { code: 'CLP', name: 'פסו צ\'יליאני', cc: ['cl'] },
    { code: 'ARS', name: 'פסו ארגנטינאי', cc: ['ar'] },
    { code: 'BRL', name: 'ריאל ברזילאי', cc: ['br'] },
    { code: 'UYU', name: 'פסו אורוגוואי', cc: ['uy'] },
    { code: 'ZAR', name: 'ראנד דרום אפריקאי', cc: ['za'] },
    { code: 'KES', name: 'שילינג קנייתי', cc: ['ke'] },
    { code: 'TZS', name: 'שילינג טנזני', cc: ['tz'] },
  ];
  const byCode = new Map(LIST.map((c) => [c.code, c]));
  const CODES = LIST.map((c) => c.code);
  const isKnown = (code) => byCode.has(String(code || '').toUpperCase());

  // the currencies a trip's countries pay in, in the order the countries came, no repeats
  function forCountries(ccs) {
    const out = [];
    for (const cc of ccs || []) {
      const hit = LIST.find((c) => c.cc.includes(String(cc || '').toLowerCase()));
      if (hit && !out.includes(hit.code)) out.push(hit.code);
    }
    return out;
  }

  // ฿1,200 / ₫250,000 / Q80: the narrow symbol before the number, the way the money page
  // writes ₪150; the code after the number where the platform knows no symbol
  const symCache = new Map();
  function symbolOf(code) {
    if (symCache.has(code)) return symCache.get(code);
    let sym = '';
    try {
      const part = new Intl.NumberFormat('en-US', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' })
        .formatToParts(1).find((p) => p.type === 'currency');
      sym = part && part.value !== code ? part.value : '';
    } catch { sym = ''; }
    symCache.set(code, sym);
    return sym;
  }
  function format(n, code) {
    const v = +n || 0;
    const whole = Math.abs(v - Math.round(v)) < 0.005;
    const num = v.toLocaleString('he-IL', whole ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const sym = symbolOf(code);
    return sym ? `${sym}${num}` : `${num} ${code}`;
  }

  return { LIST, CODES, byCode, isKnown, forCountries, format, symbolOf };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = FX_CURRENCIES;
