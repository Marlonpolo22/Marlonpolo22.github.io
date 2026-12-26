/* Calculation engine for the Australian reporting and tax workbench.
   Pure functions, no page access, so every figure can be tested on its own.
   Reporting year: 1 July 2026 to 30 June 2027. Month index 0 = July 2026, 11 = June 2027. */
(function (root) {
  'use strict';
  const R = Math.round;

  const RULES = {
    turnoverCap: 50e6, passiveCap: 0.8, rateLow: 0.25, rateHigh: 0.30, gst: 0.10, iawoCap: 10e6,
    // Corporations Act s 45A: meet two of three. The new row needs a year that starts on or after 1 July 2027.
    large: { fy27: { rev: 50e6, assets: 25e6, staff: 100 }, fy28: { rev: 100e6, assets: 50e6, staff: 100 } },
    sustain: { g1: { rev: 500e6, assets: 1e9, staff: 500 }, g2: { rev: 200e6, assets: 500e6, staff: 250 }, g3: { rev: 100e6, assets: 50e6, staff: 100 } }
  };

  const DEFAULTS = {
    // company
    entity: 'pty', foreign: false, staff: 118, otherAssets: 21400000,
    sales: 38400000, passive: 140000, affiliates: 4900000,
    cos: 22900000, employee: 8650000, opex: 3050000,
    // contract
    contracts: 6, price: 840000, sspEquip: 620000, sspInstall: 60000, sspMonitor: 220000,
    unitCost: 510000, deliverMonth: 3, installLag: 1, monitorTerm: 24, installDistinct: true, refundable: true,
    // lease
    leaseStart: 3, leaseTerm: 60, leasePay: 24500, leaseGrowth: 3, leaseRate: 7.2, leaseAdvance: true,
    // tax
    entertainment: 46000, fines: 8500,
    ppeOpen: 8400000, ppeTaxOpen: 5100000, ppeAdd: 1350000, dep: 1180000, taxDep: 1610000,
    leaveOpen: 742000, leaveClose: 801000, eclOpen: 128000, eclClose: 165000, superOpen: 96000, superClose: 71000,
    lossOpen: 620000, lossTest: true, lossProbable: true, priorRate: 25, payg: 610000
  };

  /* ---------- AASB 15 ---------- */
  function revenue(i) {
    const n = i.contracts, ssp = i.sspEquip + i.sspInstall + i.sspMonitor;
    const share = x => ssp > 0 ? i.price * x / ssp : 0;
    // Allocate for one contract, the last obligation takes the rounding so the parts equal the price
    const aEquip = R(share(i.sspEquip)), aInstall = R(share(i.sspInstall)), aMonitor = i.price - aEquip - aInstall;
    const commission = i.deliverMonth + i.installLag;
    const delivered = i.deliverMonth <= 11;
    // Installation on the customer's site is met over time (paragraph 35(b)): share of the installation months that fall by 30 June
    const progress = delivered ? Math.min(1, (12 - i.deliverMonth) / (i.installLag + 1)) : 0;
    // A combined equipment and installation obligation follows the same progress; distinct equipment is met on delivery
    const equipShare = i.installDistinct ? (delivered ? 1 : 0) : progress;
    const monthsFY = Math.max(0, Math.min(i.monitorTerm, 11 - commission));
    const monthsBeforeNext = Math.max(0, commission - 11);
    const monthsNext = Math.max(0, Math.min(i.monitorTerm - monthsFY, 12 - monthsBeforeNext));
    const upto = m => i.monitorTerm > 0 ? R(n * aMonitor * m / i.monitorTerm) : 0;
    const equip = R(n * aEquip * equipShare), install = R(n * aInstall * progress), monitor = upto(monthsFY);
    const total = equip + install + monitor;
    const billed = delivered ? n * i.price : 0;
    const liability = billed - total;
    const nextYear = (n * aEquip - equip) + (n * aInstall - install) + upto(monthsFY + monthsNext) - monitor;
    const current = Math.min(liability, nextYear);
    // Tax: a debt for work still to be done is not yet income only while the customer could get the money back (TR 2014/1).
    // The equipment is supplied and its cost deductible on delivery, whatever the accounts do.
    const cost = R(n * i.unitCost * equipShare);
    const unearnedTax = delivered && i.refundable ? (n * aInstall - install) + (n * aMonitor - monitor) : 0;
    const taxIncome = billed - unearnedTax, taxCost = delivered ? n * i.unitCost : 0;
    // Size of the financing effect if monitoring paid in advance earned interest at the company's borrowing rate, one contract
    let finance = 0;
    for (let k = 1; k <= i.monitorTerm; k++) finance += aMonitor / i.monitorTerm * (Math.pow(1 + i.leaseRate / 100, (i.installLag + k) / 12) - 1);
    return { n, ssp, discount: ssp - i.price, aEquip, aInstall, aMonitor, commission, progress,
      monthsFY, equip, install, monitor, total, billed, gst: R(billed * RULES.gst), liability, current, nonCurrent: liability - current,
      cost, costDeferred: taxCost - cost, unearnedTax, taxIncome, taxCost, finance: R(finance) };
  }

  /* ---------- AASB 16 ---------- */
  function lease(i) {
    const n = i.leaseTerm, r = Math.pow(1 + i.leaseRate / 100, 1 / 12) - 1;
    const pay = k => i.leasePay * Math.pow(1 + i.leaseGrowth / 100, Math.floor(k / 12));
    const t = k => i.leaseAdvance ? k : k + 1; // when payment k falls due, in months from the start
    const balanceAt = m => { // present value at the end of month m of every payment not yet made
      let s = 0;
      for (let k = 0; k < n; k++) {
        const unpaid = i.leaseAdvance ? (m === 0 ? k > 0 : t(k) >= m) : t(k) > m;
        if (unpaid) s += pay(k) / Math.pow(1 + r, t(k) - m);
      }
      return s;
    };
    const first = i.leaseAdvance ? R(pay(0)) : 0;
    const liab0 = R(balanceAt(0)), rou0 = liab0 + first;
    const m = Math.min(n, 12 - i.leaseStart);
    let paidRaw = 0; for (let k = 0; k < n; k++) if (i.leaseAdvance ? t(k) < m : t(k) <= m) paidRaw += pay(k);
    const paid = R(paidRaw), liab = m >= n ? 0 : R(balanceAt(m));
    const interest = liab - liab0 + (paid - first);
    const dep = R(rou0 * m / n), rou = rou0 - dep;
    const later = m + 12 >= n ? 0 : R(balanceAt(m + 12));
    const current = liab - later;
    const mat = [0, 0, 0]; let undiscounted = 0;
    for (let k = 0; k < n; k++) {
      if (i.leaseAdvance ? t(k) < m : t(k) <= m) continue;
      const months = t(k) - m; undiscounted += pay(k);
      mat[months < 12 || (!i.leaseAdvance && months === 12) ? 0 : (months < 60 || (!i.leaseAdvance && months === 60)) ? 1 : 2] += pay(k);
    }
    const curve = []; for (let j = 0; j <= n; j++) curve.push({ m: j, liab: j === n ? 0 : balanceAt(j), rou: rou0 * (1 - j / n) });
    return { monthly: r, first, liab0, rou0, m, paid, interest, dep, liab, rou, current, nonCurrent: liab - current, mat, undiscounted, curve,
      shortTerm: n <= 12, cost: dep + interest, difference: dep + interest - paid };
  }

  /* ---------- rate test, AASB 112 ---------- */
  function tax(i, rv, ls) {
    const revenue = i.sales + rv.total + i.passive, assessable = i.sales + rv.taxIncome + i.passive;
    const turnover = assessable + i.affiliates;
    const passiveShare = assessable > 0 ? i.passive / assessable : 0;
    const base = turnover < RULES.turnoverCap && passiveShare <= RULES.passiveCap;
    const rate = base ? RULES.rateLow : RULES.rateHigh, r0 = i.priorRate / 100;

    const pbt = revenue - i.cos - rv.cost - i.employee - i.opex - i.dep - ls.dep - ls.interest;
    const perm = i.entertainment + i.fines;
    const lines = [
      { id: 'ent', label: 'Entertainment that is not deductible', amt: i.entertainment, kind: 'perm' },
      { id: 'fine', label: 'Fines and penalties', amt: i.fines, kind: 'perm' },
      { id: 'contract', label: 'Contract income taxed before it is recognised, less related cost', amt: (rv.taxIncome - rv.total) - (rv.taxCost - rv.cost), kind: 'temp' },
      { id: 'dep', label: 'Accounting depreciation less tax depreciation', amt: i.dep - i.taxDep, kind: 'temp' },
      { id: 'lease', label: 'Lease depreciation and interest less rent paid', amt: ls.difference, kind: 'temp' },
      { id: 'leave', label: 'Employee leave: movement in provision', amt: i.leaveClose - i.leaveOpen, kind: 'temp' },
      { id: 'ecl', label: 'Expected credit losses: movement in allowance', amt: i.eclClose - i.eclOpen, kind: 'temp' },
      { id: 'super', label: 'Superannuation: movement in unpaid amount', amt: i.superClose - i.superOpen, kind: 'temp' }
    ];
    const before = pbt + lines.reduce((s, l) => s + l.amt, 0);
    const used = i.lossTest ? Math.min(i.lossOpen, Math.max(0, before)) : 0;
    const newLoss = Math.max(0, -before);
    const taxable = Math.max(0, before) - used;
    const current = R(taxable * rate);
    const lossClose = i.lossOpen - used + newLoss;
    const lossRec = !i.lossProbable ? 0 : i.lossTest ? lossClose : newLoss;
    const unrec = lossClose - lossRec;

    // Balance sheet method: positive difference = deductible, negative = taxable
    const ppeC = i.ppeOpen + i.ppeAdd - i.dep, ppeT = i.ppeTaxOpen + i.ppeAdd - i.taxDep;
    const row = (id, label, co, to, cc, tc, asset) => {
      const od = asset ? to - co : co - to, cd = asset ? tc - cc : cc - tc;
      return { id, label, carryO: co, baseO: to, carryC: cc, baseC: tc, od, cd, dto: R(od * r0), dtc: R(cd * rate) };
    };
    const rows = [
      row('ppe', 'Property, plant and equipment', i.ppeOpen, i.ppeTaxOpen, ppeC, ppeT, true),
      row('rou', 'Right-of-use asset', 0, 0, ls.rou, 0, true),
      row('ll', 'Lease liability', 0, 0, ls.liab, 0, false),
      row('leave', 'Employee leave provision', i.leaveOpen, 0, i.leaveClose, 0, false),
      row('ecl', 'Expected credit loss allowance', i.eclOpen, 0, i.eclClose, 0, false),
      row('super', 'Unpaid superannuation', i.superOpen, 0, i.superClose, 0, false)
    ];
    if (rv.liability !== rv.unearnedTax) rows.push(row('cl', 'Contract liability', 0, 0, rv.liability, rv.unearnedTax, false));
    if (rv.costDeferred) rows.push(row('cost', 'Equipment cost not yet expensed', 0, 0, rv.costDeferred, 0, true));
    rows.push({ id: 'loss', label: 'Tax losses carried forward', od: i.lossOpen, cd: lossRec, dto: R(i.lossOpen * r0), dtc: R(lossRec * rate), loss: true });
    const sum = (k, f) => rows.reduce((s, x) => s + (f(x[k]) ? x[k] : 0), 0);
    const dtaO = sum('dto', v => v > 0), dtlO = -sum('dto', v => v < 0), dtaC = sum('dtc', v => v > 0), dtlC = -sum('dtc', v => v < 0);
    const netO = dtaO - dtlO, netC = dtaC - dtlC, deferred = netO - netC, expense = current + deferred;

    // Reconciliation of tax expense to accounting profit (AASB 112 paragraph 81(c))
    const odTotal = rows.reduce((s, x) => s + x.od, 0);
    const rec = [
      { id: 'prima', label: 'Tax on accounting profit at ' + (rate * 100) + '%', amt: R(pbt * rate) },
      { id: 'perm', label: 'Expenses that are never deductible', amt: R(perm * rate) },
      { id: 'rate', label: 'Opening deferred tax restated for the change in rate', amt: R(odTotal * (r0 - rate)) },
      { id: 'unrec', label: 'Tax losses not recognised', amt: R(unrec * rate) }
    ];
    const gap = expense - rec.reduce((s, x) => s + x.amt, 0);
    return { revenue, assessable, turnover, headroom: RULES.turnoverCap - turnover, passiveShare, base, rate, r0, pbt, perm, lines, before, used, newLoss,
      taxable, current, payable: current - i.payg, lossClose, lossRec, unrec, ppeC, ppeT, rows, dtaO, dtlO, dtaC, dtlC, netO, netC, deferred, expense,
      rec, gap, etr: pbt !== 0 ? expense / pbt : 0, npat: pbt - expense, smallBusiness: turnover < RULES.iawoCap };
  }

  /* ---------- who reports what ---------- */
  function obligations(i, rv, ls, tx) {
    const size = { rev: tx.revenue, assets: i.otherAssets + tx.ppeC + ls.rou, staff: i.staff };
    const test = lim => { const hit = { rev: size.rev >= lim.rev, assets: size.assets >= lim.assets, staff: size.staff >= lim.staff };
      return { lim, hit, count: hit.rev + hit.assets + hit.staff, met: hit.rev + hit.assets + hit.staff >= 2 }; };
    const fy27 = test(RULES.large.fy27), fy28 = test(RULES.large.fy28);
    const pty = i.entity === 'pty', listed = i.entity === 'listed';
    const lodge27 = !pty || fy27.met, lodge28 = !pty || fy28.met;
    const s1 = test(RULES.sustain.g1), s2 = test(RULES.sustain.g2), s3 = test(RULES.sustain.g3);
    let group = 0;
    if (s1.met && lodge27) group = 1; else if (s2.met && lodge27) group = 2; else if (s3.met && lodge28) group = 3;
    return { size, fy27, fy28, pty, listed, lodge27, lodge28, foreignCheck: pty && i.foreign, tier: listed ? 1 : 2, group };
  }

  /* ---------- journals ---------- */
  function journals(i, rv, ls, tx) {
    const out = [], add = (id, title, ref, from, l) => { l = l.filter(x => x[1] || x[2]); if (l.length) out.push({ id, title, ref, from, lines: l }); };
    // d(account, amount): a positive amount is a debit, a negative one is a credit
    const d = (a, v) => v >= 0 ? [a, v, 0] : [a, 0, -v];
    add('R1', 'Invoice the contracts on delivery', 'AASB 15.106', 'revenue', [d('Trade receivables', rv.billed + rv.gst), d('Contract liability', -rv.billed), d('GST payable', -rv.gst)]);
    add('R2', i.installDistinct ? 'Equipment: control passes on delivery' : 'Equipment: progress on the combined obligation', i.installDistinct ? 'AASB 15.38' : 'AASB 15.35(b)', 'revenue', [d('Contract liability', rv.equip), d('Revenue: equipment', -rv.equip), d('Cost of sales', rv.cost), d('Inventory', -rv.cost)]);
    add('R3', 'Installation: progress to 30 June', 'AASB 15.35(b)', 'revenue', [d('Contract liability', rv.install), d('Revenue: installation', -rv.install)]);
    add('R4', 'Monitoring service, ' + rv.monthsFY + ' months to 30 June', 'AASB 15.35(a)', 'revenue', [d('Contract liability', rv.monitor), d('Revenue: monitoring', -rv.monitor)]);
    add('L1', 'Recognise the lease at commencement', 'AASB 16.22', 'lease', [d('Right-of-use asset', ls.rou0), d('Lease liability', -ls.liab0), d('Cash', -ls.first)]);
    add('L2', 'Depreciate the right-of-use asset', 'AASB 16.31', 'lease', [d('Depreciation: right-of-use asset', ls.dep), d('Right-of-use asset', -ls.dep)]);
    add('L3', 'Interest on the lease liability', 'AASB 16.36(a)', 'lease', [d('Interest expense', ls.interest), d('Lease liability', -ls.interest)]);
    add('L4', 'Rent paid after the first payment', 'AASB 16.36(b)', 'lease', [d('Lease liability', ls.paid - ls.first), d('Cash', -(ls.paid - ls.first))]);
    add('T1', 'Current tax for the year', 'AASB 112.12', 'tax', [d('Income tax expense: current', tx.current), d('Current tax payable', -tx.current)]);
    add('T2', 'Movement in deferred tax', 'AASB 112.15, .24', 'deferred', [d('Income tax expense: deferred', tx.deferred), d('Deferred tax (net)', -tx.deferred)]);
    return out;
  }

  function run(input) {
    const i = Object.assign({}, DEFAULTS, input);
    const rv = revenue(i), ls = lease(i), tx = tax(i, rv, ls);
    return { i, rv, ls, tx, ob: obligations(i, rv, ls, tx), je: journals(i, rv, ls, tx) };
  }
  root.Workbench = { run, DEFAULTS, RULES };
  if (typeof module !== 'undefined') module.exports = root.Workbench;
})(typeof window !== 'undefined' ? window : globalThis);
