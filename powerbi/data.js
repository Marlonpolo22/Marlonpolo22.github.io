/* Fictional data generator — Northwind Housing Group.
   Every name, account and amount is invented. Shapes, rules and volumes follow the real reports. */
{
const mk = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let R = mk(20261211);
const rnd = () => R(), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)], chance = p => R() < p;
const r2 = v => Math.round(v * 100) / 100;
const hash = (a, b) => { let h = 2166136261 ^ a; h = Math.imul(h ^ b, 16777619); h ^= h >>> 13; h = Math.imul(h, 2246822507); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

/* ---------- dates as day numbers (UTC, no DST) ---------- */
const dn = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5;
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ymd = n => { const d = new Date(n * 864e5); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
const wday = n => (n + 4) % 7;               // 0 Sun … 6 Sat
const isWD = n => { const w = wday(n); return w > 0 && w < 6; };
const mkey = n => { const [y, m] = ymd(n); return y + '-' + String(m).padStart(2, '0'); };
const mlabel = k => MON[+k.slice(5) - 1] + ' ' + k.slice(0, 4);
const mEnd = k => { const y = +k.slice(0, 4), m = +k.slice(5); return dn(y, m + 1, 1) - 1; };
const mStart = k => dn(+k.slice(0, 4), +k.slice(5), 1);
const months = (from, n) => { const out = []; let y = +from.slice(0, 4), m = +from.slice(5); for (let i = 0; i < n; i++) { out.push(y + '-' + String(m).padStart(2, '0')); m++; if (m > 12) { m = 1; y++; } } return out; };
const wdBack = (n, k) => { while (k > 0) { n--; if (isWD(n)) k--; } return n; };
const wdBetween = (a, b) => { let c = 0; for (let n = a + 1; n <= b; n++) if (isWD(n)) c++; return c; };
const randWD = k => { const s = mStart(k), e = mEnd(k); let n; do { n = ri(s, e); } while (!isWD(n)); return n; };
const prevFri = n => { while (wday(n) !== 5) n--; return n; };

/* ---------- people & places (invented) ---------- */
const FIRST = ['Aaliyah','Ben','Chloe','Daniel','Ella','Farid','Grace','Hamish','Isla','Jack','Kiara','Liam','Mia','Noah','Olivia','Priya','Quinn','Ruby','Sam','Tahlia','Umar','Violet','Will','Xavier','Yasmin','Zoe','Arjun','Bella','Callum','Dylan','Eve','Finn','Georgia','Harper','Ivy','Jasper','Kai','Lola','Mason','Nina','Oscar','Pia','Riley','Sienna','Toby','Uma','Vince','Wren','Zara','Leo'];
const LAST = ['Abbott','Barker','Castillo','Dawson','Ellery','Finch','Gallo','Hartley','Ivanov','Jansen','Kowalski','Lindqvist','Moreau','Nakamura','Okafor','Petrov','Quill','Rossi','Sandoval','Tran','Underwood','Vargas','Whitlock','Xu','Yates','Zeller','Ashby','Brennan','Corrigan','Delacroix','Eastman','Fairley','Gunn','Holloway','Iqbal','Jarrah','Kemp','Larkin','Marsh','Nguyen','Ortega','Pryce','Ramsay','Sato','Tolland','Vance','Walsh','Young','Ziegler','Bishop'];
const person = () => pick(FIRST) + ' ' + pick(LAST);

const ENT = [['NHL','Northwind Housing Ltd','NSW'],['NHV','Northwind Housing Victoria Ltd','VIC'],['NHQ','Northwind Housing Queensland Ltd','QLD'],['NHT','Northwind Housing Tasmania Ltd','TAS'],['NHS','Northwind Housing SA Ltd','SA'],['NHW','Northwind Housing WA Ltd','WA'],['NHN','Northwind Homes NSW Ltd','NSW'],['NHA','Northwind Housing ACT Ltd','ACT'],['NNT','Northwind Housing NT Ltd','NT'],['NIV','Northwind Investments Pty Ltd','NSW'],['NPT','Northwind Property Trust','VIC'],['NFD','Northwind Foundation Ltd','NSW'],['NDS','Northwind Disability Services Ltd','QLD'],['NCS','Northwind Community Services Ltd','VIC'],['NAH','Northwind Affordable Homes Ltd','QLD'],['NSD','Northwind Social Developments Pty Ltd','NSW'],['NRT','Northwind Rental Trust','WA'],['NSL','Northwind Student Living Ltd','VIC'],['NSN','Northwind Seniors Living Ltd','SA'],['NCF','Northwind Capital Fund Pty Ltd','NSW']].map(([code, name, state]) => ({ code, name, state }));
const ENAME = Object.fromEntries(ENT.map(e => [e.code, e.name]));

/* =====================================================================
   1. BANK RECONCILIATION — 20 entities, 65 bank accounts, 12 month-ends
   ===================================================================== */
const BANKS = ['Southern Cross Bank', 'Coral Coast Bank', 'Meridian Mutual', 'Kestrel Credit Union'];
const ATYPE = { 'Operating': [300e3, 3.2e6, 'Daily', .95], 'Rent Trust': [150e3, 1.8e6, 'Daily', .9], 'Payroll': [40e3, 450e3, 'Weekly', .35], 'Bond Trust': [80e3, 900e3, 'Weekly', .45], 'Maintenance': [20e3, 300e3, 'Weekly', .55], 'Grants': [50e3, 1.2e6, 'Monthly', .2], 'Term Deposit': [500e3, 4.5e6, 'Monthly', .06], 'Investment': [200e3, 2.5e6, 'Monthly', .12] };
const COUNTS = [6,5,5,4,4,4,4,3,3,3,3,3,3,3,3,2,2,2,2,1];
const BM = months('2025-12', 12);
const STATUS = { 0: ['No activity', '#8A94A6', 'Dormant'], 1: ['Current', '#0CA30C', 'On track'], 2: ['Due', '#FAB219', 'Watch'], 3: ['In progress', '#FAB219', 'Watch'], 4: ['Late', '#EC835A', 'Needs attention'], 5: ['Critical', '#D03B3B', 'Needs attention'], 6: ['Never reconciled', '#D03B3B', 'Needs attention'] };
const accts = [];
let aid = 0;
ENT.forEach((e, ei) => {
  const types = ['Operating', 'Rent Trust', 'Payroll', 'Bond Trust', 'Maintenance', 'Grants', 'Term Deposit', 'Investment'];
  const mine = ['Operating'];
  const pool = types.slice(1).sort(() => rnd() - .5);
  while (mine.length < COUNTS[ei]) mine.push(pool.pop());
  const bank = pick(BANKS);
  mine.forEach((t, k) => {
    const [lo, hi, freq, mv] = ATYPE[t];
    const disc = aid === 7 || aid === 41 ? 'never' : [12, 33, 52, 60].includes(aid) ? 'dormant' : pick(['good','good','good','good','good','good','ok','ok','ok','poor','poor']);
    const no = String(ri(1000, 9999));
    const a = { id: aid++, ent: e.code, bank: k === 0 ? bank : (chance(.7) ? bank : pick(BANKS)), type: t, acct: t + ' ••' + no, freq, mv: disc === 'dormant' ? 0 : mv, disc,
      activity: disc === 'dormant' ? 'Dormant' : 'Active', bal: [], inf: [], out: [], st: [] };
    a.ca = e.code + ' · ' + a.acct;
    let b = disc === 'dormant' ? ri(2e3, 40e3) : (lo + rnd() * (hi - lo)) * (ei === 0 ? 2.4 : ei < 3 ? 1.5 : 1);
    BM.forEach((m, i) => {
      const turn = disc === 'dormant' ? 0 : (freq === 'Daily' ? .6 + rnd() * .9 : freq === 'Weekly' ? .25 + rnd() * .5 : .02 + rnd() * .15);
      const drift = disc === 'dormant' ? 0 : (rnd() - .46) * .12;
      const inflow = r2(b * turn), nb = Math.max(1e3, b * (1 + drift)), outflow = r2(inflow - (nb - b));
      a.inf.push(inflow); a.out.push(Math.max(0, outflow)); a.bal.push(r2(nb)); b = nb;
      // status at this month-end
      let rank, od;
      if (disc === 'dormant') { rank = 0; od = 0; }
      else if (disc === 'never') { rank = 6; od = 40 + i * 21; }
      else {
        const p = rnd(), recent = i >= 10;
        if (disc === 'good') { if (p < .8) { rank = 1; od = 0; } else { rank = 2; od = ri(1, 5); } }
        else if (disc === 'ok') { if (p < .45) { rank = 1; od = 0; } else if (p < .7) { rank = 2; od = ri(1, 5); } else if (p < .88) { rank = 3; od = ri(3, 12); } else { rank = 4; od = ri(6, 10); } }
        else { if (p < (recent ? .15 : .3)) { rank = 1; od = 0; } else if (p < .45) { rank = 3; od = ri(4, 14); } else if (p < .72) { rank = 4; od = ri(6, 10); } else { rank = 5; od = ri(11, 34); } }
      }
      const me = mEnd(m);
      const period = freq === 'Daily' ? 0 : freq === 'Weekly' ? 5 : 21;
      const last = rank === 6 || rank === 0 ? null : rank === 1 ? (freq === 'Monthly' ? me : freq === 'Weekly' ? prevFri(me) : (isWD(me) ? me : wdBack(me, 1))) : wdBack(me, od + period);
      const oi = rank === 1 ? r2(nb * rnd() * .004) : rank === 0 ? 0 : r2(nb * (.006 + rnd() * .05) * (chance(.25) ? -1 : 1));
      const stmt = rank === 6 || rank === 0 ? null : r2(nb - oi);
      a.st.push({ rank, od, last, oi, stmt, gl: nb, posted: 0 });
    });
    accts.push(a);
  });
});
// GL vs bank-ledger variances on a handful of accounts
[[3, 9, -1240], [3, 10, -1240], [3, 11, -1240], [18, 11, 386.5], [27, 10, 12500], [27, 11, 12500], [44, 11, -78.2], [56, 8, 2210]].forEach(([i, m, v]) => { if (accts[i]) accts[i].st[m].gl = r2(accts[i].bal[m] + v); });
// statements posted per month
accts.forEach(a => BM.forEach((m, i) => {
  const s = a.st[i]; if (s.rank === 0 || s.rank === 6) return;
  const wd = wdBetween(mStart(m) - 1, mEnd(m));
  s.posted = a.freq === 'Daily' ? Math.max(0, Math.round(wd * a.mv) - (s.rank > 1 ? s.od : 0)) : a.freq === 'Weekly' ? Math.max(0, 4 + (chance(.3) ? 1 : 0) - (s.rank > 1 ? Math.ceil(s.od / 5) : 0)) : (s.rank === 1 ? 1 : 0);
}));
// daily grid glyph for an account on a working day, as of month index mi
function dayGlyph(a, n, mi) {
  const s = a.st[mi], asof = mEnd(BM[mi]);
  const moved = hash(a.id * 7 + 3, n) < a.mv;
  if (a.disc === 'dormant') return '·';
  if (s.rank === 6) return moved ? '✕' : '·';
  const L = s.last;
  const stmtDay = a.freq === 'Daily' ? true : a.freq === 'Weekly' ? wday(n) === 5 : n === mEnd(mkey(n)) || (!isWD(mEnd(mkey(n))) && n === wdBack(mEnd(mkey(n)) + 1, 1));
  if (n <= L) return stmtDay && (a.freq !== 'Daily' || moved) ? '■' : moved ? '✓' : '·';
  if (!moved) return '·';
  if (s.rank === 3 && wdBetween(n, asof) > 2) return hash(a.id, n + 1) < .6 ? '✓' : '✕';
  return wdBetween(n, asof) <= 2 ? '●' : '✕';
}

/* =====================================================================
   2. CLEARANCE ACCOUNT 1489 — 5 entities, Jun–Nov 2026
   ===================================================================== */
const CM = months('2026-06', 6);
const CENT = ['NHL', 'NHV', 'NHQ', 'NHT', 'NHS'];
const tenants = Array.from({ length: 1400 }, (_, i) => ({ no: 'T' + (10200 + i * 3), name: person() }));
const cl = []; let eno = 480112, mg = 0;
const line = o => { cl.push(Object.assign({ id: eno += ri(1, 9) }, o)); };
CENT.forEach((ent, ei) => CM.forEach((m, mi) => {
  const nRec = ri(12, 17) - (ei > 2 ? 3 : 0);
  for (let k = 0; k < nRec; k++) {
    const cat = pick(['Direct deposit', 'Direct deposit', 'Direct deposit', 'Direct debit', 'Direct debit', 'Centrelink', 'Centrelink']);
    const date = randWD(m), mo = mkey(date);
    const late = mi >= 4 ? .12 : mi >= 2 ? .05 : .02;
    const p = rnd(), outcome = p < late ? 'Unmatched' : p < late + .08 ? 'Partly matched' : 'Matched';
    const g = 'MG-' + String(++mg).padStart(5, '0');
    const flag = { 'Matched': '●', 'Partly matched': '◐', 'Unmatched': '▲' }[outcome];
    const deb = [];
    let ref, rule;
    if (cat === 'Direct deposit') {
      const t = pick(tenants); const amt = r2(ri(180, 1450) + rnd());
      ref = 'DEP ' + ri(100000, 999999); rule = 'Rule 1 · ref + amount';
      deb.push({ t, amt, desc: 'Rent receipt ' + t.name.toUpperCase() });
    } else if (cat === 'Direct debit') {
      const n = ri(3, 14); ref = 'DDB-' + ri(200000, 899999); rule = 'Rule 7 · bulk direct debit';
      for (let j = 0; j < n; j++) { const t = pick(tenants); deb.push({ t, amt: r2(ri(150, 900) + rnd()), desc: 'Direct debit ' + ref + ' ' + t.name.toUpperCase() }); }
    } else {
      const n = ri(8, 38), code = String(ri(10000000, 99999999)); ref = code; rule = 'Rule 3 · Centrelink code';
      for (let j = 0; j < n; j++) { const t = pick(tenants); deb.push({ t, amt: r2(ri(60, 450) + rnd()), desc: 'CENTREPAY ' + code + ' ' + t.name.toUpperCase() }); }
    }
    const tot = r2(deb.reduce((s, d) => s + d.amt, 0));
    let credit = tot;
    if (outcome === 'Partly matched') credit = r2(tot + (chance(.5) ? 1 : -1) * (cat === 'Direct deposit' ? ri(1, 60) + .5 : ri(20, 420) + .25));
    const debitsOut = outcome === 'Unmatched' ? [] : deb;
    const gd = outcome === 'Unmatched' ? r2(-credit) : r2(debitsOut.reduce((s, d) => s + d.amt, 0) - credit);
    const shift = cat === 'Direct debit' && chance(.3) ? 1 : 0;
    line({ ent, date, month: mo, cat, side: 'Credit', ref, tno: '', tname: '', amount: -credit, debit: 0, credit, gd, desc: (cat === 'Centrelink' ? 'CENTRELINK BULK ' : cat === 'Direct debit' ? 'DIRECT DEBIT BATCH ' : 'DEPOSIT ') + ref, src: 'BANKREC', mg: outcome === 'Unmatched' ? '' : g, rule: outcome === 'Unmatched' ? '' : shift ? 'Rule 11 · 1-day window' : rule, status: outcome, flag });
    debitsOut.forEach(d => { const dd = shift && isWD(date + 1) ? date + 1 : date; line({ ent, date: dd, month: mkey(dd), cat, side: 'Debit', ref, tno: d.t.no, tname: d.t.name, amount: d.amt, debit: d.amt, credit: 0, gd, desc: d.desc, src: 'CASHRCPT', mg: g, rule: shift ? 'Rule 11 · 1-day window' : rule, status: outcome, flag }); });
  }
  // orphan allocations: debits with no receipt
  const orph = mi >= 3 ? ri(1, 3) : ri(0, 1);
  for (let k = 0; k < orph; k++) { const t = pick(tenants), date = randWD(m), amt = r2(ri(120, 900) + rnd()); line({ ent, date, month: mkey(date), cat: pick(['Direct deposit', 'Direct debit']), side: 'Debit', ref: 'DEP ' + ri(100000, 999999), tno: t.no, tname: t.name, amount: amt, debit: amt, credit: 0, gd: amt, desc: 'Rent receipt ' + t.name.toUpperCase(), src: 'CASHRCPT', mg: '', rule: '', status: 'Unmatched', flag: '▲' }); }
}));

/* =====================================================================
   3. INTERCOMPANY — receivable 1325 vs payable 3320, Jun–Nov 2026
   ===================================================================== */
const PAIRS = [['NHL','NHV'],['NHL','NHQ'],['NHL','NHT'],['NHL','NHS'],['NHL','NHW'],['NHL','NHN'],['NHL','NHA'],['NHL','NNT'],['NHL','NDS'],['NHL','NCS'],['NHL','NAH'],['NHV','NHL'],['NHQ','NHL'],['NHT','NHL'],['NHV','NHQ'],['NHQ','NHV'],['NIV','NPT'],['NPT','NHL'],['NFD','NHL'],['NRT','NHW'],['NHW','NRT'],['NAH','NHQ'],['NSL','NHV'],['NSN','NHS'],['NCF','NIV'],['NDS','NHQ']];
const DESC = ['Management fee recharge', 'Rent collected on behalf', 'Payroll recharge', 'Insurance allocation', 'Loan interest', 'IT services recharge', 'Maintenance recharge', 'Shared services fee'];
const ic = []; let ieno = 902114, img = 0;
const icl = o => ic.push(Object.assign({ id: ieno += ri(1, 7) }, o));
CM.forEach((m, mi) => PAIRS.forEach(([X, P]) => {
  const n = ri(2, 7);
  for (let k = 0; k < n; k++) {
    const d0 = randWD(m), ds = pick(DESC), txt = ds + ' ' + MON[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
    const amt = r2(ri(2, 180) * 1000 * (rnd() * .5 + .5));
    const src = pick(['INTERCOMP', 'INTERCOMP', 'GENJNL', 'GENJNL', 'GENJNL', 'GENJNL', 'SALES', 'PURCHASES']);
    const late = mi >= 4 ? 1.8 : 1;
    const p = rnd();
    const kind = p < .07 * late ? 'missPay' : p < .11 * late ? 'missRec' : p < .14 * late ? 'diff' : p < .165 ? 'unknown' : p < .18 ? 'same' : p < .25 ? 'rev' : p < .52 ? 'r3' : 'r2';
    const g = 'IC-' + String(++img).padStart(5, '0');
    const base = { month: m, src, srcType: src === 'SALES' ? 'Customer' : src === 'PURCHASES' ? 'Vendor' : chance(.6) ? 'Customer' : 'G/L Account' };
    const rec = (o) => icl(Object.assign({}, base, { ent: X, partner: P, pair: X + ' → ' + P, side: 'Receivable 1325', srcNo: 'C-IC-' + P, partnerName: ENAME[P], resolved: 'Customer card', sameEnt: 'No' }, o));
    const pay = (o) => icl(Object.assign({}, base, { ent: P, partner: X, pair: X + ' → ' + P, side: 'Payable 3320', srcType: 'Vendor', srcNo: 'V-IC-' + X, partnerName: ENAME[X], resolved: 'Vendor card', sameEnt: 'No' }, o));
    if (kind === 'r2' || kind === 'r3') {
      const lag = ri(0, kind === 'r3' ? 5 : 3), d1 = d0 + lag;
      const rule = kind === 'r2' ? 'Rule 2 · same description' : 'Rule 3 · amount in window';
      rec({ date: d0, desc: txt, amount: amt, mg: g, rule, status: 'Matched', flag: '●', days: lag, gd: 0 });
      pay({ date: d1, month: mkey(d1), desc: kind === 'r2' ? txt : 'IC ' + X + ' ' + ds.toLowerCase(), amount: -amt, mg: g, rule, status: 'Matched', flag: '●', days: lag, gd: 0 });
    } else if (kind === 'rev') {
      const d1 = d0 + ri(1, 6);
      rec({ date: d0, desc: txt, amount: amt, mg: g, rule: 'Rule 4 · reversal pair', status: 'Cleared', flag: '●', days: d1 - d0, gd: 0 });
      rec({ date: d1, month: mkey(d1), desc: 'Reversal ' + txt, amount: -amt, mg: g, rule: 'Rule 4 · reversal pair', status: 'Cleared', flag: '●', days: d1 - d0, gd: 0 });
    } else if (kind === 'missPay') {
      rec({ date: d0, desc: txt, amount: amt, mg: '', rule: '', status: 'Unmatched', flag: '▲', days: null, gd: amt });
    } else if (kind === 'missRec') {
      pay({ date: d0, desc: 'IC ' + X + ' ' + ds.toLowerCase(), amount: -amt, mg: '', rule: '', status: 'Unmatched', flag: '▲', days: null, gd: -amt });
    } else if (kind === 'diff') {
      const a2 = r2(amt + pick([-1, 1]) * ri(50, 4200));
      rec({ date: d0, desc: txt, amount: amt, mg: '', rule: '', status: 'Unmatched', flag: '▲', days: null, gd: r2(amt - a2) });
      pay({ date: d0 + 1, month: mkey(d0 + 1), desc: 'IC ' + X + ' ' + ds.toLowerCase(), amount: -a2, mg: '', rule: '', status: 'Unmatched', flag: '▲', days: null, gd: r2(amt - a2) });
    } else if (kind === 'unknown') {
      icl(Object.assign({}, base, { ent: X, partner: '(unknown)', pair: X + ' → ?', side: 'Receivable 1325', srcType: 'G/L Account', srcNo: '', partnerName: '', resolved: 'Unresolved', sameEnt: 'No', date: d0, desc: 'Journal ' + ds.toLowerCase(), amount: amt, mg: '', rule: '', status: 'Unknown partner', flag: '◇', days: null, gd: amt }));
    } else {
      icl(Object.assign({}, base, { ent: X, partner: X, pair: X + ' → ' + X, side: 'Receivable 1325', srcNo: 'C-IC-' + X, partnerName: ENAME[X], resolved: 'Customer card', sameEnt: 'Yes', date: d0, desc: txt, amount: amt, mg: '', rule: '', status: 'Unmatched', flag: '◇', days: null, gd: amt }));
    }
  }
}));
ic.forEach(r => { r.sourceCode = r.src; });

/* =====================================================================
   4. AGED RECEIVABLES — ~360 customers, Jun 2025 – Nov 2026
   ===================================================================== */
const STATE_OF = Object.fromEntries(ENT.map(e => [e.code, e.state]));
const AR_ENT = ENT.filter(e => !['NIV', 'NCF', 'NFD'].includes(e.code));
const SUBP = ['Social housing', 'Affordable housing', 'Crisis accommodation', 'Specialist disability', 'Transitional housing', 'Student accommodation'];
const CC = ['CC110 Tenancy', 'CC120 Property', 'CC130 Maintenance', 'CC140 Support services', 'CC150 Commercial'];
const PROJ = ['P-REGEN-01', 'P-NEWBUILD-26', 'P-UPGRADE-25', 'P-HEAT-24', 'P-NONE'];
const BIZ = ['Bayside Cafe Pty Ltd', 'Greenleaf Pharmacy', 'Summit Physio', 'Corner Store Co', 'Harbour Childcare', 'Ironbark Cleaning', 'Lakeside Barbers', 'Bluegum Medical', 'Fernhill Bakery', 'Pioneer Laundromat', 'Crescent Dental', 'Wattle Learning Centre'];
const GOV = ['State Housing Authority', 'Regional Health Service', 'Community Support Agency', 'Disability Services Commission', 'Youth Accommodation Program', 'Aged Care Assessment Unit'];
const ARM = months('2025-06', 18);
const cust = [], inv = [];
let cno = 10031, doc = 300412;
for (let i = 0; i < 360; i++) {
  const e = rnd() < .5 ? AR_ENT[ri(0, 4)] : pick(AR_ENT);
  const p = rnd();
  const grp = p < .7 ? 'Tenant' : p < .78 ? 'Ex-tenant' : p < .86 ? 'Commercial' : p < .95 ? 'Government' : 'Refund';
  const name = grp === 'Commercial' ? pick(BIZ) : grp === 'Government' ? pick(GOV) + ' (' + e.state + ')' : person();
  const rent = grp === 'Tenant' || grp === 'Ex-tenant' || grp === 'Refund' ? ri(560, 2300) : grp === 'Commercial' ? ri(1800, 9000) : ri(3000, 18000);
  const beh = grp === 'Government' ? pick(['good', 'good', 'slow']) : pick(['good', 'good', 'good', 'good', 'good', 'good', 'slow', 'slow', 'bad']);
  const c = { no: 'C' + (cno += ri(1, 9)), name, grp, company: e.code, state: chance(.9) ? e.state : pick(['NSW', 'VIC', 'QLD']), rent, beh,
    contract: grp === 'Commercial' || grp === 'Government' ? 'HC-' + ri(5000, 5999) : 'HC-' + ri(1000, 4999), sub: grp === 'Commercial' ? 'Affordable housing' : pick(SUBP), cc: grp === 'Commercial' ? 'CC150 Commercial' : pick(CC), proj: pick(PROJ),
    limit: rent * (grp === 'Government' ? 3 : 2.5) };
  cust.push(c);
  const startI = ri(0, 4), vacI = grp === 'Ex-tenant' ? ri(6, 15) : 99, stopI = beh === 'bad' ? ri(10, 17) : 99;
  ARM.forEach((m, mi) => {
    if (mi < startI || mi > vacI) return;
    const tenantish = grp === 'Tenant' || grp === 'Ex-tenant' || grp === 'Refund';
    const date = tenantish ? mStart(m) + 19 : mStart(m) + ri(4, 26), due = tenantish ? date + 11 : date + 30;
    const charges = [{ amt: r2(rent * (.97 + rnd() * .06)), desc: (grp === 'Government' ? 'Service agreement ' : grp === 'Commercial' ? 'Lease ' : 'Rent ') + mlabel(m), type: 'Invoice' }];
    if (chance(.12)) charges.push({ amt: r2(ri(40, 380) + rnd()), desc: pick(['Water usage ', 'Repairs recharge ', 'Utilities ']) + mlabel(m), type: 'Invoice' });
    if (mi === vacI) charges.push({ amt: r2(ri(400, 4800)), desc: 'Vacate charges — cleaning & repairs', type: 'Invoice' });
    if (grp === 'Refund' && chance(.25)) charges.push({ amt: -r2(ri(60, 900)), desc: 'Rent overpayment credit', type: 'Credit Memo' });
    charges.forEach(ch => {
      let paid = null;
      if (ch.type === 'Credit Memo') paid = chance(.35) ? due + ri(10, 120) : null;
      else if (mi === vacI && grp === 'Ex-tenant') paid = chance(.25) ? due + ri(30, 200) : null;
      else if (mi >= stopI) paid = chance(.15) ? due + ri(20, 90) : null;
      else { const dl = beh === 'good' ? ri(-6, 9) : beh === 'slow' ? ri(8, 75) : ri(20, 110); paid = due + dl; }
      inv.push({ cust: c, company: c.company, grp, state: c.state, contract: c.contract, sub: c.sub, cc: c.cc, proj: c.proj, lcy: 'AUD', doc: (ch.type === 'Invoice' ? 'SI-' : 'SCM-') + (doc += ri(1, 4)), type: ch.type, desc: ch.desc, date, due, amt: ch.amt, paid });
    });
  });
}

window.DATA = { ENT, ENAME, BANKS, accts, BM, STATUS, dayGlyph, cl, CM, CENT, ic, PAIRS, cust, inv, ARM, STATE_OF,
  util: { dn, ymd, MON, mkey, mlabel, mEnd, mStart, months, isWD, wdBack, wdBetween, wday } };
}
