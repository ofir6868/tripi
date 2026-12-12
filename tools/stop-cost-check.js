// lib/stop-cost.js with a fixed rate table: the model's local price becomes the trip's
// currency, a unit mistake becomes no price, and nothing here touches the network.
const path = require('path');
const fxPath = require.resolve(path.join(__dirname, '../lib/fx'));
// shekels per one unit of each currency, made up but in the right order of magnitude
const ILS_PER = { ILS: 1, KRW: 0.0026, JPY: 0.024, EUR: 3.9, USD: 3.6 };
let calls = 0;
require.cache[fxPath] = {
  id: fxPath, filename: fxPath, loaded: true,
  exports: {
    rate: async (from, to) => {
      calls++;
      if (!ILS_PER[from] || !ILS_PER[to]) throw new Error('no rate');
      return { rate: ILS_PER[from] / ILS_PER[to] };
    },
  },
};
const { convertCosts } = require('../lib/stop-cost');

let failed = 0;
const eq = (name, got, want) => {
  const ok = got === want;
  if (!ok) failed++;
  console.log(`${ok ? '✓' : '✗'} ${name}: ${got}${ok ? '' : ` (expected ${want})`}`);
};

(async () => {
  const seoul = [
    { title: 'lunch', category: 'אוכל', cost: 35000, cost_currency: 'KRW' },
    { title: 'park', category: 'אטרקציה', cost: 65000, cost_currency: 'krw' },
    { title: 'free', category: 'נוף', cost: null, cost_currency: null },
    { title: 'shekels', category: 'אוכל', cost: 120, cost_currency: 'ILS' },
    { title: 'no currency', category: 'אוכל', cost: 90 },
    { title: 'unit slip', category: 'אוכל', cost: 35000 },
    { title: 'flight', category: 'נסיעה', cost: 45000, cost_currency: 'JPY' },
    { title: 'unknown', category: 'אוכל', cost: 10, cost_currency: 'XXX' },
  ];
  await convertCosts(seoul, 'ILS');
  eq('35,000 won lunch in shekels', seoul[0].cost, 91);
  eq('65,000 won park in shekels', seoul[1].cost, 169);
  eq('a free stop stays free', seoul[2].cost, null);
  eq('a shekel price stays', seoul[3].cost, 120);
  eq('no currency = the trip\'s', seoul[4].cost, 90);
  eq('₪35,000 lunch is a unit slip, dropped', seoul[5].cost, null);
  eq('45,000 yen flight in shekels', seoul[6].cost, 1080);
  eq('a currency we can\'t read is no price', seoul[7].cost, null);
  eq('cost_currency is gone after', seoul.some((it) => 'cost_currency' in it), false);
  eq('one rate per currency pair', calls <= 3, true);

  const usdTrip = [{ category: 'אוכל', cost: 100, cost_currency: 'EUR' }];
  await convertCosts(usdTrip, 'USD');
  eq('euros into a dollar trip', usdTrip[0].cost, 108);

  console.log(failed ? `${failed} wrong` : 'stop costs: all right');
  process.exit(failed ? 1 : 0);
})();
