// Static country list (Hebrew name → ISO-3166 alpha-2) + flag helpers.
// Lives locally so the homepage country autocomplete is instant and offline —
// the geocoding API is bad at Hebrew prefix matches ("אל" won't surface אלבניה).
// Flags: emoji on mobile (renders natively), SVG images on desktop — Windows
// renders flag emoji as bare letters ("JP"), so desktop always gets images.
const COUNTRIES = (() => {
  const LIST = [
    ['אוגנדה', 'ug'], ['אוזבקיסטן', 'uz'], ['אוסטריה', 'at'], ['אוסטרליה', 'au'],
    ['אוקראינה', 'ua'], ['אורוגוואי', 'uy'], ['אזרבייג\'ן', 'az'], ['איחוד האמירויות', 'ae'],
    ['איטליה', 'it'],
    ['איי מרשל', 'mh'], ['איי פארו', 'fo'], ['איי קיימן', 'ky'], ['איי שלמה', 'sb'],
    ['אינדונזיה', 'id'], ['איסלנד', 'is'], ['איראן', 'ir'], ['אירלנד', 'ie'],
    ['אל סלוודור', 'sv'], ['אלבניה', 'al'], ['אלג\'יריה', 'dz'], ['אנגולה', 'ao'],
    ['אנדורה', 'ad'], ['אנטיגואה וברבודה', 'ag'], ['אסטוניה', 'ee'], ['אסוואטיני', 'sz'],
    ['אפגניסטן', 'af'], ['אקוודור', 'ec'], ['ארגנטינה', 'ar'], ['ארובה', 'aw'],
    ['אריתריאה', 'er'], ['ארמניה', 'am'], ['ארצות הברית', 'us'], ['אתיופיה', 'et'],
    ['בהאמה', 'bs'], ['בהוטן', 'bt'], ['בולגריה', 'bg'], ['בוליביה', 'bo'],
    ['בורונדי', 'bi'], ['בורקינה פאסו', 'bf'], ['בוסניה והרצגובינה', 'ba'], ['בוצואנה', 'bw'],
    ['בחריין', 'bh'], ['בלארוס', 'by'], ['בלגיה', 'be'], ['בליז', 'bz'],
    ['בנגלדש', 'bd'], ['בנין', 'bj'], ['ברבדוס', 'bb'], ['ברוניי', 'bn'],
    ['ברזיל', 'br'], ['בריטניה', 'gb'], ['ברמודה', 'bm'], ['גאבון', 'ga'],
    ['גאורגיה', 'ge'], ['גאנה', 'gh'], ['גואטמלה', 'gt'], ['גוואדלופ', 'gp'],
    ['גיאנה', 'gy'], ['גיברלטר', 'gi'], ['גינאה', 'gn'], ['גינאה ביסאו', 'gw'],
    ['גינאה המשוונית', 'gq'], ['גמביה', 'gm'], ['גרינלנד', 'gl'], ['גרמניה', 'de'],
    ['גרנדה', 'gd'], ['ג\'יבוטי', 'dj'], ['ג\'מייקה', 'jm'], ['דנמרק', 'dk'],
    ['דרום אפריקה', 'za'], ['דרום סודאן', 'ss'], ['דרום קוריאה', 'kr'], ['האיטי', 'ht'],
    ['הודו', 'in'], ['הולנד', 'nl'], ['הונג קונג', 'hk'], ['הונגריה', 'hu'],
    ['הונדורס', 'hn'], ['הוותיקן', 'va'], ['הפיליפינים', 'ph'],
    ['הרפובליקה הדומיניקנית', 'do'], ['הרפובליקה המרכז אפריקאית', 'cf'], ['וייטנאם', 'vn'],
    ['ונואטו', 'vu'], ['ונצואלה', 've'], ['זימבבואה', 'zw'], ['זמביה', 'zm'],
    ['חוף השנהב', 'ci'], ['טאיוואן', 'tw'], ['טג\'יקיסטן', 'tj'], ['טובאלו', 'tv'],
    ['טוגו', 'tg'], ['טונגה', 'to'], ['טורקיה', 'tr'], ['טורקמניסטן', 'tm'],
    ['טנזניה', 'tz'], ['טרינידד וטובגו', 'tt'], ['יוון', 'gr'], ['יפן', 'jp'],
    ['ירדן', 'jo'], ['ישראל', 'il'], ['כווית', 'kw'], ['כף ורדה', 'cv'],
    ['לאוס', 'la'], ['לבנון', 'lb'], ['לוב', 'ly'], ['לוקסמבורג', 'lu'],
    ['לטביה', 'lv'], ['ליבריה', 'lr'], ['ליטא', 'lt'], ['ליכטנשטיין', 'li'],
    ['לסוטו', 'ls'], ['מאוריטניה', 'mr'], ['מאוריציוס', 'mu'], ['מאלי', 'ml'],
    ['מדגסקר', 'mg'], ['מוזמביק', 'mz'], ['מולדובה', 'md'], ['מונגוליה', 'mn'],
    ['מונטנגרו', 'me'], ['מונקו', 'mc'], ['מזרח טימור', 'tl'], ['מיאנמר', 'mm'],
    ['מיקרונזיה', 'fm'], ['מלאווי', 'mw'], ['מלדיביים', 'mv'], ['מלזיה', 'my'],
    ['מלטה', 'mt'], ['מצרים', 'eg'], ['מקאו', 'mo'], ['מקסיקו', 'mx'],
    ['מרוקו', 'ma'], ['מרטיניק', 'mq'], ['נאורו', 'nr'], ['נורווגיה', 'no'],
    ['ניגריה', 'ng'], ['ניו זילנד', 'nz'], ['ניז\'ר', 'ne'], ['ניקרגואה', 'ni'],
    ['נמיביה', 'na'], ['נפאל', 'np'], ['סודאן', 'sd'], ['סוריה', 'sy'],
    ['סורינאם', 'sr'], ['סיישל', 'sc'], ['סיירה לאונה', 'sl'], ['סין', 'cn'],
    ['סינגפור', 'sg'], ['סלובניה', 'si'], ['סלובקיה', 'sk'], ['סמואה', 'ws'],
    ['סן מרינו', 'sm'], ['סנגל', 'sn'], ['סנט וינסנט', 'vc'], ['סנט לוסיה', 'lc'],
    ['סנט קיטס ונוויס', 'kn'], ['ספרד', 'es'], ['סרביה', 'rs'], ['סרי לנקה', 'lk'],
    ['עומאן', 'om'], ['עיראק', 'iq'], ['ערב הסעודית', 'sa'], ['פוארטו ריקו', 'pr'],
    ['פולין', 'pl'], ['פולינזיה הצרפתית', 'pf'], ['פורטוגל', 'pt'], ['פיג\'י', 'fj'],
    ['פינלנד', 'fi'], ['פלאו', 'pw'], ['פנמה', 'pa'], ['פפואה גינאה החדשה', 'pg'],
    ['פקיסטן', 'pk'], ['פרגוואי', 'py'], ['פרו', 'pe'], ['צ\'אד', 'td'],
    ['צ\'ילה', 'cl'], ['צ\'כיה', 'cz'], ['צפון מקדוניה', 'mk'], ['צפון קוריאה', 'kp'],
    ['צרפת', 'fr'], ['קובה', 'cu'], ['קולומביה', 'co'], ['קומורו', 'km'],
    ['קונגו', 'cg'], ['קונגו הדמוקרטית', 'cd'], ['קוסובו', 'xk'], ['קוסטה ריקה', 'cr'],
    ['קוראסאו', 'cw'], ['קזחסטן', 'kz'], ['קטאר', 'qa'], ['קירגיזסטן', 'kg'],
    ['קיריבטי', 'ki'], ['קלדוניה החדשה', 'nc'], ['קמבודיה', 'kh'], ['קמרון', 'cm'],
    ['קנדה', 'ca'], ['קניה', 'ke'], ['קפריסין', 'cy'], ['קרואטיה', 'hr'],
    ['ראוניון', 're'], ['רואנדה', 'rw'], ['רומניה', 'ro'], ['רוסיה', 'ru'],
    ['שוודיה', 'se'], ['שווייץ', 'ch'], ['תאילנד', 'th'], ['תוניסיה', 'tn'],
    ['תימן', 'ye'],
  ];

  // countries genuinely dangerous for Israelis (not mere passport bans — dual
  // citizens travel on their other passport). Kept in LIST so flags still
  // resolve anywhere (e.g. a stopover added by name), but never suggested.
  const RESTRICTED = new Set(['af', 'ir', 'iq', 'sy', 'lb', 'ye', 'ly', 'sd', 'so', 'kp']);

  const byName = new Map(LIST);
  // spellings people type (and older trips carry) that no geocoder returns. Resolved
  // but never suggested — they live outside LIST so the picker keeps offering exactly
  // one canonical name per country.
  for (const [alias, cc] of [['ארהב', 'us'], ['אנגליה', 'gb'], ['הממלכה המאוחדת', 'gb'], ['צכיה', 'cz'], ['וייטנם', 'vn']]) {
    byName.set(alias, cc);
  }
  // the same table with the punctuation taken out, so a lookup can miss the geresh in
  // either direction — "אלגיריה" typed plainly, or "ארה״ב" against a plain key
  const bare = (n) => n.replace(/["'׳״]/g, '');
  const byBareName = new Map([...byName].map(([n, cc]) => [bare(n), cc]));

  // guarded: the build pipeline requires this file in Node to resolve a trip's
  // countries, and there is no navigator there — an unguarded read would take the
  // whole server down at startup rather than degrade a flag
  const isMobile = typeof navigator !== 'undefined'
    && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  function flagEmoji(cc) {
    if (!cc || cc.length !== 2) return '';
    const A = 0x1F1E6;
    const up = cc.toUpperCase();
    return String.fromCodePoint(A + up.charCodeAt(0) - 65, A + up.charCodeAt(1) - 65);
  }

  // emoji on mobile, SVG image on desktop (Windows shows flag emoji as letters)
  function flagHtml(cc) {
    if (!cc) return '';
    if (isMobile) return `<span class="flag-emoji">${flagEmoji(cc)}</span>`;
    // no loading="lazy": flags are ≤1KB and appear mid-interaction — defer buys nothing
    return `<img class="flag-img" src="https://flagcdn.com/w80/${cc}.png" alt="">`;
  }

  const nameByCc = new Map(LIST.map(([name, cc]) => [cc, name]));

  // a point well inside each country's main land (the pole of inaccessibility of its
  // largest polygon, Natural Earth 1:50m). A whole country placed on a map goes here:
  // the geocoder's point for a country sits on its coast or, for a name with an
  // apostrophe ("צ'ילה"), is not found at all (Dec 16: Chile off at sea on the globe)
  const POINT = {ad:[42.54,1.52],ae:[23.51,54.56],ag:[17.08,-61.79],al:[40.66,20.07],am:[40.59,44.56],ao:[-13.12,17.78],ar:[-31.63,-64.13],at:[47.74,15.33],au:[-12.43,123.58],aw:[12.52,-69.98],az:[40.5,48.47],ba:[44.07,18.09],bb:[13.18,-59.56],bd:[24.3,89.73],be:[50.78,4.66],bf:[12.8,-0.95],bg:[42.51,25.2],bh:[26.04,50.54],bi:[-3.42,29.83],bj:[10.37,2.37],bm:[32.36,-64.7],bn:[4.45,114.5],bo:[-16.7,-64.68],br:[-12.66,-49.04],bs:[24.7,-78.04],bt:[27.48,89.92],bw:[-22.06,24.17],by:[53.78,28.44],bz:[16.97,-88.73],ca:[58.79,-119.04],cd:[-1.83,23.25],cf:[7.01,21.76],cg:[0.09,15.99],ch:[46.71,7.46],ci:[7.54,-5.51],cl:[-23.34,-69.08],cm:[4.51,12.45],cn:[32.46,109.47],co:[3.41,-73.28],cr:[10.09,-84.03],cu:[20.61,-76.47],cv:[15.08,-23.64],cw:[12.15,-68.93],cy:[34.91,32.65],cz:[49.79,14.3],de:[51.03,9.61],dj:[11.43,42.15],dk:[56.01,9.15],do:[19.08,-70.88],dz:[27.44,3.16],ec:[-1.2,-78.24],ee:[58.62,26.5],eg:[26.28,29.29],er:[16.03,38.05],es:[39.99,-3.46],et:[8.53,38.43],fi:[63.32,27.41],fj:[-16.51,-179.86],fm:[6.89,158.23],fo:[62.18,-6.95],fr:[46.68,2.46],ga:[-0.64,11.43],gb:[52.52,-1.3],gd:[12.12,-61.68],ge:[42.36,42.51],gh:[7.01,-1.2],gi:[36.14,-5.35],gl:[73.61,-42.67],gm:[13.65,-14.98],gn:[10.69,-10],gp:[16.25,-61.58],gq:[1.59,10.6],gr:[39.82,21.68],gt:[14.99,-90.48],gw:[12.11,-14.57],gy:[2.77,-58.67],hk:[22.46,114.13],hn:[14.74,-87.13],hr:[45.78,16.3],ht:[19.25,-72.27],hu:[47.2,20.34],id:[-0.93,114.21],ie:[53.12,-7.78],il:[30.91,34.84],in:[22.35,79.22],is:[64.65,-18.8],it:[45.12,10.88],jm:[18.17,-77.58],jo:[30.73,36.36],jp:[36.78,139.5],ke:[0.45,37.86],kg:[41.7,74.55],kh:[12.66,104.43],ki:[1.82,-157.37],km:[-11.69,43.33],kn:[17.36,-62.8],kr:[36.31,128.11],kw:[29.56,47.36],ky:[19.33,-81.26],kz:[48.49,68.86],la:[19.6,102.56],lc:[13.89,-60.97],li:[47.12,9.55],lk:[7.1,80.86],lr:[7.01,-10.19],ls:[-29.42,28.4],lt:[55.11,24.23],lu:[49.74,6.06],lv:[56.64,26.63],ma:[31.88,-6.49],mc:[43.75,7.41],md:[47.46,28.49],me:[42.78,19.09],mg:[-18.4,46.7],mh:[7.09,171.17],mk:[41.51,21.49],ml:[18.64,-2.04],mm:[21.63,95.93],mn:[46.05,104.86],mo:[22.22,113.51],mq:[14.64,-61.02],mr:[19.48,-9.75],mt:[35.9,14.43],mu:[-20.28,57.57],mv:[4.18,73.5],mw:[-13.38,33.75],mx:[23.47,-101.74],my:[2.44,113.71],mz:[-14.02,38.17],na:[-20.59,17.12],nc:[-21.05,165.08],ne:[17.63,10.44],ng:[9.36,7.24],ni:[12.57,-85.17],nl:[52.24,5.32],no:[61.52,9.94],np:[28.97,82.03],nr:[-0.52,166.93],nz:[-45.24,169.21],om:[22.08,57.35],pa:[8.35,-80.93],pe:[-12.98,-73.06],pf:[-17.63,-149.5],pg:[-5.53,143.03],ph:[16.98,121.37],pk:[27.77,67.3],pl:[51.91,20.42],pr:[18.22,-66.24],pt:[40.71,-7.77],pw:[7.54,134.58],py:[-21.64,-60.16],qa:[25.12,51.21],re:[-21.13,55.53],ro:[45.72,25.16],rs:[44.3,20.53],ru:[57.04,43.04],rw:[-1.91,29.7],sa:[23.45,45.02],sb:[-9.62,160.17],sc:[-4.66,55.48],se:[65.84,19],sg:[1.36,103.82],si:[46.06,14.9],sk:[48.74,18.76],sl:[8.67,-11.76],sm:[43.94,12.46],sn:[15.22,-14.92],sr:[4.16,-55.99],ss:[7.11,30.49],sv:[13.92,-89.28],sz:[-26.54,31.47],td:[17.29,19.43],tg:[8.86,1.05],th:[15.49,101.41],tj:[38.25,72.59],tl:[-8.88,125.55],tm:[39.84,58.65],tn:[35.31,9.55],to:[-21.14,-175.29],tr:[39.07,33.13],tt:[10.33,-61.25],tv:[-8.52,179.2],tw:[23.46,120.8],tz:[-5.56,34.06],ua:[49.6,32.39],ug:[2,33.03],us:[39.1,-98.15],uy:[-32.95,-56.04],uz:[41.46,64.06],va:[41.9,12.43],vc:[13.25,-61.2],ve:[7.2,-64.26],vn:[21.68,105.39],vu:[-15.38,166.95],ws:[-13.63,-172.44],xk:[42.58,20.9],za:[-30.22,23.33],zm:[-14.75,26.12],zw:[-19,29.95]};

  return {
    isMobile,
    flagEmoji,
    flagHtml,
    // the suggestible countries, in one place — destinations.js folds them into the
    // same fuzzy index as the cities, so a search sees countries and cities together
    all: () => LIST.filter(([, cc]) => !RESTRICTED.has(cc)).map(([name, cc]) => ({ name, cc })),
    isRestricted: (cc) => RESTRICTED.has(cc),
    nameByCc: (cc) => nameByCc.get(cc) || null,
    // [lat, lon] on land, or null
    pointByCc: (cc) => POINT[String(cc || '').toLowerCase()] || null,
    // names arrive from geocoders and from people, so the abbreviation punctuation
    // varies ("ארה\"ב", "ארה״ב", "ארהב") where the country is one and the same
    ccByName: (name) => {
      const raw = (name || '').trim();
      if (!raw) return null;
      return byName.get(raw) || byBareName.get(bare(raw)) || null;
    },
  };
})();

// the build pipeline needs the same Hebrew-name → country-code table to tell whether a
// stop landed in a country the traveller actually picked, and one table that everything
// reads beats a second copy that can disagree with this one
if (typeof module !== 'undefined' && module.exports) module.exports = COUNTRIES;
