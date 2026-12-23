/* Fictional group — Arden Ridge Outdoor Group. Every name and amount is invented.
   A small double-entry ledger: each month posts balanced journals, and every statement,
   note, ratio and check in the report is added up from those journals. Whole dollars, Dr + / Cr −. */
{
const mk = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = mk(20261223), nz = a => 1 + (R() - .5) * 2 * a;   // noise of ± a

/* ---------- months: Jul 2023 to Nov 2026, year ends 30 June ---------- */
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const N = 41, M = [];
for (let i = 0; i < N; i++) { const c = 6 + i, y = 2023 + Math.floor(c / 12), mo = c % 12; M.push({ i, y, mo, label: MON[mo] + ' ' + y, short: MON[mo], last: new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(), fy: 2024 + Math.floor(i / 12), p: i % 12 }); }

/* ---------- where a posting belongs ---------- */
const CO = [
  { e: 'Arden Ridge Manufacturing', s: 'Wholesale', r: 'Australia' }, { e: 'Arden Ridge Retail', s: 'Stores', r: 'Australia' },
  { e: 'Arden Ridge Retail', s: 'Online', r: 'Australia' }, { e: 'Arden Ridge New Zealand', s: 'Stores', r: 'New Zealand' },
  { e: 'Arden Ridge New Zealand', s: 'Online', r: 'New Zealand' }, { e: 'Trailcare Services (80%)', s: 'Services', r: 'Australia' },
  { e: 'Arden Ridge Holdings', s: 'Corporate', r: 'Australia' }];
const HQ = 6, SVC = 5;

/* ---------- chart of accounts: code | name | statement line | nature (expenses) ---------- */
const A = {};
const acc = (line, list) => list.forEach(([c, n, nat]) => A[c] = { c, n, line, nat });
acc('rev', [[4010, 'Sale of goods (at a point in time)'], [4020, 'Care plans and servicing (over time)'], [4090, 'Customer returns and rebates']]);
acc('cos', [[5010, 'Materials and finished goods', 'mat'], [5020, 'Production wages', 'emp'], [5030, 'Depreciation: plant', 'dep'], [5040, 'Inventory write-downs', 'mat'], [5050, 'Warranty costs', 'oth'], [5060, 'Service delivery wages', 'emp']]);
acc('ooi', [[4510, 'Government grants'], [4520, 'Gain on disposal of equipment']]);
acc('sell', [[6010, 'Store and sales wages', 'emp'], [6020, 'Depreciation: leased stores', 'dep'], [6030, 'Depreciation: store fit-outs', 'dep'], [6040, 'Marketing', 'mkt'], [6050, 'Delivery to customers', 'frt'], [6060, 'Payment processing fees', 'oth']]);
acc('rd', [[6210, 'Product development', 'emp']]);
acc('ga', [[6310, 'Head office salaries', 'emp'], [6320, 'Share-based payments', 'emp'], [6330, 'Technology and software', 'tec'], [6340, 'Professional fees', 'oth'], [6350, 'Insurance and occupancy', 'oth'], [6360, 'Amortisation of software and brands', 'dep'], [6370, 'Depreciation: buildings', 'dep']]);
acc('ecl', [[6410, 'Impairment losses on trade receivables', 'ecl']]);
acc('oox', [[6510, 'Restructuring costs', 'rst'], [6520, 'Impairment of store assets', 'imp'], [6530, 'Foreign exchange on trade balances', 'oth']]);
acc('assoc', [[7010, 'Share of profit of associate']]);
acc('intinc', [[7020, 'Interest on cash and deposits']]);
acc('intbor', [[7110, 'Interest on borrowings']]);
acc('intlea', [[7120, 'Interest on lease liabilities']]);
acc('unw', [[7130, 'Unwinding of discount on provisions']]);
acc('tax', [[8010, 'Current tax'], [8020, 'Deferred tax']]);
acc('ocirev', [[9010, 'Revaluation of land and buildings']]);
acc('ocirevt', [[9015, 'Tax on revaluation']]);
acc('ocifx', [[9020, 'Translation of New Zealand operation']]);
acc('ocihed', [[9030, 'Cash flow hedges: change in fair value']]);
acc('ocihedt', [[9035, 'Tax on cash flow hedges']]);
acc('cash', [[1000, 'Cash at bank and deposits']]);
acc('ar', [[1100, 'Trade receivables, gross'], [1110, 'Loss allowance']]);
acc('inv', [[1200, 'Raw materials and finished goods']]);
acc('oca', [[1300, 'Prepayments'], [1320, 'Forward exchange contracts (hedging)']]);
acc('ppe', [[1500, 'Land and buildings (revalued)'], [1510, 'Plant and fit-outs, at cost'], [1519, 'Plant and fit-outs, accumulated depreciation']]);
acc('rou', [[1600, 'Leased stores and warehouse']]);
acc('gw', [[1700, 'Goodwill']]);
acc('int', [[1710, 'Software and brands, at cost'], [1719, 'Software and brands, accumulated amortisation']]);
acc('aso', [[1800, 'Summit Lodge Holdings (30%)']]);
acc('ap', [[2000, 'Trade payables'], [2010, 'Accrued expenses']]);
acc('cl', [[2100, 'Care plans billed in advance'], [2110, 'Refund liabilities']]);
acc('ebc', [[2200, 'Annual leave and bonuses']]);
acc('txp', [[2300, 'Income tax payable']]);
acc('prc', [[2400, 'Warranty provision'], [2410, 'Restructuring provision']]);
acc('boc', [[2500, 'Term loan, due within 12 months']]);
acc('lec', [[2510, 'Leases, due within 12 months']]);
acc('bon', [[2600, 'Term loan, due after 12 months']]);
acc('len', [[2610, 'Leases, due after 12 months']]);
acc('prn', [[2700, 'Store make-good provision'], [2710, 'Long service leave']]);
acc('dtl', [[2800, 'Deferred tax, net']]);
acc('cap', [[3000, 'Ordinary shares']]);
acc('sbp', [[3130, 'Share-based payments reserve']]);
acc('re', [[3200, 'Retained earnings']]);
acc('nci', [[3300, 'Non-controlling interests']]);
acc('resb', [[3100, 'Revaluation reserve, opening'], [3110, 'Translation reserve, opening'], [3120, 'Hedging reserve, opening']]);

/* ---------- posting ---------- */
const J = [], bal = {}, agg = {};              // agg[account][month][combo]
let doc = 0;
const post = (m, day, type, text, co, lines) => {
  lines = lines.map(l => [l[0], Math.round(l[1]), l[2]]);
  let t = 0; for (let i = 0; i < lines.length - 1; i++) t += lines[i][1];
  lines[lines.length - 1][1] = -t;                                  // last line balances the journal
  lines = lines.filter(l => l[1] !== 0); if (!lines.length) return;
  const j = { no: 'JNL-' + String(++doc).padStart(5, '0'), m, day: m < 0 ? 30 : Math.min(day, M[m].last), type, text, co, lines };
  J.push(j);
  for (const [a, v] of lines) { bal[a] = (bal[a] || 0) + v; const g = agg[a] || (agg[a] = Array.from({ length: N + 1 }, () => new Float64Array(CO.length))); g[m + 1][co] += v; }
};
const B = a => bal[a] || 0;

/* opening balances at 30 June 2023 */
post(-1, 30, 'open', 'Opening balances at 30 June 2023', HQ, [[1000, 11.4e6], [1100, 6.9e6], [1110, -345e3], [1200, 30.2e6], [1300, 2.3e6], [1320, 420e3], [1500, 24e6], [1510, 38e6], [1519, -16e6], [1600, 25.2e6], [1700, 18.5e6], [1710, 11e6], [1719, -4.2e6], [1800, 6.2e6],
  [2000, -13e6], [2010, -2.4e6], [2100, -5.2e6], [2110, -310e3], [2200, -5.6e6], [2300, -900e3], [2400, -1.3e6], [2500, -3e6], [2510, -7e6], [2600, -31e6], [2610, -19.9e6], [2700, -1.9e6], [2710, -900e3], [2800, -3.6e6],
  [3000, -28e6], [3100, -5.2e6], [3110, -350e3], [3120, -294e3], [3130, -1.5e6], [3300, -1.9e6], [3200, 0]]);

/* ---------- drivers ---------- */
const SR = [.82,.80,.88,.96,1.22,1.62,1.14,.86,.90,1.02,.90,.88], SW = [.92,1.02,1.2,1.32,1.24,.86,.7,.82,.98,1,.96,.98], SS = [.94,.94,.98,1.04,1.08,1.06,1.04,.98,.98,1,.98,.98];
const BASE = [46e6, 62e6, 24e6, 17e6, 6e6, 13e6];
const GR = [[1, 1.03, .989, 1.05], [1, 1.022, 1.03, 1.062], [1, 1.18, 1.37, 1.56], [1, 1.05, 1.03, 1.075], [1, 1.12, 1.23, 1.34], [1, 1.14, 1.345, 1.56]];
const REV = []; for (let i = 0; i < N + 6; i++) { const y = Math.min(3, Math.floor(i / 12)), p = i % 12; REV.push(BASE.map((b, c) => b * GR[c][y] / 12 * (c === 0 ? SW : c === 5 ? SS : SR)[p] * nz(.025))); }
const CR = [.555, .468, .487, .487, .497], CADJ = [0, .002, .017, .006], INFL = [1, 1.035, 1.072, 1.105];
const cogsOf = i => { const y = Math.min(3, Math.floor(i / 12)); let t = 0; for (let c = 0; c < 5; c++) t += REV[i][c] * (CR[c] + CADJ[y]); return t; };
const WAGES = [1.7e6, 9.8e6, 1.5e6, 2.9e6, .3e6, .9e6], FX = [], HED = [];
let prevPur = 6e6;

for (let i = 0; i < N; i++) {
  const { p, fy } = M[i], y = fy - 2024, inf = INFL[y] / 12, E = M[i].last;
  let opex = 0;
  const pay = (d, a, t, c, v) => { opex += v; post(i, d, 'exp', t, c, [[a, v], [2000, 0]]); };
  const wage = (a, t, c, v) => post(i, 15, 'pay', t, c, [[a, v], [2200, -v * .075], [1000, 0, 'emp']]);

  /* revenue and returns */
  post(i, E, 'rev', 'Wholesale invoices for the month', 0, [[1100, REV[i][0]], [4010, 0]]);
  [1, 2, 3, 4].forEach(c => post(i, E, 'rev', (CO[c].s === 'Stores' ? 'Store' : 'Online') + ' sales banked', c, [[1000, REV[i][c], 'cust'], [4010, 0]]));
  post(i, 3, 'bill', 'Care plans billed in advance', SVC, [[1000, REV[i][5] * (1.035 + (p === 4 || p === 5 ? .16 : p > 6 ? -.045 : 0)) * nz(.01), 'cust'], [2100, 0]]);
  post(i, E, 'rev', 'Care plan and servicing revenue earned', SVC, [[2100, REV[i][5]], [4020, 0]]);
  post(i, 20, 'refund', 'Refunds paid to customers', 1, [[2110, -B(2110)], [1000, 0, 'cust']]);
  for (let c = 0; c < 5; c++) post(i, E, 'ret', 'Expected returns and rebates', c, [[4090, REV[i][c] * [.012, .018, .046, .018, .046][c]], [2110, 0]]);

  /* cost of goods, purchases */
  for (let c = 0; c < 5; c++) post(i, E, 'cogs', 'Cost of goods sold', c, [[5010, REV[i][c] * (CR[c] + CADJ[y]) * nz(.006)], [1200, 0]]);
  const wd = { 11: 420e3, 23: 390e3, 32: 460e3, 35: 880e3 }[i] || 45e3; post(i, E, 'wd', 'Write-down to net realisable value', 1, [[5040, wd * nz(.1)], [1200, 0]]);
  const ahead = (cogsOf(i + 1) + cogsOf(i + 2) + cogsOf(i + 3) + cogsOf(i + 4)) / 4;
  const pur = Math.max(1.5e6, [4.75, 4.65, 5.15, 4.75][y] * ahead * .5 + 15e6 * [1, 1.03, 1.2, 1.12][y] - B(1200));
  post(i, 12, 'pur', 'Stock received from suppliers', 0, [[1200, pur], [2000, 0]]);

  /* people */
  wage(5020, 'Production payroll', 0, 5.4e6 * inf * nz(.015)); wage(5060, 'Service technicians payroll', SVC, REV[i][5] * .515);
  WAGES.forEach((w, c) => wage(6010, 'Store and sales payroll', c, w * inf * (c === 5 ? GR[5][y] : 1) * (c && c < 5 ? .82 + .18 * SR[p] : 1) * (y === 3 && c === 1 ? .93 : 1) * nz(.01)));
  wage(6310, 'Head office payroll', HQ, 11.3e6 * inf * (y === 3 ? .95 : 1) * nz(.01)); wage(6210, 'Product development team', 0, 2.2e6 * inf * nz(.03));
  post(i, 24, 'leave', 'Leave taken and bonuses paid', HQ, [[2200, (p === 2 ? 1.3e6 : p === 5 ? 520e3 : p === 6 ? 460e3 : 105e3) * INFL[y] * (.98 + .05 * y)], [1000, 0, 'emp']]);
  post(i, E, 'lsl', 'Long service leave accrued', HQ, [[6310, 11e3], [2710, 0]]);
  post(i, E, 'sbp', 'Employee share plan expense', HQ, [[6320, (72 + 5 * y) * 1e3], [3130, 0]]);
  if (p === 1) post(i, 28, 'vest', 'Share plan vesting', HQ, [[3130, [520, 560, 610, 640][y] * 1e3], [3000, 0]]);

  /* other operating costs */
  [.012, .02, .06, .02, .06, .025].forEach((k, c) => pay(18, 6040, 'Marketing', c, REV[i][c] * k * nz(.06)));
  [[0, .03], [2, .088], [4, .092]].forEach(([c, k]) => pay(22, 6050, 'Carrier charges', c, REV[i][c] * (k + (y === 2 ? .004 : 0)) * nz(.03)));
  [1, 2, 3, 4].forEach(c => pay(E, 6060, 'Card and payment fees', c, REV[i][c] * .011));
  pay(9, 6330, 'Software subscriptions and support', HQ, 2.6e6 * Math.pow(1.09, y) / 12 * nz(.05)); pay(16, 6340, 'Audit, tax and legal fees', HQ, 1.5e6 * inf * (p === 1 ? 2.2 : .89) * nz(.08)); pay(2, 6350, 'Insurance and office costs', HQ, 1.9e6 * inf * nz(.02));
  for (let c = 0; c < 5; c++) post(i, E, 'war', 'Warranty provided on sales', c, [[5050, REV[i][c] * .0062], [2400, 0]]);
  post(i, 21, 'waru', 'Warranty claims settled', 0, [[2400, .0060 * (REV[i][0] + REV[i][1] + REV[i][2] + REV[i][3] + REV[i][4]) * nz(.12)], [1000, 0, 'sup']]);
  if (p % 3 === 0) post(i, 14, 'grant', 'Manufacturing grant received', 0, [[1000, 78e3, 'cust'], [4510, 0]]);
  post(i, 1, 'prep', 'Movement in prepayments', HQ, [[1300, (p === 0 ? 660e3 : -58e3) * nz(.04)], [1000, 0, 'sup']]);
  const fxl = Math.round((R() - .48) * 90e3); post(i, E, 'fxl', 'Foreign currency payables remeasured', 0, [[6530, fxl], [2000, 0]]);

  /* receivables and expected credit losses */
  const dso = [1.33, 1.38, 1.62, 1.5][y] * (p === 11 ? 1.03 : 1), tgt = REV[i][0] * Math.min(1, dso) + (i ? REV[i - 1][0] : 3.6e6) * Math.max(0, dso - 1) * 1.6;
  const wo = (p % 3 === 2 ? [58, 66, 124, 88][y] : 0) * 1e3; post(i, 27, 'wo', 'Uncollectable accounts written off', 0, [[1110, wo], [1100, 0]]);
  post(i, 25, 'coll', 'Wholesale customers paid', 0, [[1000, B(1100) - tgt, 'cust'], [1100, 0]]);
  post(i, E, 'ecl', 'Expected credit loss allowance updated', 0, [[6410, B(1100) * [.05, .053, .074, .066][y] + B(1110)], [1110, 0]]);

  /* suppliers paid */
  post(i, 28, 'supp', 'Supplier payment runs', HQ, [[2000, -(B(2000) + pur * 1.05 + prevPur * .5 + opex * 1.2)], [1000, 0, 'sup']]); prevPur = pur;

  /* property, leases, intangibles */
  post(i, E, 'dep', 'Depreciation of plant', 0, [[5030, (198 + 8 * y) * 1e3], [1519, 0]]);
  post(i, E, 'dep', 'Depreciation of store fit-outs', 1, [[6030, (176 + 7 * y - (i > 32 ? 14 : 0)) * 1e3], [1519, 0]]); post(i, E, 'dep', 'Depreciation of store fit-outs', 3, [[6030, 43e3], [1519, 0]]);
  post(i, E, 'dep', 'Depreciation of buildings', HQ, [[6370, 41e3], [1500, 0]]);
  post(i, E, 'dep', 'Depreciation of leased stores', 1, [[6020, (548 + 14 * y - (i > 32 ? 52 : 0)) * 1e3], [1600, 0]]); post(i, E, 'dep', 'Depreciation of leased stores', 3, [[6020, (142 + 3 * y) * 1e3], [1600, 0]]);
  post(i, E, 'dep', 'Amortisation of software and brands', HQ, [[6360, (142 + 11 * y) * 1e3], [1719, 0]]);
  post(i, 19, 'capex', 'Equipment and fit-outs purchased', p % 2 ? 1 : 0, [[1510, ([355, 420, 560, 380][y] + (i === 26 || i === 27 ? 1500 : 0)) * 1e3 * nz(.25)], [1000, 0, 'ppe']]);
  post(i, 19, 'capex', 'Software developed and purchased', HQ, [[1710, [150, 175, 190, 170][y] * 1e3 * nz(.2)], [1000, 0, 'intg']]);
  if (i === 20) post(i, 17, 'disp', 'Old cutting line sold', 0, [[1000, 380e3, 'disp'], [1519, 700e3], [1510, -900e3], [4520, 0]]);
  const nl = { 2: 3.1e6, 7: 2.4e6, 11: 2.6e6, 14: 3.4e6, 19: 2.2e6, 22: 2.9e6, 26: 4.2e6, 31: 1.8e6, 34: 1.6e6, 37: 3.3e6, 40: 1.2e6 }[i]; if (nl) post(i, 1, 'lease', 'Store leases signed or renewed', i % 4 ? 1 : 3, [[1600, nl], [2610, 0]]);
  const ll = -(B(2510) + B(2610)); post(i, E, 'lint', 'Interest on lease liabilities', 1, [[7120, ll * .054 / 12], [2510, 0]]);
  post(i, 1, 'lpay', 'Store rent paid: interest portion', 1, [[2510, ll * .054 / 12], [1000, 0, 'int']]); post(i, 1, 'lpay', 'Store rent paid: principal portion', 1, [[2510, (596 + 17 * y) * 1e3], [1000, 0, 'lease']]);
  post(i, E, 'recl', 'Leases due within 12 months reclassified', HQ, [[2610, B(2510) - (B(2510) + B(2610)) * .27], [2510, 0]]);

  /* funding */
  const debt = -(B(2500) + B(2600)); post(i, E, 'bint', 'Term loan interest paid', HQ, [[7110, debt * [.063, .061, .057, .054][y] / 12], [1000, 0, 'int']]);
  if (i === 25) post(i, 5, 'draw', 'Term loan drawn for warehouse fit-out and stock', HQ, [[1000, 7e6, 'draw'], [2600, 0]]);
  if (p % 3 === 2) { post(i, E, 'repay', 'Term loan instalment', HQ, [[2500, 750e3 + (y > 1 ? 250e3 : 0)], [1000, 0, 'repay']]); post(i, E, 'recl', 'Loan due within 12 months reclassified', HQ, [[2600, B(2500) + (i >= 25 ? 4e6 : 3e6)], [2500, 0]]); }
  post(i, E, 'iinc', 'Interest received on deposits', HQ, [[1000, Math.max(0, B(1000)) * .031 / 12, 'iinc'], [7020, 0]]);
  post(i, E, 'aso', 'Share of associate profit', HQ, [[1800, (62 + 6 * y) * 1e3 * nz(.15)], [7010, 0]]); if (p === 5) post(i, 12, 'asod', 'Dividend from associate', HQ, [[1000, [380, 420, 450, 0][y] * 1e3, 'adiv'], [1800, 0]]);
  post(i, E, 'unw', 'Make-good provision unwound', 1, [[7130, -B(2700) * .046 / 12], [2700, 0]]);
  if (p === 3) post(i, 10, 'div', 'Final dividend to shareholders', HQ, [[3200, [3000, 3300, 3600, 2400][y] * 1e3], [1000, 0, 'div']]);
  if (p === 4) post(i, 14, 'ndiv', 'Dividend to minority shareholders of Trailcare', SVC, [[3300, [150, 170, 190, 200][y] * 1e3], [1000, 0, 'ndiv']]);

  /* one-off: store restructure, March 2026 */
  if (i === 32) { post(i, 20, 'rst', 'Restructuring plan announced: six stores to close', 1, [[6510, 3.4e6], [2410, 0]]); post(i, E, 'imp', 'Closing stores written down to recoverable amount', 1, [[6520, 1.25e6], [1600, -800e3], [1519, 0]]); }
  if (i > 32) { const v = [0, 700, 620, 560, 520, 380, 240, 160, 80][i - 32]; post(i, 26, 'rstp', 'Redundancy and exit payments', 1, [[2410, v * 1e3], [1000, 0, 'emp']]); }

  /* other comprehensive income */
  if (p === 11 && [0, 1.8e6, .9e6][y]) { const v = [0, 1.8e6, .9e6][y]; post(i, E, 'oci', 'Land and buildings revalued by external valuer', HQ, [[1500, v], [9010, 0]]); post(i, E, 'oci', 'Deferred tax on revaluation', HQ, [[9015, v * .3], [2800, 0]]); }
  const fx = [.0012, -.0009, -.0021, .0016][y] + (R() - .5) * .012; post(i, E, 'fx', 'New Zealand balances translated at closing rate', 3, [[1000, 1.3e6 * fx, 'fx'], [1200, 5.4e6 * fx], [1510, 2.4e6 * fx], [1700, 4.6e6 * fx], [2000, -1.9e6 * fx], [9020, 0]]);
  const hv = (R() - .5) * 230e3 + (y === 2 ? -9e3 : 7e3), hv2 = B(1320) + hv < 60e3 ? Math.abs(hv) : hv; post(i, E, 'oci', 'Forward contracts to fair value', HQ, [[1320, hv2], [9030, 0]]); post(i, E, 'oci', 'Deferred tax on hedges', HQ, [[9035, hv2 * .3], [2800, 0]]);

  /* income tax by entity: 30%, New Zealand 28%; associate profit and share plan are not taxed */
  const pbt = c => { let t = 0; for (const a in A) if (+a >= 4000 && +a < 8000 && agg[a] && +a !== 7010 && +a !== 6320) t -= agg[a][i + 1][c]; return t; };
  const df = Math.round(.3 * ([5, 4, -6, 9][y] * 1e3 * nz(.6)) + (i === 32 ? -1.02e6 : 0) + (i > 32 ? .3 * [0, 700, 620, 560, 520, 380, 240, 160, 80][i - 32] * 1e3 : 0) * 1);
  post(i, E, 'dtx', 'Deferred tax movement', HQ, [[8020, df], [2800, 0]]);
  for (let c = 0; c < 7; c++) post(i, E, 'tax', 'Income tax for the month', c, [[8010, pbt(c) * (c === 3 || c === 4 ? .28 : .3) - (c === HQ ? df : 0)], [2300, 0]]);
  if (p % 3 === 0) post(i, 21, 'taxp', 'Tax instalment paid', HQ, [[2300, Math.max(0, -B(2300) * .86)], [1000, 0, 'tax']]);
}

/* ---------- reading the ledger ---------- */
const LINES = {}; for (const a in A) (LINES[A[a].line] || (LINES[A[a].line] = [])).push(+a);
/* flow: sum of postings from month i0 to i1 inclusive; co = allowed combos or null */
const flowA = (a, i0, i1, co) => { const g = agg[a]; if (!g) return 0; let t = 0; for (let i = i0; i <= i1; i++) for (let c = 0; c < CO.length; c++) if (!co || co.has(c)) t += g[i + 1][c]; return t; };
const balA = (a, i) => flowA(a, -1, i, null);
const accs = l => LINES[l] || [];
const flow = (l, i0, i1, co) => -accs(l).reduce((t, a) => t + flowA(a, i0, i1, co), 0);      // income +, expense −
const PLL = ['rev','cos','ooi','sell','rd','ga','ecl','oox','assoc','intinc','intbor','intlea','unw','tax'], OPL = PLL.slice(0, 8), OCI = ['ocirev','ocirevt','ocifx','ocihed','ocihedt'];
const plsum = (ls, i0, i1, co) => ls.reduce((t, l) => t + flow(l, i0, i1, co), 0);
const nciP = (i0, i1) => Math.round(.2 * plsum(PLL, i0, i1, new Set([SVC])));
/* equity components at a month end: opening + profit + OCI − dividends, from the journals */
const eq = i => {
  let nci = -balA(3300, i); for (let k = 0; k <= i; k++) nci += nciP(k, k);
  let re = -balA(3200, i) + plsum(PLL, 0, i, null); for (let k = 0; k <= i; k++) re -= nciP(k, k);
  const o = l => plsum(l, 0, i, null);
  const res = -balA(3100, i) - balA(3110, i) - balA(3120, i) - balA(3130, i) + o(OCI);
  return { cap: -balA(3000, i), res, re, nci, rr: -balA(3100, i) + o(['ocirev', 'ocirevt']), tr: -balA(3110, i) + o(['ocifx']), hr: -balA(3120, i) + o(['ocihed', 'ocihedt']), sr: -balA(3130, i) };
};
const cashBy = (i0, i1) => { const o = {}; for (const j of J) if (j.m >= i0 && j.m <= i1) for (const l of j.lines) if (l[0] === 1000) o[l[2]] = (o[l[2]] || 0) + l[1]; return o; };
/* movement in accounts, leaving out journals that are not operating (translation, unwinding) */
const wcMove = (as, i0, i1) => { let t = 0; const s = new Set(as); for (const j of J) if (j.m >= i0 && j.m <= i1 && j.type !== 'fx' && j.type !== 'unw') for (const l of j.lines) if (s.has(l[0])) t -= l[1]; return t; };
const moveBy = (as, i0, i1) => { const o = {}, s = new Set(as); for (const j of J) if (j.m >= i0 && j.m <= i1) for (const l of j.lines) if (s.has(l[0])) o[j.type] = (o[j.type] || 0) + l[1]; return o; };
const SHARES = { 2024: [24000000, 24420000], 2025: [24150000, 24610000], 2026: [24300000, 24790000], 2027: [24450000, 24960000] };
window.FSD = { M, N, CO, A, J, LINES, PLL, OPL, OCI, SHARES, accs, flowA, balA, flow, plsum, nciP, eq, cashBy, wcMove, moveBy, SVC, HQ };
}
