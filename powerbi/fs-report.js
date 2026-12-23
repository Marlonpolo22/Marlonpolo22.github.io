/* IFRS financial statements and analysis — page set follows the production P&L / balance sheet report:
   summary, scorecard, P&L analysis, P&L by month, by segment, balance analysis, four statements, notes, entries. */
{
const { esc, F, S, REPORTS, single, table, draw, go, T } = PBI;
const D = window.FSD, { M, A, CO } = D, LAST = D.N - 1;
const NAVY = '#1E3A5F', INK = '#1F2937', GREY = '#6B7280', GOOD = '#1B7F4B', BAD = '#C0392B', BLUE = '#2F6DB5', PALE = '#A9C1DE';
const f = () => S.f.fs;

/* ---------- formats ---------- */
const k = v => { const r = Math.round(v / 1e3); return r === 0 ? '-' : r < 0 ? '(' + (-r).toLocaleString('en-AU') + ')' : r.toLocaleString('en-AU'); };
const dk = v => { const r = Math.round(v / 1e3); return r === 0 ? '-' : (r > 0 ? '+' : '−') + Math.abs(r).toLocaleString('en-AU'); };
const mil = v => (v < 0 ? '−$' : '$') + (Math.abs(v) / 1e6).toFixed(1) + 'M';
const pc = (v, d = 1) => isFinite(v) ? (v * 100).toFixed(d) + '%' : '';
const chg = (a, b) => Math.abs(b) >= 1000 ? (a - b) / Math.abs(b) : null;
const cp = v => v == null ? '' : Math.abs(v) < .005 ? '0%' : Math.abs(v) > 9.99 ? '>999%' : (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(0) + '%';
const dollars = v => (v < 0 ? '−$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-AU');

/* ---------- selections ---------- */
const mIdx = ctx => { const l = single(ctx, 'fmonth', M[LAST].label); return M.findIndex(m => m.label === l); };
const yr = ctx => +single(ctx, 'fyear', '2026');
const yRange = y => [(y - 2024) * 12, (y - 2024) * 12 + 11];
const combos = () => { const e = f().ent, s = f().seg; if (!(e && e.size) && !(s && s.size)) return null; return new Set(CO.map((c, i) => i).filter(i => (!e || !e.size || e.has(CO[i].e)) && (!s || !s.size || s.has(CO[i].s)))); };
const coText = () => { const e = f().ent, s = f().seg, p = []; if (e && e.size) p.push([...e].join(', ')); if (s && s.size) p.push([...s].join(', ')); return p.length ? p.join(' · ') : 'Whole group'; };
const MSEL = M.slice(12).map(m => m.label).reverse(), ENTS = [...new Set(CO.map(c => c.e))], SEGS = [...new Set(CO.map(c => c.s))];

/* ---------- lines ---------- */
const LN = { rev: 'Revenue', cos: 'Cost of sales', ooi: 'Other operating income', sell: 'Selling and distribution expenses', rd: 'Research and development expenses', ga: 'General and administrative expenses', ecl: 'Impairment losses on trade receivables', oox: 'Other operating expenses', assoc: 'Share of profit of associate', intinc: 'Interest income', intbor: 'Interest expense on borrowings', intlea: 'Interest expense on lease liabilities', unw: 'Unwinding of discount on provisions', tax: 'Income tax expense',
  ocirev: 'Revaluation of land and buildings', ocirevt: 'Income tax on revaluation', ocifx: 'Exchange differences on foreign operation', ocihed: 'Cash flow hedges', ocihedt: 'Income tax on cash flow hedges',
  cash: 'Cash and cash equivalents', ar: 'Trade receivables', inv: 'Inventories', oca: 'Other current assets', txa: 'Income tax receivable', ppe: 'Property, plant and equipment', rou: 'Right-of-use assets', gw: 'Goodwill', int: 'Other intangible assets', aso: 'Investment in associate',
  ap: 'Trade and other payables', cl: 'Contract and refund liabilities', ebc: 'Employee benefits', txp: 'Income tax payable', prc: 'Provisions', boc: 'Borrowings', lec: 'Lease liabilities', bon: 'Borrowings (non-current)', len: 'Lease liabilities (non-current)', prn: 'Provisions (non-current)', dtl: 'Deferred tax liabilities' };
const INFO = {
  rev: ['IFRS 15', 'Goods are recognised when the customer takes control. Care plans are recognised over the service period, so cash billed in advance sits in contract liabilities until it is earned. Expected returns reduce revenue.'],
  cos: ['IAS 2', 'Inventory expensed as goods are sold, production and service wages, plant depreciation, warranty cost, and write-downs to net realisable value.'],
  gp: ['IFRS 18', 'Revenue less cost of sales. IFRS 18 does not require this subtotal, but allows it.'],
  ooi: ['IAS 20 · IAS 16', 'Government grants recognised as the related costs are incurred, and gains on selling equipment.'],
  sell: ['IFRS 16 · IAS 16', 'Store wages, marketing, delivery and payment fees. Depreciation of leased stores is here, while the interest on those leases is in financing.'],
  rd: ['IAS 38', 'Research and any development spending that does not meet the criteria to be capitalised.'],
  ga: ['IFRS 2 · IAS 38', 'Head office costs, including the share plan expense measured at grant-date fair value and amortisation of software and brands.'],
  ecl: ['IFRS 9', 'Movement in the lifetime expected credit loss allowance on trade receivables, using the simplified approach.'],
  oox: ['IAS 37 · IAS 36 · IAS 21', 'Restructuring recognised once the plan was announced, the write-down of closing stores to recoverable amount, and currency differences on trade payables.'],
  op: ['IFRS 18', 'A required subtotal. It holds everything that is not investing, financing, income tax or a discontinued operation, including one-off costs.'],
  assoc: ['IAS 28', '30% share of the profit of Summit Lodge Holdings, equity accounted. IFRS 18 places it in the investing category, below operating profit.'],
  intinc: ['IFRS 9', 'Interest on cash and deposits. This is investing income under IFRS 18 for a company that does not lend as a main business.'],
  pbf: ['IFRS 18', 'The second required subtotal. It shows the result before any choice about how the group is funded.'],
  intbor: ['IFRS 9', 'Effective interest on the term loan. Financing category.'],
  intlea: ['IFRS 16', 'Interest on store lease liabilities. Financing category, because leases are a source of funding.'],
  unw: ['IAS 37', 'The increase in the store make-good provision as time passes.'],
  pbt: ['IFRS 18', 'Profit before income tax. An additional subtotal.'],
  tax: ['IAS 12', 'Current and deferred tax. The tax note reconciles it to profit at the 30% rate.'],
  np: ['IFRS 18', 'Profit for the year, split between the owners of the parent and the 20% minority in Trailcare Services.'],
  ocirev: ['IAS 16', 'Land and buildings use the revaluation model. This gain is never reclassified to profit or loss.'],
  ocirevt: ['IAS 12', 'Deferred tax follows the item it relates to, so it is recognised in other comprehensive income.'],
  ocifx: ['IAS 21', 'Translating the New Zealand business at the closing rate. It moves to profit or loss only if the operation is sold.'],
  ocihed: ['IFRS 9', 'Change in fair value of forward contracts that hedge US dollar stock purchases.'],
  ocihedt: ['IAS 12', 'Deferred tax on the hedging reserve.'],
  oci: ['IFRS 18', 'Other comprehensive income, net of tax, shown in two groups: never reclassified and may be reclassified.'],
  tci: ['IFRS 18', 'Profit plus other comprehensive income: every change in equity that is not a transaction with owners.'],
  cash: ['IAS 7', 'Bank balances and deposits. This balance agrees to the last line of the statement of cash flows.'],
  ar: ['IFRS 9', 'Wholesale customers, net of the lifetime expected credit loss allowance.'],
  inv: ['IAS 2', 'Lower of cost and net realisable value. Stock was built up in the 2026 financial year and is now coming down.'],
  oca: ['IFRS 9', 'Prepayments and forward exchange contracts at fair value.'],
  txa: ['IAS 12', 'Tax instalments paid above the tax due for the year.'],
  ppe: ['IAS 16', 'Land and buildings at fair value; plant and fit-outs at cost less depreciation and impairment.'],
  rou: ['IFRS 16', 'Leased stores and warehouse, depreciated over the lease term.'],
  gw: ['IAS 36', 'Not amortised. Tested for impairment every year. IFRS 18 requires goodwill as its own line.'],
  int: ['IAS 38', 'Software and brands at cost less amortisation.'],
  aso: ['IAS 28', 'Cost plus the share of profit, less dividends received.'],
  ap: ['IFRS 9', 'Amounts owed to suppliers and accrued expenses.'],
  cl: ['IFRS 15', 'Care plans billed but not yet delivered, and refunds expected on goods already sold.'],
  ebc: ['IAS 19', 'Annual leave and bonuses expected to be settled within 12 months.'],
  txp: ['IAS 12', 'Income tax due, less instalments paid.'],
  prc: ['IAS 37', 'Warranty claims, and redundancy and exit costs from the 2026 store restructure.'],
  boc: ['IFRS 9', 'Term loan instalments due within 12 months.'], bon: ['IFRS 9', 'Term loan due after 12 months, at amortised cost.'],
  lec: ['IFRS 16', 'Lease principal due within 12 months.'], len: ['IFRS 16', 'Lease principal due after 12 months.'],
  prn: ['IAS 37 · IAS 19', 'Cost to restore leased stores, discounted, and long service leave.'],
  dtl: ['IAS 12', 'Tax on temporary differences, mainly revaluations, plant and provisions, shown net.'],
  eq: ['IFRS 18', 'Equity of the owners and the minority. It must equal total assets less total liabilities.'],
};
const SUMS = { gp: ['rev', 'cos'], op: D.OPL, pbf: D.PLL.slice(0, 10), pbt: D.PLL.slice(0, 13), np: D.PLL, oci: D.OCI, tci: [...D.PLL, ...D.OCI] };
const NOTE = { rev: 2, op: 1, oox: 1, cos: 3, sell: 3, ga: 3, rd: 3, tax: 4, ppe: 6, rou: 7, len: 7, lec: 7, intlea: 7, ar: 8, ecl: 8, prc: 9, prn: 9, unw: 9, boc: 10, bon: 10, intbor: 10 };

/* balances in presentation sign (assets +, liabilities +) at a month end */
const CA = ['cash', 'ar', 'inv', 'oca', 'txa'], NCA = ['ppe', 'rou', 'gw', 'int', 'aso'], CLI = ['ap', 'cl', 'ebc', 'txp', 'prc', 'boc', 'lec'], NCL = ['bon', 'len', 'prn', 'dtl'];
const raw = (l, i) => D.accs(l).reduce((t, a) => t + D.balA(a, i), 0);
const memo = new Map();
const bs = (l, i) => { const key = l + i; if (memo.has(key)) return memo.get(key); let v; if (l === 'txa') v = Math.max(0, raw('txp', i)); else if (l === 'txp') v = Math.max(0, -raw('txp', i)); else v = CLI.includes(l) || NCL.includes(l) ? -raw(l, i) : raw(l, i); memo.set(key, v); return v; };
const bsum = (ls, i) => ls.reduce((t, l) => t + bs(l, i), 0);
const TA = i => bsum([...CA, ...NCA], i), TL = i => bsum([...CLI, ...NCL], i), EQT = i => { const e = D.eq(i); return e.cap + e.res + e.re + e.nci; };
const debt = i => bsum(['boc', 'bon', 'lec', 'len'], i);
const fl = (l, a, b, co = null) => SUMS[l] ? D.plsum(SUMS[l], a, b, co) : D.flow(l, a, b, co);
const accF = (list, a, b, co = null) => -list.reduce((t, x) => t + D.flowA(x, a, b, co), 0);
const DEP = Object.values(A).filter(x => x.nat === 'dep').map(x => x.c);
const adjOp = (a, b, co = null) => fl('op', a, b, co) - accF([6510, 6520], a, b, co);

/* ---------- cash flow statement ---------- */
const CFWC = [['Trade receivables', [1100, 1110]], ['Inventories', [1200]], ['Prepayments', [1300]], ['Trade and other payables', [2000, 2010]], ['Contract and refund liabilities', [2100, 2110]], ['Employee benefits and provisions', [2200, 2710, 2400, 2410]]];
const cf = (a, b) => { const c = D.cashBy(a, b), g = x => c[x] || 0; const o = { c, g, op: fl('op', a, b), dep: -accF(DEP, a, b), imp: -accF([6520], a, b), sbp: -accF([6320], a, b), gain: -accF([4520], a, b), wc: CFWC.map(([n, as]) => [n, D.wcMove(as, a, b)]) };
  o.gen = o.op + o.dep + o.imp + o.sbp + o.gain + o.wc.reduce((t, x) => t + x[1], 0); o.direct = g('cust') + g('emp') + g('sup'); o.tax = g('tax'); o.cfo = o.gen + o.tax;
  o.cfi = g('ppe') + g('intg') + g('disp') + g('iinc') + g('adiv'); o.cff = g('draw') + g('repay') + g('lease') + g('int') + g('div') + g('ndiv'); o.net = o.cfo + o.cfi + o.cff; o.fx = g('fx'); o.open = bs('cash', a - 1); o.close = o.open + o.net + o.fx; return o; };

/* ---------- small charts ---------- */
const rowTip = r => T(r);
function columns(el, W, H, o) {          // signed columns, one or two series, optional onClick
  const all = o.series.flatMap(s => s.v), hi = Math.max(0, ...all), lo = Math.min(0, ...all), sp = (hi - lo) || 1, L = 58, Tp = o.legend ? 28 : 10, Bt = 24, ch = H - Tp - Bt, y = v => Tp + (hi - v) / sp * ch * .94 + ch * .03, bw = (W - L - 8) / o.cats.length;
  let s = `<svg width="${W}" height="${H}" class="ch" role="img" aria-label="${esc(o.aria || '')}">`;
  if (o.legend) { let x = L; o.series.forEach(se => { s += `<rect x="${x}" y="6" width="10" height="10" rx="2" fill="${se.color}"/><text x="${x + 15}" y="15" class="lg">${esc(se.name)}</text>`; x += 34 + se.name.length * 6.6; }); }
  const st = [1, 2, 2.5, 5, 10].map(m => m * Math.pow(10, Math.floor(Math.log10(sp / 4)))).find(x => sp / x <= 5) || sp / 4;
  for (let g = Math.ceil(lo / st) * st; g <= hi + 1; g += st) s += `<line x1="${L}" x2="${W - 8}" y1="${y(g)}" y2="${y(g)}" class="grid"${Math.abs(g) < 1 ? ' style="stroke:#9CA3AF"' : ''}/><text x="${L - 8}" y="${y(g) + 4}" text-anchor="end" class="ax">${esc(Math.abs(g) < 1 ? '0' : o.fmt ? o.fmt(g) : (g / 1e6).toFixed(Math.abs(st) < 1e6 ? 1 : 0) + 'M')}</text>`;
  const n = o.series.length, w = Math.min(46, bw * .7 / n);
  o.cats.forEach((c, i) => { const cx = L + bw * (i + .5);
    o.series.forEach((se, j) => { const v = se.v[i]; if (v == null) return; const x = cx - w * n / 2 + j * w, y0 = y(Math.max(0, v)), h = Math.max(1, Math.abs(y(v) - y(0))); s += `<rect x="${x + .5}" y="${y0}" width="${Math.max(1, w - 1.5)}" height="${h}" rx="1.5" fill="${se.neg && v < 0 ? se.neg : se.color}" class="hit" data-i="${i}" style="${o.sel != null && o.sel !== i ? 'opacity:.45' : ''}" data-tip="${rowTip([[o.full ? o.full[i] : c, ''], ...o.series.filter(q => q.v[i] != null).map(q => [q.name, dollars(q.v[i])])])}"/>`; });
    if (o.cats.length <= 14 || i % 3 === 0) s += `<text x="${cx}" y="${H - 6}" text-anchor="middle" class="ax">${esc(c)}</text>`; });
  el.innerHTML = s + '</svg>';
  if (o.onClick) el.querySelectorAll('.hit').forEach(r => { r.style.cursor = 'pointer'; r.onclick = e => { e.stopPropagation(); o.onClick(+r.dataset.i); }; });
}
function line(el, W, H, o) {
  const all = o.v, hi = Math.max(...all), lo = Math.min(0, ...all), L = 58, ch = H - 34, x = i => L + (W - L - 14) * i / (all.length - 1), y = v => 8 + (hi - v) / ((hi - lo) || 1) * ch;
  let s = `<svg width="${W}" height="${H}" class="ch" role="img" aria-label="${esc(o.aria || '')}">`;
  for (let g = 0; g <= 3; g++) { const v = lo + (hi - lo) * g / 3; s += `<line x1="${L}" x2="${W - 14}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="ax">${(v / 1e6).toFixed(1)}M</text>`; }
  s += `<path d="M${all.map((v, i) => x(i) + ',' + y(v)).join('L')}" fill="none" stroke="${BLUE}" stroke-width="2.2"/>`;
  all.forEach((v, i) => { s += `<circle cx="${x(i)}" cy="${y(v)}" r="${i === all.length - 1 ? 4 : 2.5}" fill="${BLUE}"/><rect x="${x(i) - 7}" y="0" width="14" height="${H - 24}" fill="transparent" data-tip="${rowTip([[o.full[i], dollars(v)]])}"/>`; if (i % 3 === 0) s += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="ax">${esc(o.cats[i])}</text>`; });
  el.innerHTML = s + '</svg>';
}
function hdiv(el, W, H, o) {             // diverging horizontal bars, labels on the left
  const mx = Math.max(1, ...o.items.map(i => Math.abs(i.v))), L = o.left || 270, mid = L + (W - L) / 2, half = (W - L) / 2 - 74, rh = H / o.items.length;
  let s = `<svg width="${W}" height="${H}" class="ch"><line x1="${mid}" x2="${mid}" y1="0" y2="${H}" stroke="#9CA3AF"/>`;
  o.items.forEach((it, i) => { const w = Math.abs(it.v) / mx * half, y = i * rh + rh * .2; s += `<g class="hit" data-i="${i}" style="cursor:pointer" data-tip="${rowTip(it.tip || [[it.label, dollars(it.v)]])}"><rect x="0" y="${i * rh}" width="${W}" height="${rh}" fill="transparent"/><text x="0" y="${i * rh + rh / 2 + 4}" class="lg" style="font-size:13px">${esc(it.label)}</text><rect x="${it.v < 0 ? mid - w : mid}" y="${y}" width="${Math.max(1, w)}" height="${rh * .6}" rx="2" fill="${it.v < 0 ? BAD : GOOD}"/><text x="${it.v < 0 ? mid - w - 7 : mid + w + 7}" y="${i * rh + rh / 2 + 4}" text-anchor="${it.v < 0 ? 'end' : 'start'}" class="dl">${dk(it.v)}</text></g>`; });
  el.innerHTML = s + '</svg>';
  if (o.onClick) el.querySelectorAll('.hit').forEach(g => g.onclick = e => { e.stopPropagation(); o.onClick(o.items[+g.dataset.i]); });
}
function waterfall(el, W, H, steps, onClick) {   // steps: {label, v, total}
  let run = 0; const pts = steps.map(s => { const a = s.total ? 0 : run, b = s.total ? s.v : run + s.v; run = b; return [a, b]; }), hi = Math.max(0, ...pts.flat()), lo = Math.min(0, ...pts.flat()), B0 = 66, y = v => 22 + (hi - v) / ((hi - lo) || 1) * (H - B0 - 36), bw = W / steps.length;
  let s = `<svg width="${W}" height="${H}" class="ch"><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="#9CA3AF"/>`;
  steps.forEach((st, i) => { const [a, b] = pts[i], top = y(Math.max(a, b)), h = Math.max(2, Math.abs(y(a) - y(b))), c = st.total ? NAVY : st.v >= 0 ? GOOD : BAD, x = i * bw + bw * .14, w = bw * .72;
    if (i < steps.length - 1) s += `<line x1="${x + w}" x2="${x + bw}" y1="${y(b)}" y2="${y(b)}" stroke="#C9D4E3"/>`;
    s += `<g class="hit" data-i="${i}" style="${st.key ? 'cursor:pointer' : ''}" data-tip="${rowTip([[st.full || st.label, (st.total ? k : dk)(st.v) + 'k']])}"><rect x="${x}" y="${top}" width="${w}" height="${h}" rx="2" fill="${c}"/><text x="${x + w / 2}" y="${top - 6}" text-anchor="middle" class="dl">${st.total ? k(st.v) : dk(st.v)}</text></g>`;
    const words = st.label.split(' '), lines = ['']; words.forEach(q => { if ((lines[lines.length - 1] + ' ' + q).length > 13 && lines[lines.length - 1]) lines.push(q); else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + q).trim(); });
    lines.slice(0, 3).forEach((q, j) => s += `<text x="${x + w / 2}" y="${H - B0 + 24 + j * 14}" text-anchor="middle" class="ax">${esc(q)}</text>`); });
  el.innerHTML = s + '</svg>';
  if (onClick) el.querySelectorAll('.hit').forEach(g => g.onclick = e => { e.stopPropagation(); const q = steps[+g.dataset.i]; if (q.key) onClick(q.key); });
}

/* ---------- expandable tree: rows {id, label, lvl, kids, tot, vals[], open?, acc} ---------- */
function tree(el, ctx, o) {
  const ex = S.exp[ctx.id] || (S.exp[ctx.id] = new Set(o.expand || []));
  const out = [], walk = (rs, lvl) => rs.forEach(r => { const kids = r.kids && r.kids.length, open = kids && ex.has(r.id);
    out.push(`<tr class="${r.tot ? 'sum' : 'l' + lvl}"><th style="padding-left:${8 + lvl * 18}px">${kids ? `<button class="tg" data-k="${r.id}" aria-expanded="${open}" aria-label="${open ? 'Collapse' : 'Expand'} ${esc(r.label)}">${open ? '−' : '+'}</button>` : r.tot ? '' : '<span class="tg-sp"></span>'}${r.acc ? `<button class="lka" data-acc="${r.acc}">${esc(r.label)}</button>` : esc(r.label)}</th>${r.vals.map((v, i) => { const c = o.cols[i], x = c.cell(v, r); return `<td class="r" style="${x[1] || ''}">${esc(x[0])}</td>`; }).join('')}</tr>`);
    if (open) walk(r.kids, lvl + 1); });
  walk(o.rows, 0);
  el.innerHTML = `<div class="scroll mx-w"><table class="mx fs"><thead>${o.group || ''}<tr><th class="corner">${esc(o.first)}</th>${o.cols.map(c => `<th class="r">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${out.join('')}</tbody></table></div>`;
  el.querySelectorAll('.tg').forEach(b => b.onclick = e => { e.stopPropagation(); ex.has(b.dataset.k) ? ex.delete(b.dataset.k) : ex.add(b.dataset.k); draw(); });
  el.querySelectorAll('.lka').forEach(b => b.onclick = e => { e.stopPropagation(); o.onAcc(+b.dataset.acc); });
}
const amt = { cell: v => [k(v), ''] };
const varc = (label, isP) => ({ label, cell: v => { if (!v) return ['', '']; const [d, p, good] = v, big = Math.abs(d) >= 1e5 && p != null && Math.abs(p) >= .1; return [isP ? cp(p) : dk(d), (good === 0 ? '' : `color:${d * good >= 0 ? GOOD : BAD};`) + (big && good ? `background:${d * good > 0 ? '#DDF2E3' : '#FBE0DD'}` : big ? 'background:#EAF0F7' : '')]; } });

/* ---------- drill to journal entries ---------- */
const accLabel = a => a + ' ' + A[a].n, ACCS = Object.keys(A).map(Number).filter(a => A[a] && D.J.some(j => j.lines.some(l => l[0] === a))).map(accLabel);
const PERIODS = [...['2027', '2026', '2025', '2024'].map(y => 'Year to June ' + y), ...M.map(m => m.label).reverse()];
const drill = (a, per) => { f().acct = new Set([accLabel(a)]); f().eper = new Set([per]); f().jn = null; go('fs', PG.entries); };

/* ---------- page furniture ---------- */
const PAGES = ['Summary', 'Scorecard', 'P&L analysis', 'P&L by month', 'Segments', 'Balance analysis', 'Financial position', 'Profit or loss', 'Changes in equity', 'Cash flows', 'Notes', 'Journal entries'];
const PG = { summary: 0, score: 1, pla: 2, month: 3, seg: 4, bsa: 5, sfp: 6, pl: 7, soce: 8, cf: 9, notes: 10, entries: 11 };
const base = (pi, title, sub) => [
  { type: 'nav', x: 0, y: 0, w: 1600, h: 52, pad: 0, cls: 'fsbar', render: el => { el.innerHTML = `<div class="fsnav"><b>Arden Ridge Outdoor Group</b>${PAGES.map((p, i) => `${i === 6 ? '<i>Statements</i>' : i === 0 ? '<i>Analysis</i>' : ''}<button class="${i === pi ? 'on' : ''}" data-i="${i}">${esc(p)}</button>`).join('')}</div>`; el.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); go('fs', +b.dataset.i); }); } },
  { type: 'textbox', x: 32, y: 66, w: 760, h: 56, pad: 0, render: el => { el.innerHTML = `<div class="hd-t">${esc(title)}</div><div class="hd-s">${esc(sub)}</div>`; } }
];
const SLI = (key, label, x, w, o) => Object.assign({ type: 'slicer', key, label, x, y: 64, w, h: 58, pad: 0, noFilter: true, cls: 'fsl' }, o);
const slMonth = (x = 1368) => SLI('fmonth', 'Month', x, 200, { single: true, def: M[LAST].label, values: () => MSEL });
const slYear = (x = 1428) => SLI('fyear', 'Year ended 30 June', x, 140, { single: true, def: '2026', values: () => ['2026', '2025'] });
const slEnt = x => SLI('ent', 'Entity', x, 230, { values: () => ENTS }), slSeg = x => SLI('seg', 'Segment', x, 170, { values: () => SEGS });

/* ===================== 1. SUMMARY ===================== */
const ytd = ctx => { const i = mIdx(ctx), a = i - M[i].p; return { i, a, b: i, pa: a - 12, pb: i - 12, m: M[i] }; };
const cardsPL = [
  ['Revenue', (a, b, c) => fl('rev', a, b, c), 'k', 1], ['Gross margin', (a, b, c) => fl('gp', a, b, c) / fl('rev', a, b, c), 'p', 1], ['Operating profit', (a, b, c) => fl('op', a, b, c), 'k', 1],
  ['Adjusted operating profit', (a, b, c) => adjOp(a, b, c), 'k', 1], ['Operating margin', (a, b, c) => fl('op', a, b, c) / fl('rev', a, b, c), 'p', 1], ['Profit after tax', (a, b, c) => fl('np', a, b, c), 'k', 1]];
const cardsBS = [
  ['Cash', i => bs('cash', i), 'k', 1], ['Working capital', i => bsum(CA, i) - bsum(CLI, i), 'k', 1], ['Current ratio', i => bsum(CA, i) / bsum(CLI, i), 'x', 1],
  ['Inventory days', i => i < 11 ? NaN : bs('inv', i) / (-accF([5010, 5040], i - 11, i)) * 365, 'd', -1], ['Net debt with leases', i => debt(i) - bs('cash', i), 'k', -1], ['Net assets', i => EQT(i), 'k', 1]];
const cv = (v, t) => !isFinite(v) ? 'n/a' : t === 'k' ? mil(v) : t === 'p' ? pc(v) : t === 'x' ? v.toFixed(2) + 'x' : Math.round(v) + ' days';
const cd = (a, b, t) => { const d = a - b; return !isFinite(d) ? '' : t === 'k' ? `${dk(d)}k${chg(a, b) != null ? ' (' + cp(chg(a, b)) + ')' : ''}` : t === 'p' ? `${d >= 0 ? '+' : '−'}${Math.abs(d * 100).toFixed(1)} pts` : t === 'x' ? `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(2)}x` : `${d >= 0 ? '+' : '−'}${Math.abs(Math.round(d))} days`; };
const fcard = (el, label, a, b, t, good, vs, x) => { const d = (a - b) * good; el.innerHTML = `<div class="fc"><span>${esc(label)}</span><b>${esc(cv(a, t))}</b>${isFinite(a) && !isFinite(b) ? '<small>No earlier figure to compare</small>' : isFinite(a) ? `<em style="color:${Math.abs(a - b) < 1e-9 ? GREY : d > 0 ? GOOD : BAD}">${esc(cd(a, b, t))}</em><small>${esc(vs)}</small>` : '<small>No revenue in this selection</small>'}</div>`; };
const moves = (a, b, pa, pb, co) => D.PLL.map(l => ({ l, label: LN[l], v: fl(l, a, b, co) - fl(l, pa, pb, co), now: fl(l, a, b, co), was: fl(l, pa, pb, co) })).sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
const say = list => `<ul class="say">${list.map(x => `<li>${x}</li>`).join('')}</ul>`;
const bk = v => `<b>${esc(v)}</b>`;
const P0 = { name: 'Summary', visuals: [...base(0, 'Management summary', 'Year to date against the same months last year. Pick a month, an entity or a segment.'),
  slEnt(920), slSeg(1166), slMonth(),
  { type: 'textbox', x: 32, y: 132, w: 1536, h: 26, pad: 0, render: (el, ctx) => { const t = ytd(ctx); el.innerHTML = `<div class="band">Profit or loss · 1 July to ${t.m.last} ${t.m.label} · ${esc(coText())}</div>`; } },
  ...cardsPL.map((c, n) => ({ type: 'card', x: 32 + n * 258, y: 166, w: 246, h: 116, pad: 24, cls: 'fcv', render: (el, ctx) => { const t = ytd(ctx), co = combos(); fcard(el, c[0], c[1](t.a, t.b, co), c[1](t.pa, t.pb, co), c[2], c[3], 'vs same months last year'); } })),
  { type: 'textbox', x: 32, y: 294, w: 1536, h: 26, pad: 0, render: (el, ctx) => { const t = ytd(ctx); el.innerHTML = `<div class="band">Financial position · at ${t.m.last} ${t.m.label} · whole group</div>`; } },
  ...cardsBS.map((c, n) => ({ type: 'card', x: 32 + n * 258, y: 328, w: 246, h: 116, pad: 24, cls: 'fcv', render: (el, ctx) => { const t = ytd(ctx); fcard(el, c[0], c[1](t.i), c[1](t.i - 12), c[2], c[3], 'vs a year earlier'); } })),
  { type: 'text', title: 'What the profit or loss says', x: 32, y: 458, w: 762, h: 240, render: (el, ctx) => { const t = ytd(ctx), co = combos(), np = fl('np', t.a, t.b, co), pnp = fl('np', t.pa, t.pb, co), ad = adjOp(t.a, t.b, co), pad = adjOp(t.pa, t.pb, co), mv = moves(t.a, t.b, t.pa, t.pb, co).filter(x => Math.abs(x.v) >= 500), up = mv.filter(x => x.v > 0).slice(0, 3), dn = mv.filter(x => x.v < 0).slice(0, 3), g = l => l.map(x => `${esc(x.label.toLowerCase())} ${bk(mil(Math.abs(x.v)).replace('$0.0M', '<$0.1M'))}`).join(', ');
    el.innerHTML = say([`${np < 0 ? 'Loss' : 'Profit'} after tax is ${bk(mil(np))}, ${np >= pnp ? 'up' : 'down'} ${bk(mil(Math.abs(np - pnp)))} on the same months last year.`, `Without restructuring and store impairment, operating profit is ${bk(mil(ad))}, ${ad >= pad ? 'up' : 'down'} ${bk(mil(Math.abs(ad - pad)))}.`, up.length ? `Helped by: ${g(up)}.` : 'No line improved.', dn.length ? `Held back by: ${g(dn)}.` : 'No line got worse.']); } },
  { type: 'text', title: 'What the balance sheet says', x: 806, y: 458, w: 762, h: 240, render: (el, ctx) => { const { i } = ytd(ctx), j = i - 12, c = bs('cash', i), pc0 = bs('cash', j), mv = [...CA, ...NCA, ...CLI, ...NCL].filter(l => l !== 'cash').map(l => ({ l, v: bs(l, i) - bs(l, j) })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 3), nd = debt(i) - c, g = debt(i) / (debt(i) + EQT(i));
    el.innerHTML = say([`Cash is ${bk(mil(c))}, ${c >= pc0 ? 'up' : 'down'} ${bk(mil(Math.abs(c - pc0)))} on a year earlier.`, `Current assets cover current liabilities ${bk((bsum(CA, i) / bsum(CLI, i)).toFixed(2))} times (${(bsum(CA, j) / bsum(CLI, j)).toFixed(2)} a year earlier).`, `Net debt with leases is ${bk(mil(nd))}; gearing is ${bk(pc(g))}.`, `Biggest movements: ${mv.map(x => `${esc(LN[x.l].toLowerCase())} ${x.v >= 0 ? 'up' : 'down'} ${bk(mil(Math.abs(x.v)))}`).join(', ')}.`]); } },
  { type: 'bars', title: 'Where to look: the six biggest movements in profit, year to date ($\'000) · click a bar for the accounts', x: 32, y: 712, w: 762, h: 272, render: (el, ctx) => { const t = ytd(ctx); hdiv(el, ctx.w, ctx.h, { items: moves(t.a, t.b, t.pa, t.pb, combos()).slice(0, 6).map(x => Object.assign(x, { tip: [[x.label, ''], ['This year', dollars(x.now)], ['Last year', dollars(x.was)], ['Effect on profit', dk(x.v) + 'k']] })), onClick: it => { const id = 'fs-2-' + P2.visuals.findIndex(v => v.type === 'matrix'); S.exp[id] = new Set(['s0', 's1', 's2', 's3', it.l]); go('fs', PG.pla); } }); } },
  { type: 'cols', title: 'Operating profit by month, this year and last year', x: 806, y: 712, w: 762, h: 272, render: (el, ctx) => { const t = ytd(ctx), co = combos(), cs = M.slice(t.a, t.a + 12); const cats = MONF; columns(el, ctx.w, ctx.h, { cats, full: cats, legend: true, aria: 'Operating profit by month', series: [{ name: 'Last year', color: PALE, v: cats.map((_, p) => fl('op', t.pa + p, t.pa + p, co)) }, { name: 'This year', color: NAVY, v: cats.map((_, p) => t.a + p <= t.b ? fl('op', t.a + p, t.a + p, co) : null) }], onClick: p => { if (t.a + p <= LAST) { f().fmonth = new Set([M[t.a + p].label]); draw(); } } }); } }
] };
const MONF = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

/* ===================== 2. SCORECARD ===================== */
const avgish = 365;
const KPI = [
  ['Performance', 'Revenue', 'k', 1, y => fl('rev', ...yRange(y))], ['Performance', 'Operating profit', 'k', 1, y => fl('op', ...yRange(y))], ['Performance', 'Adjusted operating profit', 'k', 1, y => adjOp(...yRange(y))], ['Performance', 'Adjusted EBITDA', 'k', 1, y => adjOp(...yRange(y)) - accF(DEP, ...yRange(y))], ['Performance', 'Profit for the year', 'k', 1, y => fl('np', ...yRange(y))],
  ['Margins', 'Gross margin', 'p', 1, y => fl('gp', ...yRange(y)) / fl('rev', ...yRange(y))], ['Margins', 'Operating margin', 'p', 1, y => fl('op', ...yRange(y)) / fl('rev', ...yRange(y))], ['Margins', 'Selling costs to revenue', 'p', -1, y => -fl('sell', ...yRange(y)) / fl('rev', ...yRange(y))], ['Margins', 'Head office costs to revenue', 'p', -1, y => -fl('ga', ...yRange(y)) / fl('rev', ...yRange(y))],
  ['Working capital', 'Inventory days', 'd', -1, y => cardsBS[3][1](yRange(y)[1])], ['Working capital', 'Receivable days (wholesale)', 'd', -1, y => bs('ar', yRange(y)[1]) / accF([4010], ...yRange(y), new Set([0])) * avgish], ['Working capital', 'Payable days', 'd', 0, y => { const [a, b] = yRange(y); let p = 0; for (const j of D.J) if (j.type === 'pur' && j.m >= a && j.m <= b) p += j.lines[0][1]; return bs('ap', b) / p * avgish; }], ['Working capital', 'Current ratio', 'x', 1, y => cardsBS[2][1](yRange(y)[1])],
  ['Funding', 'Net debt with leases', 'k', -1, y => cardsBS[4][1](yRange(y)[1])], ['Funding', 'Net debt to adjusted EBITDA', 'x', -1, y => cardsBS[4][1](yRange(y)[1]) / (adjOp(...yRange(y)) - accF(DEP, ...yRange(y)))], ['Funding', 'Interest cover (adjusted)', 'x', 1, y => adjOp(...yRange(y)) / -(fl('intbor', ...yRange(y)) + fl('intlea', ...yRange(y)))], ['Funding', 'Gearing: debt to debt plus equity', 'p', -1, y => debt(yRange(y)[1]) / (debt(yRange(y)[1]) + EQT(yRange(y)[1]))],
  ['Returns and cash', 'Return on capital employed (adjusted)', 'p', 1, y => adjOp(...yRange(y)) / (debt(yRange(y)[1]) + EQT(yRange(y)[1]))], ['Returns and cash', 'Return on equity', 'p', 1, y => fl('np', ...yRange(y)) / EQT(yRange(y)[1])], ['Returns and cash', 'Net cash from operating activities', 'k', 1, y => cf(...yRange(y)).cfo], ['Returns and cash', 'Free cash flow after leases and interest', 'k', 1, y => { const c = cf(...yRange(y)); return c.cfo + c.g('ppe') + c.g('intg') + c.g('lease') + c.g('int'); }]
];
const kv = (v, t) => t === 'k' ? k(v) : cv(v, t);
const P1 = { name: 'Scorecard', visuals: [...base(1, 'Scorecard and profit bridge', 'Full-year ratios against the year before. Amounts in $\'000.'), slYear(),
  { type: 'text', title: 'Management scorecard', x: 32, y: 134, w: 830, h: 850, render: (el, ctx) => { const y = yr(ctx); let last = ''; el.innerHTML = `<div class="scroll"><table class="mx fs kpi"><thead><tr><th class="corner">Measure</th><th class="r">${y}</th><th class="r">${y - 1}</th><th class="r">Change</th></tr></thead><tbody>${KPI.map(([ar, n, t, g, fn]) => { const a = fn(y), b = fn(y - 1), d = (a - b) * g, h = ar !== last ? `<tr class="kh"><th colspan="4">${esc(ar)}</th></tr>` : ''; last = ar; return h + `<tr><th>${esc(n)}</th><td class="r b">${esc(kv(a, t))}</td><td class="r">${esc(kv(b, t))}</td><td class="r" style="color:${g === 0 || d === 0 ? INK : d > 0 ? GOOD : BAD}">${esc(t === 'k' ? dk(a - b) + (chg(a, b) != null ? ' (' + cp(chg(a, b)) + ')' : '') : cd(a, b, t))}</td></tr>`; }).join('')}</tbody></table></div>`; } },
  { type: 'cols', title: 'Why profit changed ($\'000) · click a bar for the accounts behind it', x: 874, y: 134, w: 694, h: 440, render: (el, ctx) => { const y = yr(ctx), [a, b] = yRange(y), mv = moves(a, b, a - 12, b - 12, null), top = mv.slice(0, 6).sort((p, q) => D.PLL.indexOf(p.l) - D.PLL.indexOf(q.l)), rest = mv.slice(6).reduce((t, x) => t + x.v, 0); const sh = { rev: 'Revenue', cos: 'Cost of sales', sell: 'Selling costs', ga: 'Admin costs', oox: 'Other operating', tax: 'Income tax', ecl: 'Credit losses', ooi: 'Other income', intbor: 'Loan interest', intlea: 'Lease interest', rd: 'R&D', assoc: 'Associate', intinc: 'Interest income', unw: 'Unwinding' };
    waterfall(el, ctx.w, ctx.h, [{ label: 'Profit ' + (y - 1), v: fl('np', a - 12, b - 12), total: 1 }, ...top.map(x => ({ label: sh[x.l], full: x.label, v: x.v, key: x.l })), { label: 'All other lines', v: rest }, { label: 'Profit ' + y, v: fl('np', a, b), total: 1 }], key => { f().sel = key; go('fs', PG.pl); }); } },
  { type: 'text', title: 'Reading the year', x: 874, y: 588, w: 694, h: 180, render: (el, ctx) => { const y = yr(ctx), [a, b] = yRange(y), c = cf(a, b), one = -accF([6510, 6520], a, b), gm = fl('gp', a, b) / fl('rev', a, b), pg = fl('gp', a - 12, b - 12) / fl('rev', a - 12, b - 12), id = cardsBS[3][1](b), pid = cardsBS[3][1](b - 12);
    el.innerHTML = say([`Revenue ${fl('rev', a, b) >= fl('rev', a - 12, b - 12) ? 'grew' : 'fell'} ${bk(pc(Math.abs(chg(fl('rev', a, b), fl('rev', a - 12, b - 12)))))}, but gross margin moved ${bk(cd(gm, pg, 'p'))} to ${bk(pc(gm))}.`.replace(', but', gm < pg ? ', but' : ', and'), one > 0 ? `One-off restructuring and impairment took ${bk(mil(one))} out of operating profit.` : 'There were no restructuring costs this year.', `Inventory days went from ${bk(Math.round(pid))} to ${bk(Math.round(id))}; operating activities produced ${bk(mil(c.cfo))} of cash.`]); } },
  { type: 'line', title: 'Cash at month end, last 24 months', x: 874, y: 782, w: 694, h: 202, render: (el, ctx) => { const b = yRange(yr(ctx))[1], is = Array.from({ length: 24 }, (_, q) => b - 23 + q); line(el, ctx.w, ctx.h, { v: is.map(i => bs('cash', i)), cats: is.map(i => M[i].short), full: is.map(i => M[i].label), aria: 'Cash at month end' }); } }
] };

/* ===================== 3. P&L ANALYSIS ===================== */
const SECT = [['s0', 'Operating', D.OPL, 'op', 'Operating profit'], ['s1', 'Investing', ['assoc', 'intinc'], 'pbf', 'Profit before financing and income taxes'], ['s2', 'Financing', ['intbor', 'intlea', 'unw'], 'pbt', 'Profit before income tax'], ['s3', 'Income tax', ['tax'], 'np', 'Profit']];
const plTree = vals => SECT.flatMap(([id, n, ls, sum, sl]) => [{ id, label: n, vals: vals(q => ls.reduce((t, l) => t + q(l), 0)), kids: ls.map(l => ({ id: l, label: LN[l], vals: vals(q => q(l)), kids: D.accs(l).map(a => ({ id: 'a' + a, label: accLabel(a), acc: a, vals: vals(q => q(a)) })) })) }, { id: 't' + sum, label: sl, tot: 1, vals: vals(q => q(sum)) }]);
const qf = (a, b, co) => q => typeof q === 'number' ? accF([q], a, b, co) : fl(q, a, b, co);
const P2 = { name: 'P&L analysis', visuals: [...base(2, 'Profit or loss analysis', 'Expand a line to its accounts, then click an account to see its journal entries. $\'000; costs in brackets.'),
  slEnt(920), slSeg(1166), slMonth(),
  { type: 'matrix', x: 32, y: 134, w: 1536, h: 806, render: (el, ctx) => { const t = ytd(ctx), co = combos(), q = [qf(t.i, t.i, co), qf(t.i - 1, t.i - 1, co), qf(t.a, t.b, co), qf(t.pa, t.pb, co)];
    const vals = pick => { const [m, pm, y, py] = q.map(x => pick(x)); const v1 = [m - pm, chg(m, pm), 1], v2 = [y - py, chg(y, py), 1]; return [m, pm, v1, v1, y, py, v2, v2]; };
    tree(el, ctx, { first: 'Line and account', expand: ['s0', 's1', 's2', 's3'], rows: plTree(vals), onAcc: a => drill(a, t.m.label), group: `<tr class="gh"><th class="corner"></th><th colspan="4">${t.m.label} against ${M[t.i - 1].label}</th><th colspan="4">Year to date against last year</th></tr>`,
      cols: [Object.assign({ label: 'Month' }, amt), Object.assign({ label: 'Prior month' }, amt), varc('Change'), varc('%', 1), Object.assign({ label: 'Year to date' }, amt), Object.assign({ label: 'Last year' }, amt), varc('Change'), varc('%', 1)] }); } },
  { type: 'textbox', x: 32, y: 950, w: 1536, h: 34, pad: 0, render: el => { el.innerHTML = `<div class="fnote"><span class="sw" style="background:#DDF2E3"></span>better and <span class="sw" style="background:#FBE0DD"></span>worse for profit: shaded only when the change is at least $100k and 10%.</div>`; } }
] };

/* ===================== 4. P&L BY MONTH ===================== */
const P3 = { name: 'P&L by month', visuals: [...base(3, 'Profit or loss by month', 'Twelve months across. Shading marks changes worth a question.'),
  SLI('show', 'Show', 632, 150, { single: true, def: 'Amount', values: () => ['Amount', 'Change', 'Change %'] }), SLI('cmp', 'Compare with', 798, 190, { single: true, def: 'Previous month', values: () => ['Previous month', 'Same month last year'] }), slEnt(1004), slSeg(1250),
  SLI('mfy', 'Year to June', 1436, 132, { single: true, def: '2026', values: () => ['2027', '2026', '2025'] }),
  { type: 'matrix', x: 32, y: 134, w: 1536, h: 596, render: (el, ctx) => { const y = +single(ctx, 'mfy', '2026'), [a, b0] = yRange(y), b = Math.min(b0, LAST), co = combos(), lag = single(ctx, 'cmp', 'Previous month') === 'Previous month' ? 1 : 12, show = single(ctx, 'show', 'Amount'), is = []; for (let i = a; i <= b; i++) is.push(i);
    const cell = v => { const [n, p] = v, d = n - p, c = chg(n, p), big = Math.abs(d) >= 1e5 && c != null && Math.abs(c) >= .1; return [show === 'Amount' ? k(n) : show === 'Change' ? dk(d) : cp(c), (big ? `background:${d > 0 ? '#DDF2E3' : '#FBE0DD'};` : '') + (show !== 'Amount' ? `color:${d >= 0 ? GOOD : BAD}` : '')]; };
    const vals = pick => [...is.map(i => [pick(qf(i, i, co)), pick(qf(i - lag, i - lag, co))]), pick(qf(a, b, co))];
    tree(el, ctx, { first: 'Line and account', expand: ['s0'], rows: plTree(vals), onAcc: q => drill(q, 'Year to June ' + y), cols: [...is.map(i => ({ label: M[i].short + ' ' + String(M[i].y).slice(2), cell })), Object.assign({ label: b < b0 ? 'To date' : 'Year' }, amt)] }); } },
  { type: 'cols', title: 'Profit after tax by month · click a month to open it in the P&L analysis', x: 32, y: 742, w: 1536, h: 242, render: (el, ctx) => { const y = +single(ctx, 'mfy', '2026'), [a] = yRange(y), co = combos(); columns(el, ctx.w, ctx.h, { cats: MONF, full: MONF, legend: true, aria: 'Profit after tax by month', series: [{ name: 'Year to June ' + (y - 1), color: PALE, v: MONF.map((_, p) => fl('np', a - 12 + p, a - 12 + p, co)) }, { name: 'Year to June ' + y, color: NAVY, v: MONF.map((_, p) => a + p <= LAST ? fl('np', a + p, a + p, co) : null) }], onClick: p => { if (a + p <= LAST) { f().fmonth = new Set([M[a + p].label]); go('fs', PG.pla); } } }); } }
] };

/* ===================== 5. SEGMENTS ===================== */
const DIMS = { Segment: ['s', 'e'], Entity: ['e', 's'], Region: ['r', 's'] };
const segRows = (ctx, a, b, pa, pb) => { const [d1, d2] = DIMS[single(ctx, 'by', 'Segment')], uniq = (key, set) => [...new Set(set.map(i => CO[i][key]))], all = CO.map((_, i) => i); const row = set => { const c = new Set(set), r = fl('rev', a, b, c), g = fl('gp', a, b, c), o = fl('op', a, b, c), p = fl('op', pa, pb, c), one = -accF([6510, 6520], a, b, c); return [r, r ? fl('rev', a, b, c) / fl('rev', a, b) : 0, g, r ? g / r : null, o - g, o, r ? o / r : null, [o - p, chg(o, p), 1], one]; };
  return { d1, rows: [...uniq(d1, all).map(v => { const s = all.filter(i => CO[i][d1] === v), ks = uniq(d2, s); return { id: 'g' + v, label: v, vals: row(s), kids: ks.length > 1 ? ks.map(w => ({ id: v + w, label: w, vals: row(s.filter(i => CO[i][d2] === w)) })) : [] }; }), { id: 'tot', label: 'Group', tot: 1, vals: row(all) }], groups: uniq(d1, all), set: v => new Set(all.filter(i => CO[i][d1] === v)) }; };
const P4 = { name: 'Segments', visuals: [...base(4, 'Segment performance', 'After intercompany eliminations. Year to date, measured on operating profit (IFRS 8).'),
  SLI('by', 'Show by', 1200, 150, { single: true, def: 'Segment', values: () => Object.keys(DIMS) }), slMonth(),
  { type: 'matrix', title: 'Results by area ($\'000)', x: 32, y: 134, w: 1536, h: 420, render: (el, ctx) => { const t = ytd(ctx), g = segRows(ctx, t.a, t.b, t.pa, t.pb), P = v => [v == null ? '' : pc(v), '']; tree(el, ctx, { first: single(ctx, 'by', 'Segment'), expand: ['gStores', 'gOnline', 'gArden Ridge Retail', 'gArden Ridge New Zealand', 'gNew Zealand'], rows: g.rows, onAcc: () => {}, cols: [Object.assign({ label: 'Revenue' }, amt), { label: 'Share', cell: P }, Object.assign({ label: 'Gross profit' }, amt), { label: 'Gross margin', cell: P }, Object.assign({ label: 'Operating costs' }, amt), Object.assign({ label: 'Operating profit' }, amt), { label: 'Margin', cell: P }, varc('Against last year'), Object.assign({ label: 'One-off costs inside' }, amt)] }); } },
  { type: 'cols', title: 'Operating profit: this year to date and last year', x: 32, y: 568, w: 900, h: 416, render: (el, ctx) => { const t = ytd(ctx), g = segRows(ctx, t.a, t.b, t.pa, t.pb); columns(el, ctx.w, ctx.h, { cats: g.groups.map(x => x.replace('Arden Ridge ', '').replace(' (80%)', '')), full: g.groups, legend: true, aria: 'Operating profit by ' + g.d1, series: [{ name: 'Last year', color: PALE, v: g.groups.map(v => fl('op', t.pa, t.pb, g.set(v))) }, { name: 'This year', color: NAVY, v: g.groups.map(v => fl('op', t.a, t.b, g.set(v))) }], onClick: i => { const by = single(ctx, 'by', 'Segment'); if (by === 'Region') return; f().ent = f().seg = null; f()[by === 'Entity' ? 'ent' : 'seg'] = new Set([g.groups[i]]); go('fs', PG.pla); } }); } },
  { type: 'text', title: 'Reconciliation to profit before tax (IFRS 8)', x: 944, y: 568, w: 624, h: 416, render: (el, ctx) => { const t = ytd(ctx), H = new Set([D.HQ]), S6 = new Set([0, 1, 2, 3, 4, 5]), r = [['Segment operating profit', S6, 'op'], ['Corporate costs not allocated', H, 'op'], ['Operating profit', null, 'op', 1], ['Share of profit of associate', null, 'assoc'], ['Interest income', null, 'intinc'], ['Interest and unwinding', null, ['intbor', 'intlea', 'unw']], ['Profit before income tax', null, 'pbt', 1]], g = (l, a, b, c) => Array.isArray(l) ? D.plsum(l, a, b, c) : fl(l, a, b, c);
    el.innerHTML = `<table class="mx fs"><thead><tr><th>$'000</th><th class="r">Year to date</th><th class="r">Last year</th></tr></thead><tbody>${r.map(x => `<tr class="${x[3] ? 'sum' : ''}"><th>${x[0]}</th><td class="r">${k(g(x[2], t.a, t.b, x[1]))}</td><td class="r">${k(g(x[2], t.pa, t.pb, x[1]))}</td></tr>`).join('')}</tbody></table><p class="fnote" style="margin-top:14px">Click a bar on the left to open that segment or entity in the P&amp;L analysis. Head office costs stay in Corporate and are not spread across segments.</p>`; } }
] };

/* ===================== 6. BALANCE ANALYSIS ===================== */
const bsTree = vals => { const sec = (id, n, ls, tot, key) => [{ id, label: n, vals: vals(i => bsum(ls, i), key), kids: ls.map(l => ({ id: 'b' + l, label: LN[l].replace(' (non-current)', ''), vals: vals(i => bs(l, i), key), kids: (l === 'txa' || l === 'txp') ? [] : D.accs(l).map(a => ({ id: 'ba' + a, label: accLabel(a), acc: a, vals: vals(i => (key < 0 ? -1 : 1) * D.balA(a, i), key) })) })) }];
  const E = [['cap', 'Share capital'], ['res', 'Reserves'], ['re', 'Retained earnings'], ['nci', 'Non-controlling interests']];
  return [...sec('ca', 'Current assets', CA, 0, 1), ...sec('nca', 'Non-current assets', NCA, 0, 1), { id: 'ta', label: 'Total assets', tot: 1, vals: vals(TA, 1) }, ...sec('cli', 'Current liabilities', CLI, 0, -1), ...sec('ncl', 'Non-current liabilities', NCL, 0, -1), { id: 'tl', label: 'Total liabilities', tot: 1, vals: vals(TL, -1) }, { id: 'na', label: 'Net assets', tot: 1, vals: vals(i => TA(i) - TL(i), 1) }, { id: 'eq', label: 'Equity', vals: vals(EQT, 1), kids: E.map(([q, n]) => ({ id: 'e' + q, label: n, vals: vals(i => D.eq(i)[q], 1) })) }]; };
const P5 = { name: 'Balance analysis', visuals: [...base(5, 'Balance sheet analysis', 'Expand a line to its accounts, then click an account to see its journal entries. $\'000, whole group.'), slMonth(),
  { type: 'matrix', x: 32, y: 134, w: 1536, h: 806, render: (el, ctx) => { const i = mIdx(ctx), ye = i - M[i].p - 1, vals = (g, key) => { const n = g(i), out = [n]; [i - 1, i - 12, ye].forEach(j => { const p = g(j), v = [n - p, chg(n, p), 0]; out.push(p, v, v); }); return out; };
    tree(el, ctx, { first: 'Line and account', expand: ['ca', 'nca', 'cli', 'ncl', 'eq'], rows: bsTree(vals), onAcc: a => drill(a, M[i].label), group: `<tr class="gh"><th class="corner"></th><th></th><th colspan="3">Against last month</th><th colspan="3">Against a year earlier</th><th colspan="3">Against 30 June ${M[ye].y}</th></tr>`,
      cols: [Object.assign({ label: M[i].label }, amt), ...[M[i - 1].label, M[i - 12].label, M[ye].label].flatMap(l => [Object.assign({ label: l }, amt), varc('Change'), varc('%', 1)])] }); } },
  { type: 'textbox', x: 32, y: 950, w: 1536, h: 34, pad: 0, render: (el, ctx) => { const i = mIdx(ctx), d = TA(i) - TL(i) - EQT(i); el.innerHTML = `<div class="fnote"><span class="sw" style="background:#EAF0F7"></span>shaded when the change is at least $100k and 10%. Net assets less equity: <b style="color:${d === 0 ? GOOD : BAD}">${dollars(d)}</b> ${d === 0 ? '(balances to the dollar)' : ''}</div>`; } }
] };

/* ===================== STATEMENTS ===================== */
const stmt = (el, ctx, rows, y, heads, last = 'Change') => {
  const sel = f().sel;
  el.innerHTML = `<div class="scroll"><table class="stm"><thead><tr><th>${esc(heads)}</th><th class="n">Note</th><th class="r">${y}</th><th class="r">${y - 1}</th><th class="r">${last}</th></tr></thead><tbody>${rows.map(r => r.h ? `<tr class="h${r.h}"><th colspan="5">${esc(r.label)}</th></tr>` : `<tr class="${r.tot ? 'tot' : ''}${r.key && r.key === sel ? ' sel' : ''}"><th>${r.key ? `<button data-s="${r.key}">${esc(r.label)}</button>` : esc(r.label)}</th><td class="n">${NOTE[r.key] ? `<button data-n="${NOTE[r.key]}" aria-label="Open note ${NOTE[r.key] + 1}">${NOTE[r.key] + 1}</button>` : ''}</td><td class="r">${r.fmt ? r.fmt(r.v[0]) : k(r.v[0])}</td><td class="r p">${r.fmt ? r.fmt(r.v[1]) : k(r.v[1])}</td><td class="r c">${r.fmt || r.nc ? '' : cp(chg(r.v[0], r.v[1]))}</td></tr>`).join('')}</tbody></table></div>`;
  el.querySelectorAll('[data-s]').forEach(b => { const go1 = e => { e.stopPropagation(); f().sel = b.dataset.s; draw(); }; b.onclick = go1; b.closest('tr').onclick = go1; });
  el.querySelectorAll('[data-n]').forEach(b => b.onclick = e => { e.stopPropagation(); f().note = +b.dataset.n; go('fs', PG.notes); });
};
/* right-hand panel: what the chosen line is, its accounts and its trend */
const detail = (isBS, def) => ({ type: 'text', x: 1008, y: 134, w: 560, h: 596, cls: 'fsd', render: (el, ctx) => {
  const y = yr(ctx), [a, b] = yRange(y), valid = isBS ? [...CA, ...NCA, ...CLI, ...NCL, 'eq'] : [...D.PLL, ...D.OCI, ...Object.keys(SUMS)], s = valid.includes(f().sel) ? f().sel : def, [std, text] = INFO[s];
  const TN = { gp: 'Gross profit', op: 'Operating profit', pbf: 'Profit before financing and income taxes', pbt: 'Profit before income tax', np: 'Profit for the year', oci: 'Other comprehensive income', tci: 'Total comprehensive income', eq: 'Total equity' };
  const at = i => s === 'eq' ? EQT(i) : bs(s, i), n = isBS ? at(b) : fl(s, a, b), p = isBS ? at(b - 12) : fl(s, a - 12, b - 12);
  let parts; if (s === 'eq') { const e = D.eq(b), q = D.eq(b - 12); parts = [['Share capital', 'cap'], ['Reserves', 'res'], ['Retained earnings', 're'], ['Non-controlling interests', 'nci']].map(([l, c]) => ({ l, v: e[c], w: q[c] })); }
  else if (SUMS[s] && !isBS) parts = SUMS[s].map(l => ({ l: LN[l], key: l, v: fl(l, a, b), w: fl(l, a - 12, b - 12) }));
  else if (s === 'txa' || s === 'txp') parts = [{ l: accLabel(2300), acc: 2300, v: n, w: p }];
  else parts = D.accs(s).map(x => ({ l: accLabel(x), acc: x, v: isBS ? (CLI.includes(s) || NCL.includes(s) ? -1 : 1) * D.balA(x, b) : accF([x], a, b), w: isBS ? (CLI.includes(s) || NCL.includes(s) ? -1 : 1) * D.balA(x, b - 12) : accF([x], a - 12, b - 12) }));
  el.innerHTML = `<div class="dh"><h3>${esc(TN[s] || LN[s].replace(' (non-current)', ''))}</h3><span>${esc(std)}</span></div><p>${esc(text)}</p><div class="dn"><b>${k(n)}</b><small>$'000, ${y}</small><b class="w">${k(p)}</b><small>${y - 1}</small></div><div class="dt scroll"><table class="mx fs"><tbody>${parts.map(q => `<tr><th>${q.acc ? `<button class="lka" data-acc="${q.acc}">${esc(q.l)}</button>` : q.key ? `<button class="lka" data-l="${q.key}">${esc(q.l)}</button>` : esc(q.l)}</th><td class="r">${k(q.v)}</td><td class="r mut">${k(q.w)}</td></tr>`).join('')}</tbody></table></div><div class="dc"></div>`;
  const is = Array.from({ length: 24 }, (_, q) => b - 23 + q), W = ctx.w, box = el.querySelector('.dc'), dt = el.querySelector('.dt');
  dt.style.flex = 'none'; const CHH = Math.max(170, Math.min(300, box.offsetTop < 0 ? 170 : ctx.h - (dt.offsetTop - el.offsetTop) - dt.scrollHeight - 14)); dt.style.flex = ''; box.style.height = CHH + 'px';
  if (isBS) line(box, W, CHH, { v: is.map(at), cats: is.map(i => M[i].short), full: is.map(i => M[i].label), aria: 'Balance over 24 months' });
  else columns(box, W, CHH, { cats: is.map(i => M[i].short), full: is.map(i => M[i].label), aria: 'Monthly amounts over 24 months', series: [{ name: 'Amount', color: BLUE, neg: '#8FA3BC', v: is.map(i => fl(s, i, i)) }], fmt: v => Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1e3) + 'K' });
  el.querySelectorAll('[data-acc]').forEach(x => x.onclick = e => { e.stopPropagation(); drill(+x.dataset.acc, 'Year to June ' + y); });
  el.querySelectorAll('[data-l]').forEach(x => x.onclick = e => { e.stopPropagation(); f().sel = x.dataset.l; draw(); });
} });
const checks = list => ({ type: 'text', title: 'Does it tie?', x: 1008, y: 744, w: 560, h: 240, render: (el, ctx) => { el.innerHTML = `<ul class="tie">${list(yr(ctx)).map(([t, d]) => `<li class="${d === 0 ? 'ok' : 'no'}"><i>${d === 0 ? '✓' : '!'}</i><span>${esc(t)}</span><b>${dollars(d)}</b></li>`).join('')}</ul><p class="fnote">Differences are worked out live from ${D.J.length.toLocaleString('en-AU')} journals, in whole dollars.</p>`; } });
const SV = { type: 'table', x: 32, y: 134, w: 960, h: 850, cls: 'fsv' };
const Rw = (label, key, fn, y, o = {}) => { const [a, b] = yRange(y); return Object.assign({ label, key, v: [fn(a, b), fn(a - 12, b - 12)] }, o); };

/* 7. financial position */
const P6 = { name: 'Financial position', visuals: [...base(6, 'Statement of financial position', 'At 30 June, $\'000. Click a line to see its accounts, its trend and the standard behind it.'), slYear(),
  Object.assign({}, SV, { render: (el, ctx) => { const y = yr(ctx), L = l => Rw(LN[l].replace(' (non-current)', ''), l, (a, b) => bs(l, b), y), t = (n, fn, key) => Rw(n, key, (a, b) => fn(b), y, { tot: 1 }), show = l => l.filter(q => (q !== 'txa' && q !== 'txp') || bs(q, yRange(y)[1]) || bs(q, yRange(y)[0] - 1));
    stmt(el, ctx, [{ h: 1, label: 'Assets' }, { h: 2, label: 'Current assets' }, ...show(CA).map(L), t('Total current assets', i => bsum(CA, i)), { h: 2, label: 'Non-current assets' }, ...NCA.map(L), t('Total non-current assets', i => bsum(NCA, i)), t('Total assets', TA),
      { h: 1, label: 'Liabilities' }, { h: 2, label: 'Current liabilities' }, ...show(CLI).map(L), t('Total current liabilities', i => bsum(CLI, i)), { h: 2, label: 'Non-current liabilities' }, ...NCL.map(L), t('Total non-current liabilities', i => bsum(NCL, i)), t('Total liabilities', TL), t('Net assets', i => TA(i) - TL(i)),
      { h: 1, label: 'Equity' }, ...[['cap', 'Share capital'], ['res', 'Reserves'], ['re', 'Retained earnings']].map(([q, n]) => Rw(n, null, (a, b) => D.eq(b)[q], y)), t('Equity attributable to owners of the parent', i => EQT(i) - D.eq(i).nci), Rw('Non-controlling interests', null, (a, b) => D.eq(b).nci, y), t('Total equity', EQT, 'eq')], y, 'At 30 June'); } }),
  detail(true, 'inv'),
  checks(y => { const [a, b] = yRange(y), c = cf(a, b); return [['Total assets less liabilities equals equity', TA(b) - TL(b) - EQT(b)], ['Cash agrees to the statement of cash flows', bs('cash', b) - c.close], ['Same balance check for the year before', TA(a - 1) - TL(a - 1) - EQT(a - 1)]]; })
] };

/* 8. profit or loss and OCI */
const NAT = [['mat', 'Materials and finished goods used'], ['emp', 'Employee benefits'], ['dep', 'Depreciation and amortisation'], ['mkt', 'Marketing'], ['frt', 'Delivery to customers'], ['tec', 'Technology and software'], ['ecl', 'Impairment losses on trade receivables'], ['rst', 'Restructuring costs'], ['imp', 'Impairment of store assets'], ['oth', 'Other operating expenses']];
const natA = n => Object.values(A).filter(x => x.nat === n).map(x => x.c);
const P7 = { name: 'Profit or loss', visuals: [...base(7, 'Statement of profit or loss and other comprehensive income', 'Year ended 30 June, $\'000. Switch between IFRS 18 and IAS 1, or between function and nature.'),
  SLI('pres', 'Presentation', 1020, 190, { single: true, def: 'IFRS 18 (new)', values: () => ['IFRS 18 (new)', 'IAS 1 (before)'] }), SLI('fn', 'Expenses by', 1226, 186, { single: true, def: 'Function', values: () => ['Function', 'Nature'] }), slYear(),
  Object.assign({}, SV, { render: (el, ctx) => { const y = yr(ctx), n18 = single(ctx, 'pres', 'IFRS 18 (new)') === 'IFRS 18 (new)', fun = single(ctx, 'fn', 'Function') === 'Function', L = l => Rw(LN[l], l, (a, b) => fl(l, a, b), y), t = (n, l) => Rw(n, l, (a, b) => fl(l, a, b), y, { tot: 1 });
    const oper = fun ? [L('rev'), L('cos'), t('Gross profit', 'gp'), L('ooi'), L('sell'), L('rd'), L('ga'), L('ecl'), L('oox')] : [L('rev'), L('ooi'), ...NAT.map(([q, n]) => Rw(n, q === 'ecl' ? 'ecl' : null, (a, b) => accF(natA(q), a, b), y))];
    const eps = (n, d) => { const e = q => { const [a, b] = yRange(q); return (fl('np', a, b) - D.nciT(a, b)) / D.SHARES[q][d] * 100; }; return { label: n, v: [e(y), e(y - 1)], fmt: v => v.toFixed(1) }; };
    const below = n18 ? [t('Operating profit', 'op'), { h: 2, label: 'Investing' }, L('assoc'), L('intinc'), t('Profit before financing and income taxes', 'pbf'), { h: 2, label: 'Financing' }, L('intbor'), L('intlea'), L('unw'), t('Profit before income tax', 'pbt')]
      : [t('Results from operating activities (label chosen by the company)', 'op'), L('intinc'), Rw('Finance costs', null, (a, b) => D.plsum(['intbor', 'intlea', 'unw'], a, b), y), L('assoc'), t('Profit before income tax', 'pbt')];
    stmt(el, ctx, [...(n18 ? [{ h: 2, label: 'Operating' }] : []), ...oper, ...below, L('tax'), t('Profit for the year', 'np'),
      { h: 2, label: 'Other comprehensive income' }, { h: 3, label: 'Will not be reclassified to profit or loss' }, L('ocirev'), L('ocirevt'), { h: 3, label: 'May be reclassified to profit or loss' }, L('ocifx'), L('ocihed'), L('ocihedt'), t('Other comprehensive income, net of tax', 'oci'), t('Total comprehensive income', 'tci'),
      { h: 2, label: 'Profit attributable to' }, Rw('Owners of the parent', null, (a, b) => fl('np', a, b) - D.nciT(a, b), y), Rw('Non-controlling interests', null, (a, b) => D.nciT(a, b), y), { h: 2, label: 'Earnings per share (cents)' }, eps('Basic', 0), eps('Diluted', 1)], y, 'Year ended 30 June', 'Better / worse'); } }),
  detail(false, 'op'),
  checks(y => { const [a, b] = yRange(y); const e1 = D.eq(b), e0 = D.eq(a - 1), z = CO.reduce((t, _, i) => t + fl('np', a, b, new Set([i])), 0), nat = accF(Object.values(A).filter(x => x.nat).map(x => x.c), a, b), fun = D.plsum(['cos', 'sell', 'rd', 'ga', 'ecl', 'oox'], a, b); let mo = 0; for (let i = a; i <= b; i++) mo += fl('np', i, i); return [['Expenses by function equal expenses by nature', fun - nat], ['Entities add up to the group profit', z - fl('np', a, b)], ['Twelve months add up to the year', mo - fl('np', a, b)]]; })
] };
D.nciT = (a, b) => { let t = 0; for (let i = a; i <= b; i++) t += D.nciP(i, i); return t; };

/* 9. changes in equity */
const soce = y => { const [a, b] = yRange(y), e0 = D.eq(a - 1), e1 = D.eq(b), np = fl('np', a, b), nc = D.nciT(a, b), o = l => D.plsum(l, a, b), c = D.cashBy(a, b), sb = -accF([6320], a, b), vest = D.moveBy([3130], a, b).vest || 0, col = e => [e.cap, e.rr, e.tr, e.hr, e.sr, e.re, e.nci];
  return { open: col(e0), rows: [['Profit for the year', [0, 0, 0, 0, 0, np - nc, nc]], ['Other comprehensive income', [0, o(['ocirev', 'ocirevt']), o(['ocifx']), o(['ocihed', 'ocihedt']), 0, 0, 0]], ['Share plan expense', [0, 0, 0, 0, sb, 0, 0]], ['Shares issued under the share plan', [vest, 0, 0, 0, -vest, 0, 0]], ['Dividends paid', [0, 0, 0, 0, 0, c.div || 0, c.ndiv || 0]]], close: col(e1) }; };
const P8 = { name: 'Changes in equity', visuals: [...base(8, 'Statement of changes in equity', 'Two years, $\'000. Every movement is explained by a line.'), slYear(),
  { type: 'table', x: 32, y: 134, w: 1536, h: 590, cls: 'fsv', render: (el, ctx) => { const y = yr(ctx), H = ['Share capital', 'Revaluation reserve', 'Translation reserve', 'Hedging reserve', 'Share plan reserve', 'Retained earnings', 'Owners of the parent', 'Non-controlling interests', 'Total equity'];
    const line9 = v => { const own = v.slice(0, 6).reduce((a, b) => a + b, 0); return [...v.slice(0, 6), own, v[6], own + v[6]]; }, tr = (l, v, c) => `<tr class="${c || ''}"><th>${esc(l)}</th>${line9(v).map((x, i) => `<td class="r${i === 6 || i === 8 ? ' em' : ''}">${k(x)}</td>`).join('')}</tr>`;
    el.innerHTML = `<div class="scroll"><table class="stm eqs"><thead><tr><th></th>${H.map(h => `<th class="r">${h}</th>`).join('')}</tr></thead><tbody>${[y - 1, y].map(q => { const s = soce(q); return tr('Balance at 1 July ' + (q - 1), s.open, 'tot') + s.rows.slice(0, 2).map(r => tr(...r)).join('') + tr('Total comprehensive income', s.rows[0][1].map((v, i) => v + s.rows[1][1][i]), 'sub') + s.rows.slice(2).map(r => tr(...r)).join('') + tr('Balance at 30 June ' + q, s.close, 'tot'); }).join('<tr class="gap"><td colspan="10"></td></tr>')}</tbody></table></div>`; } },
  { type: 'cols', title: 'What moved total equity ($\'000)', x: 32, y: 738, w: 962, h: 246, render: (el, ctx) => { const s = soce(yr(ctx)), t = v => v.reduce((a, b) => a + b, 0); waterfall(el, ctx.w, ctx.h, [{ label: 'Opening', v: t(s.open), total: 1 }, ...s.rows.filter(r => Math.abs(t(r[1])) > 0).map(r => ({ label: r[0].replace('Other comprehensive income', 'OCI'), v: t(r[1]) })), { label: 'Closing', v: t(s.close), total: 1 }]); } },
  Object.assign(checks(y => { const s = soce(y), sum = v => v.reduce((a, b) => a + b, 0), [a, b] = yRange(y); let worst = 0; s.close.forEach((c, i) => { const d = s.open[i] + s.rows.reduce((t, r) => t + r[1][i], 0) - c; if (Math.abs(d) > Math.abs(worst)) worst = d; }); return [['Every column rolls from opening to closing', worst], ['Total equity equals net assets', sum(s.close) - (TA(b) - TL(b))], ['Total comprehensive income agrees', sum(s.rows[0][1]) + sum(s.rows[1][1]) - fl('tci', a, b)]]; }), { y: 738, h: 246 })
] };

/* 10. cash flows */
const P9 = { name: 'Cash flows', visuals: [...base(9, 'Statement of cash flows', 'Year ended 30 June, $\'000. Starts from operating profit, as IAS 7 requires with IFRS 18.'),
  SLI('meth', 'Operating cash flows', 1220, 192, { single: true, def: 'Indirect method', values: () => ['Indirect method', 'Direct method'] }), slYear(),
  Object.assign({}, SV, { render: (el, ctx) => { const y = yr(ctx), [a, b] = yRange(y), c = cf(a, b), p = cf(a - 12, b - 12), r = (label, g, o) => Object.assign({ label, v: [g(c), g(p)] }, o), g = (n, q) => r(n, x => x.g(q)), t = (n, q) => r(n, q, { tot: 1 }), nz = l => l.filter(x => x.v[0] || x.v[1]);
    const op = single(ctx, 'meth', 'Indirect method') === 'Indirect method' ? [r('Operating profit', x => x.op), r('Depreciation and amortisation', x => x.dep), r('Impairment of store assets', x => x.imp), r('Share plan expense', x => x.sbp), r('Gain on disposal of equipment', x => x.gain), ...c.wc.map((w, i) => ({ label: 'Change in ' + w[0].toLowerCase(), v: [w[1], p.wc[i][1]] }))] : [g('Receipts from customers and grants', 'cust'), g('Payments to suppliers', 'sup'), g('Payments to employees', 'emp')];
    stmt(el, ctx, [{ h: 1, label: 'Operating activities' }, ...nz(op), t('Cash generated from operations', x => x.gen), g('Income taxes paid', 'tax'), t('Net cash from operating activities', x => x.cfo),
      { h: 1, label: 'Investing activities' }, ...nz([g('Purchase of property, plant and equipment', 'ppe'), g('Purchase of software', 'intg'), g('Proceeds from selling equipment', 'disp'), g('Interest received', 'iinc'), g('Dividends received from associate', 'adiv')]), t('Net cash used in investing activities', x => x.cfi),
      { h: 1, label: 'Financing activities' }, ...nz([g('Proceeds from borrowings', 'draw'), g('Repayment of borrowings', 'repay'), g('Payment of lease principal', 'lease'), g('Interest paid', 'int'), g('Dividends paid to owners of the parent', 'div'), g('Dividends paid to non-controlling interests', 'ndiv')]), t('Net cash used in financing activities', x => x.cff),
      t('Net change in cash', x => x.net), r('Effect of exchange rates on cash', x => x.fx), r('Cash at 1 July', x => x.open), t('Cash at 30 June', x => x.close)], y, 'Year ended 30 June'); } }),
  { type: 'cols', title: 'From opening to closing cash ($\'000)', x: 1008, y: 134, w: 560, h: 330, render: (el, ctx) => { const c = cf(...yRange(yr(ctx))), capex = c.g('ppe') + c.g('intg'), fund = c.g('draw') + c.g('repay'), ls = c.g('lease') + c.g('int'), dv = c.g('div') + c.g('ndiv'); waterfall(el, ctx.w, ctx.h, [{ label: 'Opening', v: c.open, total: 1 }, { label: 'Operating', v: c.cfo }, { label: 'Capital spending', v: capex }, { label: 'Leases and interest', v: ls }, { label: 'Borrowings', v: fund }, { label: 'Dividends', v: dv }, { label: 'Other', v: c.close - c.open - c.cfo - capex - ls - fund - dv }, { label: 'Closing', v: c.close, total: 1 }]); } },
  { type: 'text', title: 'Reading the cash', x: 1008, y: 478, w: 560, h: 252, render: (el, ctx) => { const [a, b] = yRange(yr(ctx)), c = cf(a, b), wc = c.wc.reduce((t, x) => t + x[1], 0), big = c.wc.slice().sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0], fcf = c.cfo + c.g('ppe') + c.g('intg') + c.g('lease') + c.g('int'); el.innerHTML = say([`Operating profit of ${bk(mil(c.op))} became ${bk(mil(c.cfo))} of operating cash after tax. ${bk(mil(c.dep))} of that is depreciation, which costs no cash.`, `Working capital ${wc >= 0 ? 'released' : 'absorbed'} ${bk(mil(Math.abs(wc)))}, led by ${esc(big[0].toLowerCase())} (${bk(dk(big[1]) + 'k')}).`, `After capital spending, leases and interest, ${fcf >= 0 ? bk(mil(fcf)) + ' was left for lenders and shareholders' : 'the group was short by ' + bk(mil(-fcf)) + ' before any borrowing or dividends'}.`]); } },
  checks(y => { const [a, b] = yRange(y), c = cf(a, b); return [['Direct and indirect methods agree', c.gen - c.direct], ['Closing cash agrees to the balance sheet', c.close - bs('cash', b)], ['Opening cash agrees to last year', c.open - cf(a - 12, b - 12).close]]; })
] };

/* 11. notes */
const nt = (head, rows) => `<table class="stm nt"><thead><tr>${head.map((h, i) => `<th class="${i ? 'r' : ''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="${r.t ? 'tot' : ''}">${r.c.map((c, i) => i ? `<td class="r">${typeof c === 'number' ? k(c) : esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
const roll = (y, accts, map, sg, openL = 'Balance at 1 July') => { const at = (q, e) => { const [a, b] = yRange(q); return accts.reduce((t, x) => t + sg * D.balA(x, e ? b : a - 1), 0); }, mv = q => D.moveBy(accts, ...yRange(q)), A1 = mv(y), A0 = mv(y - 1), rows = map.map(([l, ts]) => { const s = m => ts.reduce((t, x) => t + sg * (m[x] || 0), 0); return { c: [l, s(A1), s(A0)] }; }).filter(r => r.c[1] || r.c[2]); return nt(['$\'000', String(y), String(y - 1)], [{ t: 1, c: [openL, at(y, 0), at(y - 1, 0)] }, ...rows, { t: 1, c: ['Balance at 30 June', at(y, 1), at(y - 1, 1)] }]); };
const NOTES = [
  ['Basis of preparation', y => `<p>Arden Ridge Outdoor Group makes and sells outdoor equipment through wholesale, stores and online, and services it through Trailcare. The group is <b>fictional</b>. The statements illustrate a full set prepared under IFRS Accounting Standards, in Australian dollars, rounded to the nearest thousand.</p><ul><li><b>Consolidation (IFRS 10).</b> The parent, three wholly owned subsidiaries and Trailcare Services (80%). Intercompany balances and profits are eliminated.</li><li><b>Early adoption of IFRS 18.</b> It is mandatory for years beginning on or after 1 January 2027 and replaces IAS 1. The group applies it early, with comparatives restated.</li><li><b>Foreign operation (IAS 21).</b> The New Zealand business is translated at closing rates, with differences in the translation reserve.</li><li><b>Key judgements.</b> Net realisable value of stock, expected credit losses, lease terms, and the recoverable amount of stores.</li></ul>`],
  ['Management-defined performance measures', y => { const [a, b] = yRange(y), R = (q, w) => accF(q, ...w), w1 = [a, b], w0 = [a - 12, b - 12]; const tx = (q, w) => -R(q, w) * .3; return `<p>Adjusted operating profit is a management-defined measure (IFRS 18). Management uses it to follow the underlying trend. It is not defined by IFRS and may not compare with measures of other companies.</p>` + nt(['$\'000', String(y), String(y - 1)], [{ t: 1, c: ['Operating profit (IFRS 18 subtotal)', fl('op', ...w1), fl('op', ...w0)] }, { c: ['Restructuring costs (other operating expenses)', -R([6510], w1), -R([6510], w0)] }, { c: ['Impairment of store assets (other operating expenses)', -R([6520], w1), -R([6520], w0)] }, { t: 1, c: ['Adjusted operating profit', adjOp(...w1), adjOp(...w0)] }]) + nt(['Effect of the adjustments', String(y), String(y - 1)], [{ c: ['Income tax at 30%', -tx([6510, 6520], w1), -tx([6510, 6520], w0)] }, { c: ['Non-controlling interests', 0, 0] }]); }],
  ['Revenue', y => { const [a, b] = yRange(y), g = (q, c, o = 0) => accF(q, a - o, b - o, c); return `<p>IFRS 15 asks for revenue split in a way that shows how timing and uncertainty affect it. Care plans are earned over time; everything else at a point in time.</p>` + nt(['$\'000', String(y), String(y - 1)], [...CO.slice(0, 6).map((c, i) => ({ c: [`${c.s}, ${c.r}`, g([4010, 4020, 4090], new Set([i])), g([4010, 4020, 4090], new Set([i]), 12)] })), { t: 1, c: ['Revenue', g([4010, 4020, 4090], null), g([4010, 4020, 4090], null, 12)] }, { c: ['Of which at a point in time', g([4010, 4090], null), g([4010, 4090], null, 12)] }, { c: ['Of which over time', g([4020], null), g([4020], null, 12)] }]) + `<h4>Care plans billed in advance (contract liabilities)</h4>` + roll(y, [2100], [['Billed to customers', ['bill']], ['Recognised as revenue', ['rev']]], -1); }],
  ['Expenses by nature', y => { const [a, b] = yRange(y), L = [['cos', 'Cost of sales'], ['sell', 'Selling'], ['rd', 'R&D'], ['ga', 'Admin'], ['ecl', 'Credit losses'], ['oox', 'Other']], v = (n, l) => -accF(natA(n).filter(x => !l || A[x].line === l), a, b); return `<p>A company that presents expenses by function must also show what sits inside them by nature. Read across to see where each cost lands, year ended 30 June ${y}.</p>` + nt(['$\'000', ...L.map(l => l[1]), 'Total'], [...NAT.map(([n, t]) => ({ c: [t, ...L.map(l => v(n, l[0])), v(n)] })), { t: 1, c: ['Total operating expenses', ...L.map(l => -fl(l[0], a, b)), -D.plsum(L.map(l => l[0]), a, b)] }]); }],
  ['Income tax', y => { const col = q => { const w = yRange(q), p = fl('pbt', ...w), nzp = fl('pbt', ...w, new Set([3, 4])), t = -fl('tax', ...w), r = [p * .3, -nzp * .02, -fl('assoc', ...w) * .3, -accF([6320], ...w) * .3]; return { p, t, r, cur: -accF([8010], ...w), def: -accF([8020], ...w) }; }, c = col(y), p = col(y - 1); return `<p>IAS 12 asks for a reconciliation between accounting profit at the standard rate and the tax charge.</p>` + nt(['$\'000', String(y), String(y - 1)], [{ t: 1, c: ['Profit before income tax', c.p, p.p] }, { c: ['Tax at 30%', c.r[0], p.r[0]] }, { c: ['Lower rate in New Zealand (28%)', c.r[1], p.r[1]] }, { c: ['Associate profit, already taxed', c.r[2], p.r[2]] }, { c: ['Share plan expense, not deductible', c.r[3], p.r[3]] }, { t: 1, c: ['Income tax expense', c.t, p.t] }, { c: ['Effective tax rate', pc(c.t / c.p), pc(p.t / p.p)] }]) + nt(['Made up of', String(y), String(y - 1)], [{ c: ['Current tax', c.cur, p.cur] }, { c: ['Deferred tax', c.def, p.def] }]); }],
  ['Earnings per share', y => { const g = q => { const w = yRange(q), p = fl('np', ...w) - D.nciT(...w), [n, d] = D.SHARES[q]; return [p, n, d]; }, c = g(y), p = g(y - 1), n = v => Math.round(v / 1e3).toLocaleString('en-AU'); return `<p>IAS 33. Diluted earnings per share includes shares that could be issued under the employee share plan.</p>` + nt(['', String(y), String(y - 1)], [{ c: ['Profit attributable to owners ($\'000)', c[0], p[0]] }, { c: ['Weighted average shares (\'000)', n(c[1]), n(p[1])] }, { c: ['Weighted average with share plan (\'000)', n(c[2]), n(p[2])] }, { t: 1, c: ['Basic earnings per share (cents)', (c[0] / c[1] * 100).toFixed(1), (p[0] / p[1] * 100).toFixed(1)] }, { t: 1, c: ['Diluted earnings per share (cents)', (c[0] / c[2] * 100).toFixed(1), (p[0] / p[2] * 100).toFixed(1)] }]); }],
  ['Property, plant and equipment', y => `<p>IAS 16. Land and buildings are carried at fair value; plant and fit-outs at cost less depreciation.</p>` + roll(y, [1500, 1510, 1519], [['Additions', ['capex']], ['Disposals', ['disp']], ['Revaluation', ['oci']], ['Depreciation', ['dep']], ['Impairment of closing stores', ['imp']], ['Exchange differences', ['fx']]], 1)],
  ['Leases', y => { const w = yRange(y), t = (a, b) => { const c = D.cashBy(a, b); let li = 0; for (const j of D.J) if (j.type === 'lpay' && j.m >= a && j.m <= b) li -= j.lines[1][1]; return li; }; return `<p>IFRS 16. New leases add an asset and a liability with no cash movement, so they do not appear in the statement of cash flows.</p><h4>Right-of-use assets</h4>` + roll(y, [1600], [['New and renewed leases', ['lease']], ['Depreciation', ['dep']], ['Impairment of closing stores', ['imp']]], 1) + `<h4>Lease liabilities</h4>` + roll(y, [2510, 2610], [['New and renewed leases', ['lease']], ['Interest expense', ['lint']], ['Payments, principal and interest', ['lpay']]], -1) + nt(['$\'000', String(y), String(y - 1)], [{ t: 1, c: ['Total cash paid for leases', t(...w), t(w[0] - 12, w[1] - 12)] }]); }],
  ['Expected credit losses', y => { const r = q => { const b = yRange(q)[1]; return pc(-D.balA(1110, b) / D.balA(1100, b)); }; return `<p>IFRS 9 simplified approach: a lifetime loss is recognised on every trade receivable from the first day, using past losses adjusted for what is expected ahead.</p>` + roll(y, [1110], [['Charged to profit or loss', ['ecl']], ['Written off', ['wo']]], -1) + nt(['', String(y), String(y - 1)], [{ c: ['Gross trade receivables ($\'000)', D.balA(1100, yRange(y)[1]), D.balA(1100, yRange(y - 1)[1])] }, { c: ['Allowance as a share of receivables', r(y), r(y - 1)] }]); }],
  ['Provisions', y => `<p>IAS 37. The restructuring provision was recognised in March 2026, when the plan was announced to the staff affected.</p><h4>Warranty</h4>` + roll(y, [2400], [['Provided on sales', ['war']], ['Claims settled', ['waru']]], -1) + `<h4>Restructuring</h4>` + roll(y, [2410], [['Recognised', ['rst']], ['Paid', ['rstp']]], -1) + `<h4>Store make-good</h4>` + roll(y, [2700], [['Unwinding of discount', ['unw']]], -1)],
  ['Liabilities from financing activities', y => `<p>IAS 7 asks for a bridge between opening and closing debt, separating cash from non-cash changes.</p><h4>Term loan</h4>` + roll(y, [2500, 2600], [['Drawn (cash)', ['draw']], ['Repaid (cash)', ['repay']]], -1) + `<h4>Lease liabilities</h4>` + roll(y, [2510, 2610], [['Payments (cash)', ['lpay']], ['New leases (non-cash)', ['lease']], ['Interest accrued (non-cash)', ['lint']]], -1)]
];
const P10 = { name: 'Notes', visuals: [...base(10, 'Notes to the financial statements', 'Selected notes. Each table is built from the same journals as the statements.'), slYear(),
  { type: 'text', x: 32, y: 134, w: 400, h: 850, render: el => { const n = f().note ?? 1; el.innerHTML = `<div class="nl">${NOTES.map((x, i) => `<button class="${i === n ? 'on' : ''}" data-i="${i}"><i>${i + 1}</i>${esc(x[0])}</button>`).join('')}</div>`; el.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); f().note = +b.dataset.i; draw(); }); } },
  { type: 'text', x: 446, y: 134, w: 1122, h: 850, cls: 'fsv', render: (el, ctx) => { const n = f().note ?? 1; el.innerHTML = `<div class="scroll nb"><h3>${n + 1}. ${esc(NOTES[n][0])}</h3>${NOTES[n][1](yr(ctx))}</div>`; } }
] };

