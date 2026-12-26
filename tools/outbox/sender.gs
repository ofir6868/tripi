/**
 * שולח המיילים של TripMaker. רץ בחשבון גוגל שלך ושולח מה-Gmail שלך רק מיילים שאישרת.
 *
 * להתקנה: בוחרים למעלה install ולוחצים Run. פעם אחת.
 * לעצירה: בוחרים stop ולוחצים Run.
 *
 * ההרשאה היא לשליחה בלבד. הסקריפט לא יכול לקרוא את המיילים שלך.
 */
const SITE = 'https://tripmaker.co.il';
const CODE = '__CODE__'; // עובד פעם אחת, ליום אחד
const MOST_IN_A_DAY = 10; // גבול עליון כאן, גם אם באתר יגידו אחרת

function install() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('key')) {
    const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    const paired = ask('pair', key, { code: CODE });
    if (!paired) throw new Error('הקוד כבר נוצל או פג. בקש מקלוד קוד חדש.');
    props.setProperties({ key: key, mailbox: paired.mailbox, name: paired.name || '' });
  }
  const me = Session.getEffectiveUser().getEmail();
  if (me.toLowerCase() !== props.getProperty('mailbox').toLowerCase()) {
    throw new Error('זה חשבון ' + me + '. צריך להתקין מהחשבון ' + props.getProperty('mailbox') + '.');
  }
  clearClock();
  ScriptApp.newTrigger('run').timeBased().everyMinutes(30).create();
  const n = work();
  console.log(n ? 'מותקן. נשלח עכשיו מייל: ' + n : 'מותקן. אין כרגע מה לשלוח.');
}

function stop() {
  clearClock();
  console.log('נעצר. שום מייל לא יישלח עד שתריץ שוב את install.');
}

// The clock. Mornings every half hour, afternoons every hour, nothing at night: each
// question wakes a database that is free only up to a point.
function run() {
  const now = new Date();
  const hour = Number(Utilities.formatDate(now, 'Asia/Jerusalem', 'H'));
  if (hour < 8 || hour >= 21) return;
  if (hour >= 13 && Number(Utilities.formatDate(now, 'Asia/Jerusalem', 'm')) >= 30) return;
  work();
}

function work() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return 0;
  try {
    const props = PropertiesService.getScriptProperties();
    const key = props.getProperty('key');
    if (!key) return 0;
    tellLeftovers(props, key);
    let sent = 0;
    for (let i = 0; i < 3; i++) {
      const today = 'day:' + Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyy-MM-dd');
      const already = Number(props.getProperty(today) || 0);
      if (already >= MOST_IN_A_DAY) break;
      const next = ask('next', key, {});
      const mail = next && next.mail;
      if (!mail) break;
      const mark = 'letter:' + mail.id;
      if (props.getProperty(mark)) break; // handed to us once before: never twice
      if (already === 0) forgetOldDays(props);
      props.setProperty(mark, 'trying');
      props.setProperty(today, String(already + 1));
      let outcome;
      try {
        const options = { htmlBody: asHtml(mail.body) };
        if (props.getProperty('name')) options.name = props.getProperty('name');
        MailApp.sendEmail(mail.to, mail.subject, mail.body, options);
        outcome = { id: mail.id, ok: true };
        sent++;
      } catch (err) {
        outcome = { id: mail.id, ok: false, error: String(err && err.message || err) };
      }
      props.setProperty(mark, JSON.stringify(outcome));
      if (ask('report', key, outcome)) props.setProperty(mark, 'told');
      if (i < 2) Utilities.sleep(20000);
    }
    return sent;
  } finally {
    lock.releaseLock();
  }
}

// An outcome the site did not hear about last time (it was down, the line dropped)
function tellLeftovers(props, key) {
  const all = props.getProperties();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('letter:') === 0 && all[k].charAt(0) === '{' && ask('report', key, JSON.parse(all[k]))) props.setProperty(k, 'told');
  });
}

function forgetOldDays(props) {
  props.getKeys().forEach(function (k) { if (k.indexOf('day:') === 0) props.deleteProperty(k); });
}

function clearClock() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
}

// null when the site is away or refuses us: the next round asks again
function ask(what, key, body) {
  try {
    const res = UrlFetchApp.fetch(SITE + '/api/outbox/' + what, {
      method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
      headers: { Authorization: 'Bearer ' + key }, muteHttpExceptions: true, followRedirects: false,
    });
    if (res.getResponseCode() !== 200) { console.log(what + ': ' + res.getResponseCode()); return null; }
    return JSON.parse(res.getContentText());
  } catch (err) {
    console.log(what + ': ' + err);
    return null;
  }
}

// The approved words, right to left, with every address linked to itself and nowhere else
function asHtml(text) {
  const safe = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  const address = /(?:https?:\/\/|(?<![@.\w-])tripmaker\.co\.il\b)[A-Za-z0-9\-._~:\/?#@!$&'*+,;=%]*/g;
  let out = '', from = 0, m;
  while ((m = address.exec(text))) {
    const url = m[0].replace(/[.,;:!?']+$/, '');
    out += safe(text.slice(from, m.index)) + '<a href="' + safe(/^http/.test(url) ? url : 'https://' + url) + '" dir="ltr">' + safe(url) + '</a>';
    from = m.index + url.length;
    address.lastIndex = from;
  }
  out += safe(text.slice(from));
  const rtl = /[\u0590-\u05FF]/.test(text);
  return '<div dir="' + (rtl ? 'rtl' : 'ltr') + '">' + out.replace(/\r?\n/g, '<br>') + '</div>';
}