/* 12. journal entries */
const perRange = p => { const m = /June (\d{4})$/.exec(p); if (m && p.startsWith('Year')) { const [a, b] = yRange(+m[1]); return [a, Math.min(b, LAST)]; } const i = M.findIndex(x => x.label === p); return [i, i]; };
const DD = j => j.day + ' ' + (j.m < 0 ? 'Jun 2023' : M[j.m].label);
const P11 = { name: 'Journal entries', visuals: [...base(11, 'Journal entries', 'The bottom of every drill-through. Click an entry to see the whole journal.'),
  SLI('acct', 'Account', 900, 400, { single: true, def: accLabel(1110), values: () => ACCS }), SLI('eper', 'Period', 1316, 252, { single: true, def: 'Year to June 2026', values: () => PERIODS }),
  { type: 'table', x: 32, y: 134, w: 1000, h: 850, render: (el, ctx) => { const a = +single(ctx, 'acct', accLabel(1110)).slice(0, 4), [i, j] = perRange(single(ctx, 'eper', 'Year to June 2026')), rs = []; D.J.forEach(q => { if (q.m >= i && q.m <= j) q.lines.forEach(l => { if (l[0] === a) rs.push({ j: q, v: l[1], o: q.m * 40 + q.day }); }); }); ctx.rs = rs;
    table(el, ctx, { data: rs, total: true, sort: { i: 0, desc: true }, onRow: r => { f().jn = r.j.no; draw(); }, cols: [{ label: 'Date', get: r => DD(r.j), sortBy: r => r.o }, { label: 'Journal', get: r => r.j.no }, { label: 'Description', get: r => r.j.text }, { label: 'Entity', get: r => CO[r.j.co].e }, { label: 'Debit', get: r => r.v > 0 ? r.v : 0, fmt: v => v ? F.c(v) : '', tfmt: F.c, align: 'r', total: d => d.reduce((t, r) => t + Math.max(0, r.v), 0) }, { label: 'Credit', get: r => r.v < 0 ? -r.v : 0, fmt: v => v ? F.c(v) : '', tfmt: F.c, align: 'r', total: d => d.reduce((t, r) => t + Math.max(0, -r.v), 0) }] }); } },
  { type: 'text', title: 'The whole journal', x: 1046, y: 134, w: 522, h: 440, render: (el, ctx) => { const a = +single(ctx, 'acct', accLabel(1110)).slice(0, 4), [i, j] = perRange(single(ctx, 'eper', 'Year to June 2026')), pool = D.J.filter(q => q.m >= i && q.m <= j && q.lines.some(l => l[0] === a)), q = pool.find(x => x.no === f().jn) || pool[pool.length - 1]; if (!q) { el.innerHTML = '<div class="empty">No entries for this account in this period</div>'; return; }
    const t = q.lines.reduce((s, l) => s + Math.max(0, l[1]), 0); el.innerHTML = `<p class="jh"><b>${q.no}</b> · ${DD(q)}<br>${esc(q.text)}<br><span class="mut">${esc(CO[q.co].e)} · ${esc(CO[q.co].s)}</span></p><table class="mx fs"><thead><tr><th>Account</th><th class="r">Debit</th><th class="r">Credit</th></tr></thead><tbody>${q.lines.map(l => `<tr><th>${esc(accLabel(l[0]))}</th><td class="r">${l[1] > 0 ? F.n(l[1]) : ''}</td><td class="r">${l[1] < 0 ? F.n(-l[1]) : ''}</td></tr>`).join('')}<tr class="sum"><th>Total</th><td class="r">${F.n(t)}</td><td class="r">${F.n(t)}</td></tr></tbody></table>`; } },
  { type: 'text', title: 'This account', x: 1046, y: 588, w: 522, h: 396, render: (el, ctx) => { const a = +single(ctx, 'acct', accLabel(1110)).slice(0, 4), l = A[a].line, i0 = INFO[l] || INFO.eq, [i, j] = perRange(single(ctx, 'eper', 'Year to June 2026')), n = D.flowA(a, i, j), pl = a >= 4000; const back = ({ cap: 1, sbp: 1, re: 1, nci: 1, resb: 1 })[l] ? ['Changes in equity', PG.soce] : pl ? ['Profit or loss', PG.pl] : ['Financial position', PG.sfp];
    el.innerHTML = `<table class="mx fs"><tbody><tr><th>Statement line</th><td class="r">${esc(LN[l] || { cap: 'Share capital', sbp: 'Reserves', re: 'Retained earnings', nci: 'Non-controlling interests', resb: 'Reserves' }[l])}</td></tr><tr><th>Standard</th><td class="r">${esc(i0[0])}</td></tr>${pl ? '' : `<tr><th>Opening balance</th><td class="r">${F.n(D.balA(a, i - 1))}</td></tr>`}<tr><th>Net movement in the period</th><td class="r">${F.n(n)}</td></tr>${pl ? '' : `<tr class="sum"><th>Closing balance</th><td class="r">${F.n(D.balA(a, j))}</td></tr>`}</tbody></table><p class="fnote" style="margin:12px 0">Debits are positive and credits are negative.</p><button class="fsb">Back to ${back[0].toLowerCase()}</button>`; el.querySelector('.fsb').onclick = e => { e.stopPropagation(); go('fs', back[1]); }; } }
] };

REPORTS.push({ id: 'fs', title: 'IFRS financial statements and analysis', short: 'IFRS financial statements', brand: 'Arden Ridge Outdoor Group · Finance reports', w: 1600, h: 1000, minScale:.57, theme: { bg: '#F3F5F8' }, vals: {}, pages: [P0, P1, P2, P3, P4, P5, P6, P7, P8, P9, P10, P11] });
}
