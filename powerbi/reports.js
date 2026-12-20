/* The four reports — page layouts follow the PBIR definitions (positions, visuals, fields, titles) */
{
const { esc, F, sum, group, S, REPORTS, rows, setX, single, cols, donut, hbars, matrix, table, card, go, T } = PBI;
const D = DATA, U = D.util;
const txt = (h) => (el) => { el.innerHTML = h; };
const head = (t, s) => txt(`<div class="hd"><div class="hd-t">${esc(t)}</div>${s ? `<div class="hd-s">${esc(s)}</div>` : ''}</div>`);
const SL = (key, label, x, y, w, h, o = {}) => Object.assign({ type: 'slicer', key, label, x, y, w, h, pad: 0 }, o);
const PAL = ['#1B4B8F', '#79ACEE', '#0CA30C', '#FAB219', '#EC835A', '#4A5768', '#7C8898', '#2D6FB5', '#A9C6EE', '#6BBF6B'];

/* ===================================================================
   BANK RECONCILIATION — 1440 × 810, four pages, navy rail
   =================================================================== */
{
const bankVals = { ent: D.ENT.map(e => e.code), activity: ['Active', 'Dormant'], freq: ['Daily', 'Weekly', 'Monthly'], sgroup: ['On track', 'Watch', 'Needs attention', 'Dormant'], bank: D.BANKS, asof: D.BM.map((m, i) => i) };
const mi = ctx => single(ctx, 'asof', 11);
const acc = ctx => { const m = mi(ctx); return rows(ctx, D.accts.map(a => ({ a, s: a.st[m], ent: a.ent, activity: a.activity, freq: a.freq, bank: a.bank, sgroup: D.STATUS[a.st[m].rank][2] }))); };
const asofLabel = ctx => F.dt(U.mEnd(D.BM[mi(ctx)]));
const pagesB = ['Overview', 'Reconciliation Status', 'Monthly Activity', 'Daily Grid'];
const rail = (pi) => [
  { type: 'shape', x: 0, y: 0, w: 232, h: 810, pad: 0, cls: 'rail', render: () => {} },
  { type: 'textbox', x: 16, y: 16, w: 210, h: 48, pad: 0, render: txt('<div class="rail-t">Bank reconciliation</div><div class="rail-s">Northwind Housing Group</div>') },
  ...pagesB.map((p, i) => ({ type: 'button', x: 16, y: 72 + i * 44, w: 200, h: 38, pad: 0, cls: i === pi ? 'nav on' : 'nav', render: el => { el.innerHTML = `<button>${esc(p)}</button>`; el.firstChild.onclick = e => { e.stopPropagation(); go('bank', i); }; } })),
  { type: 'shape', x: 16, y: 252, w: 200, h: 1, pad: 0, cls: 'rule', render: () => {} },
  SL('ent', 'Entity', 16, 264, 200, 76, { cls: 'dk', label_: x => x }),
  SL('activity', 'Activity status', 16, 348, 200, 76, { cls: 'dk' }),
  SL('freq', 'Reconciliation frequency', 16, 432, 200, 76, { cls: 'dk' }),
  SL('sgroup', 'Status group', 16, 516, 200, 76, { cls: 'dk' }),
  SL('bank', 'Bank', 16, 600, 200, 76, { cls: 'dk' }),
  SL('asof', 'As-of date', 16, 684, 200, 76, { cls: 'dk', single: true, def: 11, noFilter: true, label_: i => F.dt(U.mEnd(D.BM[i])) }),
  { type: 'textbox', x: 16, y: 766, w: 200, h: 40, pad: 0, render: txt('<div class="rail-f">Business Central · refresh 06:00, 13:00<br>Fictional demo data</div>') },
  { type: 'card', x: 1136, y: 24, w: 288, h: 44, pad: 0, cls: 'asof', render: (el, ctx) => { el.innerHTML = `<div class="asof-t">As of <b>${esc(asofLabel(ctx))}</b></div>`; } }
];
const kpi = (x, w, label, fn) => ({ type: 'card', x, y: 80, w, h: 112, render: (el, ctx) => card(el, ctx, Object.assign({ label }, fn(acc(ctx), ctx))) });
const statusCell = rk => { const [n, c] = D.STATUS[rk]; return n; };
const stStyle = rk => { const c = D.STATUS[rk][1]; return `color:${rk >= 4 ? '#B02A2A' : '#101720'};background:${c}22;box-shadow:inset 3px 0 0 ${c}`; };
const worst = rs => Math.max(...rs.map(r => r.s.rank));
const months6 = ctx => D.BM.slice(Math.max(0, mi(ctx) - 5), mi(ctx) + 1);

const P1 = { name: 'Overview', visuals: [...rail(0),
  { type: 'textbox', x: 248, y: 24, w: 860, h: 48, pad: 0, render: head('Overview', 'Cash by entity and month · every account in one place') },
  kpi(248, 288, 'Bank ledger balance', (rs, ctx) => ({ value: F.m(sum(rs, r => r.a.bal[mi(ctx)])), sub: rs.length + ' accounts · ' + new Set(rs.map(r => r.ent)).size + ' entities' })),
  kpi(544, 288, 'Cash movement MoM', (rs, ctx) => { const m = mi(ctx), a = sum(rs, r => r.a.bal[m]), b = m ? sum(rs, r => r.a.bal[m - 1]) : a, d = (a - b) / (b || 1); return { value: (d >= 0 ? '+' : '') + F.p(d), color: d >= 0 ? '#0A7F0A' : '#B02A2A', sub: (a - b >= 0 ? '+' : '') + F.m(a - b) + ' vs last month-end' }; }),
  kpi(840, 288, 'Accounts total', rs => ({ value: F.n(rs.length), sub: rs.filter(r => r.activity === 'Active').length + ' active · ' + rs.filter(r => r.activity === 'Dormant').length + ' dormant' })),
  kpi(1136, 288, 'Accounts needing attention', rs => { const n = rs.filter(r => r.s.rank >= 4).length; return { value: F.n(n), color: n ? '#B02A2A' : '#0A7F0A', sub: 'Late, critical or never reconciled' }; }),
  { type: 'donut', title: 'Cash balance by entity', x: 248, y: 208, w: 704, h: 586, render: (el, ctx) => {
    const m = mi(ctx), g = group(rows(ctx, acc(ctx), { noX: true }), r => r.ent);
    const items = [...g].map(([k, rs]) => ({ key: k, label: k, full: D.ENAME[k], value: sum(rs, r => r.a.bal[m]) })).sort((a, b) => b.value - a.value).map((it, i) => Object.assign(it, { color: PAL[i % 10] + (i >= 10 ? 'AA' : '') }));
    donut(el, ctx, { items, key: 'ent', keyName: 'Entity', valName: 'Bank ledger balance', centre: 'total cash', onClick: it => setX(ctx, { ent: it.key }, it.key + ' — ' + D.ENAME[it.key]) });
  } },
  { type: 'combo', title: 'Cash balance trend', x: 960, y: 208, w: 464, h: 256, render: (el, ctx) => { const rs = acc(ctx), ms = D.BM.slice(0, mi(ctx) + 1).slice(-12); cols(el, ctx, { cats: ms.map(m => U.mlabel(m).slice(0, 3)), catFull: ms.map(U.mlabel), catName: 'Month', series: [{ name: 'Closing balance', color: '#1B4B8F', values: ms.map(m => sum(rs, r => r.a.bal[D.BM.indexOf(m)])) }], legend: false, left: 52 }); } },
  { type: 'cols', title: 'Inflows vs outflows by month', x: 960, y: 472, w: 464, h: 322, render: (el, ctx) => { const rs = acc(ctx), ms = months6(ctx); cols(el, ctx, { cats: ms.map(m => U.mlabel(m).slice(0, 3)), catFull: ms.map(U.mlabel), catName: 'Month', series: [{ name: 'Inflows', color: '#0CA30C', values: ms.map(m => sum(rs, r => r.a.inf[D.BM.indexOf(m)])) }, { name: 'Outflows', color: '#D03B3B', values: ms.map(m => sum(rs, r => r.a.out[D.BM.indexOf(m)])) }] }); } }
] };

const P2 = { name: 'Reconciliation Status', visuals: [...rail(1),
  { type: 'textbox', x: 248, y: 24, w: 860, h: 48, pad: 0, render: head('Reconciliation status', 'Worst status first · expand an entity to see its accounts') },
  ...[['Accounts total', rs => rs.length, '#101720', 'In the current filter'], ['Current', rs => rs.filter(r => r.s.rank === 1).length, '#0A7F0A', 'Statement for the period posted'], ['Due', rs => rs.filter(r => r.s.rank === 2 || r.s.rank === 3).length, '#B07700', 'Due or in progress'], ['Late or critical', rs => rs.filter(r => r.s.rank === 4 || r.s.rank === 5).length, '#B02A2A', '6+ working days behind'], ['Never reconciled', rs => rs.filter(r => r.s.rank === 6).length, '#B02A2A', 'Movement, no statement ever']].map(([l, f, c, s], i) => ({ type: 'card', x: 248 + i * 236, y: 80, w: 228, h: 104, render: (el, ctx) => card(el, ctx, { label: l, value: F.n(f(acc(ctx))), color: c, sub: s }) })),
  { type: 'matrix', title: 'Reconciliation status by entity', x: 248, y: 199, w: 1176, h: 595, render: (el, ctx) => { const rs = acc(ctx); matrix(el, ctx, { data: rs, expand: D.ENT.map(e => e.code), xKey: 'ent', cls: 'compact',
    rows: [{ label: 'Entity', get: r => r.ent, sort: (a, b) => worst(b[1]) - worst(a[1]) || a[0].localeCompare(b[0]), tip: k => [['Entity', D.ENAME[k]]] }, { label: 'Account', get: r => r.a.ca.split(' · ')[1], sort: (a, b) => worst(b[1]) - worst(a[1]) }],
    measures: [
      { label: 'Status', align: 'l', f: rs => worst(rs), fmt: v => statusCell(v), cf: v => stStyle(v) },
      { label: 'Frequency', align: 'l', f: rs => rs.length === 1 ? rs[0].freq : '', fmt: v => v },
      { label: 'Days overdue', f: rs => Math.max(...rs.map(r => r.s.rank > 1 ? r.s.od : 0)), fmt: v => v ? F.n(v) : '' },
      { label: 'Last posted statement', align: 'l', f: rs => rs.length === 1 ? rs[0].s.last : null, fmt: v => v == null ? '' : F.dt(v) },
      { label: 'Statement balance', f: rs => sum(rs, r => r.s.stmt || 0) },
      { label: 'Bank ledger balance', f: rs => sum(rs, r => r.a.bal[mi(ctx)]) },
      { label: 'Outstanding items', f: rs => sum(rs, r => r.s.oi) },
      { label: 'GL balance', f: rs => sum(rs, r => r.s.gl) },
      { label: 'GL vs bank ledger', f: rs => sum(rs, r => r.s.gl - r.a.bal[mi(ctx)]), fmt: v => Math.abs(v) < .005 ? '–' : F.c(v), cf: v => Math.abs(v) >= .005 ? 'color:#B02A2A;font-weight:600' : 'color:#7C8898' }
    ] }); } }
] };

const P3 = { name: 'Monthly Activity', visuals: [...rail(2),
  { type: 'textbox', x: 248, y: 24, w: 860, h: 48, pad: 0, render: head('Monthly activity', 'Bank statements posted per account per month · a red zero is an active account nobody reconciled') },
  { type: 'matrix', title: 'Statements posted by month', x: 248, y: 80, w: 1176, h: 714, render: (el, ctx) => { const rs = acc(ctx), ms = months6(ctx);
    const exp = S.exp[ctx.id] || (S.exp[ctx.id] = new Set(D.ENT.map(e => e.code)));
    const g = [...group(rs, r => r.ent)].sort((a, b) => a[0].localeCompare(b[0]));
    const cell = (sub, m) => { const i = D.BM.indexOf(m), v = sum(sub, r => r.a.st[i].posted), act = sub.some(r => r.activity === 'Active' && r.s.rank !== 0), z = v === 0 && act; const mx = sub.length === 1 ? (sub[0].freq === 'Daily' ? 22 : sub[0].freq === 'Weekly' ? 5 : 1) : 0; const st = z ? 'background:#FAE7E7;color:#B02A2A;font-weight:600' : mx ? `background:rgba(12,163,12,${(Math.min(1, v / mx) * .32).toFixed(2)})` : ''; return `<td class="r" style="${st}" data-tip="${T([['Month', U.mlabel(m)], ['Statements posted', String(v)]])}">${v}</td>`; };
    let body = '';
    for (const [k, sub] of g) { const open = exp.has(k); body += `<tr class="l0"><th><button class="tg" data-k="${k}">${open ? '−' : '+'}</button><span class="rl" data-tip="${T([['Entity', D.ENAME[k]]])}">${k}</span></th>${ms.map(m => cell(sub, m)).join('')}<td class="r b">${sum(sub, r => sum(ms, m => r.a.st[D.BM.indexOf(m)].posted))}</td></tr>`; if (open) sub.forEach(r => body += `<tr class="l1"><th style="padding-left:24px"><span class="tg-sp"></span>${esc(r.a.acct)} <span class="mut">· ${r.freq}${r.activity === 'Dormant' ? ' · dormant' : ''}</span></th>${ms.map(m => cell([r], m)).join('')}<td class="r b">${sum(ms, m => r.a.st[D.BM.indexOf(m)].posted)}</td></tr>`); }
    body += `<tr class="tot"><th>Total</th>${ms.map(m => `<td class="r">${sum(rs, r => r.a.st[D.BM.indexOf(m)].posted)}</td>`).join('')}<td class="r">${sum(rs, r => sum(ms, m => r.a.st[D.BM.indexOf(m)].posted))}</td></tr>`;
    el.innerHTML = `<div class="scroll mx-w"><table class="mx compact"><thead><tr><th class="corner">Entity / account</th>${ms.map(m => `<th class="r">${U.mlabel(m)}</th>`).join('')}<th class="r">Total</th></tr></thead><tbody>${body}</tbody></table></div>`;
    el.querySelectorAll('.tg').forEach(b => b.onclick = e => { e.stopPropagation(); exp.has(b.dataset.k) ? exp.delete(b.dataset.k) : exp.add(b.dataset.k); PBI.draw(); });
  } }
] };

const GL = { '■': ['Statement posted', '#1B4B8F', '#fff'], '✓': ['Matched', '#E6F5E6', '#0A7F0A'], '●': ['Open, within 2 days', '#FDF3DC', '#9A6A00'], '✕': ['Open, breached', '#D03B3B', '#fff'], '·': ['No movement', '#fff', '#B5BFCC'] };
const P4 = { name: 'Daily Grid', visuals: [...rail(3),
  { type: 'textbox', x: 248, y: 24, w: 380, h: 48, pad: 0, render: head('Daily grid', 'Last 30 working days · every account') },
  { type: 'textbox', x: 640, y: 24, w: 488, h: 48, pad: 0, render: txt(`<div class="legend">${Object.entries(GL).map(([g, [l, bg, fg]]) => `<span><i style="background:${bg};color:${fg};${g === '·' ? 'box-shadow:inset 0 0 0 1px #CBD3DE' : ''}">${g}</i>${esc(l)}</span>`).join('')}</div>`) },
  { type: 'grid', title: 'Daily reconciliation — last 30 working days', x: 248, y: 80, w: 1176, h: 714, render: (el, ctx) => {
    const m = mi(ctx), A = U.mEnd(D.BM[m]); const days = []; let n = A; while (days.length < 30) { if (U.isWD(n)) days.unshift(n); n--; }
    const rs = acc(ctx).sort((a, b) => a.ent.localeCompare(b.ent) || b.s.rank - a.s.rank);
    let body = '', last = '';
    rs.forEach(r => { if (r.ent !== last) { body += `<tr class="eh"><th colspan="${days.length + 1}">${r.ent} <span class="mut">${esc(D.ENAME[r.ent])}</span></th></tr>`; last = r.ent; }
      body += `<tr><th><span class="dot" style="background:${D.STATUS[r.s.rank][1]}" data-tip="${T([['Status', D.STATUS[r.s.rank][0]], ['Days overdue', String(r.s.od)]])}"></span>${esc(r.a.acct)}</th>${days.map(d => { const g = D.dayGlyph(r.a, d, m), [l, bg, fg] = GL[g]; return `<td style="background:${bg};color:${fg}" data-tip="${T([['Account', r.a.ca], ['Date', F.dt(d)], ['State', l]])}">${g}</td>`; }).join('')}</tr>`; });
    el.innerHTML = `<div class="scroll mx-w"><table class="grid"><thead><tr><th class="corner">Company · account</th>${days.map(d => { const [, mo, dd] = U.ymd(d); return `<th>${dd}<small>${'SMTWTFS'[U.wday(d)]}</small></th>`; }).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
  } }
] };
REPORTS.push({ id: 'bank', title: 'Bank reconciliation — control tower', short: 'Bank reconciliation', w: 1440, h: 810, theme: { bg: '#F5F7FA' }, vals: bankVals, pages: [P1, P2, P3, P4] });
}

/* ===================================================================
   CLEARANCE ACCOUNT 1489 — 1600 × 1000, three pages
   =================================================================== */
{
const vals = { month: D.CM, ent: D.CENT, cat: ['Direct deposit', 'Direct debit', 'Centrelink'], status: ['Matched', 'Partly matched', 'Unmatched'] };
const L = ctx => rows(ctx, D.cl);
const debit = rs => sum(rs, r => r.debit), credit = rs => sum(rs, r => r.credit);
const ML = { label_: U.mlabel };
const stOrd = { 'Unmatched': 0, 'Partly matched': 1, 'Matched': 2 };
const stCol = { 'Unmatched': '#D13438', 'Partly matched': '#B85C00', 'Matched': '#107C10' };
const partly = rs => { const g = new Map(); rs.forEach(r => { if (r.status === 'Partly matched') g.set(r.mg, Math.abs(r.gd)); }); return sum([...g.values()], x => x); };
const card4 = (x, y, w, h, label, fn) => ({ type: 'card', x, y, w, h, render: (el, ctx) => card(el, ctx, Object.assign({ label }, fn(L(ctx), ctx))) });
const cols1489 = (full) => [
  { label: '', get: r => r.flag, w: 26, align: 'c', sortBy: r => stOrd[r.status], style: (v, r) => `color:${stCol[r.status]};font-size:13px` },
  { label: 'Status', get: r => r.status, sortBy: r => stOrd[r.status], style: (v, r) => `color:${stCol[r.status]};font-weight:600` },
  ...(full ? [{ label: 'Match group', get: r => r.mg }, { label: 'Match rule', get: r => r.rule }] : []),
  { label: 'Entity', get: r => r.ent },
  { label: 'Posting date', get: r => r.date, fmt: F.dt },
  ...(full ? [] : [{ label: 'Category', get: r => r.cat }]),
  { label: 'Side', get: r => r.side },
  { label: 'Payment ref', get: r => r.ref },
  { label: 'Entry no', get: r => r.id, align: 'r' },
  ...(full ? [{ label: 'Description', get: r => r.desc, cls: 'wrap' }] : [{ label: 'Tenant no', get: r => r.tno }, { label: 'Tenant name', get: r => r.tname }]),
  { label: 'Amount', get: r => r.amount, fmt: F.c, align: 'r', total: rs => sum(rs, r => r.amount) },
  { label: 'Group difference', get: r => r.gd, fmt: v => Math.abs(v) < .005 ? '–' : F.c(v), align: 'r', style: v => Math.abs(v) >= .005 ? 'color:#D13438' : 'color:#7C8898' },
  ...(full ? [{ label: 'Status', get: r => r.status }, { label: 'Tenant no', get: r => r.tno }, { label: 'Tenant name', get: r => r.tname }, { label: 'Category', get: r => r.cat }] : [{ label: 'Description', get: r => r.desc }]),
  { label: 'Source code', get: r => r.src }
];
const where = { name: 'Where to look', visuals: [
  { type: 'textbox', x: 24, y: 16, w: 690, h: 70, pad: 0, render: head('Clearance account — where to look', 'Bank receipts (credits) against the tenant allocations behind them (debits). A figure in the last column of the matrix is where to look; click it to list the lines.') },
  SL('month', 'Month', 730, 13, 200, 64, ML), SL('ent', 'Entity', 946, 13, 200, 64), SL('cat', 'Category', 1162, 13, 200, 64), SL('status', 'Status', 1378, 13, 200, 64),
  card4(23, 96, 376, 112, 'Out of balance by', rs => { const v = debit(rs) - credit(rs); return { value: F.d0(Math.abs(v)), color: Math.abs(v) >= .005 ? '#D13438' : '#107C10', sub: Math.abs(v) < .005 ? 'Debits equal credits' : v > 0 ? 'Debits exceed credits' : 'Credits exceed debits' }; }),
  card4(415, 96, 376, 112, 'Lines to review', rs => ({ value: F.n(rs.filter(r => r.status !== 'Matched').length), sub: 'Unmatched or partly matched' })),
  card4(808, 96, 376, 112, 'Debits (allocations out)', rs => ({ value: F.d0(debit(rs)), sub: F.n(rs.filter(r => r.side === 'Debit').length) + ' lines' })),
  card4(1200, 96, 376, 112, 'Credits (receipts in)', rs => ({ value: F.d0(credit(rs)), sub: F.n(rs.filter(r => r.side === 'Credit').length) + ' receipts' })),
  card4(23, 222, 376, 126, '▲ Unmatched receipts', rs => { const u = rs.filter(r => r.status === 'Unmatched' && r.side === 'Credit'); return { value: F.d0(credit(u)), color: '#D13438', sub: u.length + ' receipts with no allocation found' }; }),
  card4(415, 222, 376, 126, '◐ Partly matched — off by', rs => ({ value: F.d0(partly(rs)), color: '#B85C00', sub: new Set(rs.filter(r => r.status === 'Partly matched').map(r => r.mg)).size + ' groups close but not exact' })),
  card4(808, 222, 376, 126, '● Receipts matched', rs => { const c = credit(rs.filter(r => r.side === 'Credit')), m = credit(rs.filter(r => r.side === 'Credit' && r.status === 'Matched')); return { value: F.p(m / (c || 1)), color: '#107C10', sub: 'of receipt dollars', bar: m / (c || 1), barColor: '#107C10' }; }),
  card4(1200, 222, 376, 126, 'Clearance net balance', rs => ({ value: F.c(debit(rs) - credit(rs)), sub: 'Debits less credits — should be 0.00' })),
  { type: 'matrix', title: 'Balance by category and date — a figure in the last column is where to look', x: 23, y: 363, w: 1553, h: 245, render: (el, ctx) => matrix(el, ctx, { data: rows(ctx, D.cl, { noX: true }), cls: 'compact',
    rows: [{ label: 'Category', get: r => r.cat }, { label: 'Date', get: r => r.date, fmt: F.dt, sort: (a, b) => a[0] - b[0] }],
    measures: [{ label: 'Debits', f: debit }, { label: 'Credits', f: credit }, { label: 'Difference', f: rs => debit(rs) - credit(rs), fmt: v => Math.abs(v) < .005 ? '0.00' : F.c(v) }, { label: 'Out of balance', f: rs => debit(rs) - credit(rs), fmt: v => Math.abs(v) < .005 ? '' : F.c(v), cf: v => Math.abs(v) >= .005 ? 'color:#D13438;font-weight:700;background:#FBEAEA' : '' }],
    onCell: (p) => setX(ctx, p.length > 1 ? { cat: p[0], date: p[1] } : { cat: p[0] }, p.length > 1 ? p[0] + ' · ' + F.dt(p[1]) : p[0]) }) },
  { type: 'table', title: 'The transactions behind it — every line in the selected cell, matched or not', x: 24, y: 620, w: 1552, h: 360, render: (el, ctx) => table(el, ctx, { data: L(ctx), cols: cols1489(false), sort: { i: 0, desc: false }, total: true }) }
] };
const register = { name: 'Reconciliation register', visuals: [
  { type: 'textbox', x: 24, y: 16, w: 510, h: 70, pad: 0, render: head('Reconciliation register', 'Every line on the clearance account with its match group and the rule that matched it') },
  SL('date', 'Posting date', 546, 12, 236, 64, { range: true }), SL('month', 'Month', 798, 13, 186, 64, ML), SL('ent', 'Entity', 996, 13, 186, 64), SL('cat', 'Category', 1194, 13, 186, 64), SL('status', 'Status', 1392, 13, 186, 64),
  { type: 'table', title: 'Every line — filter by Status to narrow to matched, partly matched or open', x: 23, y: 107, w: 1553, h: 870, render: (el, ctx) => table(el, ctx, { data: L(ctx), cols: cols1489(true), sort: { i: 2, desc: false }, total: true }) }
] };
const summary = { name: 'Summary', visuals: [
  { type: 'textbox', x: 24, y: 16, w: 900, h: 70, pad: 0, render: head('Summary', 'Every debit and credit by company, category and match status') },
  SL('month', 'Month', 946, 13, 200, 64, ML), SL('ent', 'Entity', 1162, 13, 200, 64), SL('cat', 'Category', 1378, 13, 200, 64),
  ...[['Debits (money out)', rs => debit(rs), '#101720'], ['Credits (money in)', rs => credit(rs), '#101720'], ['Matched', rs => credit(rs.filter(r => r.status === 'Matched')), '#107C10'], ['Partly matched', rs => credit(rs.filter(r => r.status === 'Partly matched')), '#B85C00'], ['Unmatched receipts', rs => credit(rs.filter(r => r.status === 'Unmatched')), '#D13438']].map(([l, f, c], i) => card4(24 + i * 312, 104, 300, 116, l, rs => ({ value: F.d0(f(rs)), color: c, sub: i > 1 ? 'receipt dollars' : F.n(rs.filter(r => r.side === (i ? 'Credit' : 'Debit')).length) + ' lines' }))),
  { type: 'matrix', title: 'Every debit and credit, by company and category, against match status — expand a company to see its split', x: 24, y: 236, w: 1552, h: 380, render: (el, ctx) => matrix(el, ctx, { data: L(ctx), xKey: 'ent',
    rows: [{ label: 'Entity', get: r => r.ent, tip: k => [['Entity', D.ENAME[k]]] }, { label: 'Category', get: r => r.cat }],
    col: { values: vals.status, get: r => r.status }, measures: [{ label: 'Debits', f: debit }, { label: 'Credits', f: credit }, { label: 'Lines', f: rs => rs.length, fmt: F.n }] }) },
  { type: 'matrix', title: 'The same totals by month', x: 24, y: 630, w: 1552, h: 350, render: (el, ctx) => matrix(el, ctx, { data: L(ctx),
    rows: [{ label: 'Month', get: r => r.month, fmt: U.mlabel }], col: { values: vals.status, get: r => r.status }, measures: [{ label: 'Debits', f: debit }, { label: 'Credits', f: credit }] }) }
] };
REPORTS.push({ id: 'clear', title: 'Clearance account reconciliation', short: 'Clearance account', w: 1600, h: 1000, theme: { bg: '#F5F4F1' }, vals, pages: [where, register, summary] });
}

/* ===================================================================
   INTERCOMPANY — 1600 × 1000, five pages
   =================================================================== */
{
D.ic.forEach(r => { const [a, b] = r.pair.split(' → '); r.owed = a; r.owing = b; });
const icEnt = [...new Set(D.ic.map(r => r.ent))].sort();
const vals = { month: D.CM, ent: icEnt, pair: [...new Set(D.ic.map(r => r.pair))].sort(), status: ['Matched', 'Cleared', 'Unmatched', 'Unknown partner'], sameEnt: ['No', 'Yes'] };
const ML = { label_: U.mlabel };
const ASOF = U.mEnd('2026-11');
const L = (ctx, o) => rows(ctx, D.ic, o);
const Lpair = ctx => { const sel = S.f.ic.ent; const rs = rows(ctx, D.ic, { skip: ['ent'] }); return sel && sel.size ? rs.filter(r => sel.has(r.owed) || sel.has(r.owing)) : rs; };
const abs = rs => sum(rs, r => Math.abs(r.amount));
const recv = rs => rs.filter(r => r.side === 'Receivable 1325');
const card4 = (x, y, w, h, label, fn, src) => ({ type: 'card', x, y, w, h, render: (el, ctx) => card(el, ctx, Object.assign({ label }, fn((src || L)(ctx), ctx))) });
const stCol = { 'Unmatched': '#D13438', 'Unknown partner': '#7A4FB5', 'Matched': '#107C10', 'Cleared': '#107C10' };
const stOrd = { 'Unknown partner': 0, 'Unmatched': 1, 'Matched': 2, 'Cleared': 3 };
const hdr = (t, s) => ({ type: 'textbox', x: 24, y: 28, w: 1150, h: 64, pad: 0, render: head(t, s) });
const unm = rs => rs.filter(r => r.status === 'Unmatched');
const kpiRow = (src) => [
  card4(23, 105, 377, 128, '▲ Unmatched $ — no counterpart in the partner', rs => ({ value: F.d0(abs(unm(rs))), color: '#D13438', sub: unm(rs).length + ' lines' }), src),
  card4(416, 105, 377, 128, '◇ Unknown partner $ — no entity on the line', rs => { const u = rs.filter(r => r.status === 'Unknown partner'); return { value: F.d0(abs(u)), color: '#7A4FB5', sub: u.length + ' lines' }; }, src),
  card4(808, 105, 377, 128, '● Matched % of receivable dollars', rs => { const t = sum(recv(rs).filter(r => r.amount > 0), r => r.amount), m = sum(recv(rs).filter(r => r.amount > 0 && (r.status === 'Matched' || r.status === 'Cleared')), r => r.amount); return { value: F.p(m / (t || 1)), color: '#107C10', bar: m / (t || 1), barColor: '#107C10' }; }, src),
  card4(1199, 105, 377, 128, 'Net of all lines — must be 0.00', rs => { const v = sum(rs, r => r.amount); return { value: F.c(v), color: Math.abs(v) < .005 ? '#107C10' : '#B85C00', sub: Math.abs(v) < .005 ? 'Receivables and payables tie' : 'Receivables less payables' }; }, src)
];
const pairsAgg = rs => [...group(rs, r => r.pair)].map(([p, g]) => { const R = sum(g.filter(r => r.side === 'Receivable 1325'), r => r.amount), P = sum(g.filter(r => r.side === 'Payable 3320'), r => r.amount), open = g.filter(r => r.status === 'Unmatched' || r.status === 'Unknown partner'); return { pair: p, R, P, diff: R + P, open: open.length, oldest: open.length ? Math.min(...open.map(r => r.date)) : null }; });
const matrixPage = { name: 'Partner matrix', visuals: [
  hdr('Intercompany — partner matrix', 'Receivables on 1325 in the entity that is owed, against payables on 3320 in the entity that owes. Every pair should net to 0.00.'),
  SL('month', 'Month', 1220, 24, 172, 64, ML), SL('ent', 'Entity', 1406, 24, 172, 64),
  ...kpiRow(Lpair),
  { type: 'matrix', title: 'Difference by pair · entity owed (rows) × entity owing (columns) · green ties, amber is off', x: 23, y: 253, w: 1553, h: 345, render: (el, ctx) => { const rs = Lpair(ctx).filter(r => r.owing !== '?'); const owing = [...new Set(rs.map(r => r.owing))].sort();
    matrix(el, ctx, { data: rs, cls: 'compact pm', rows: [{ label: 'Owed', get: r => r.owed, tip: k => [['Entity owed', D.ENAME[k]]] }], col: { values: owing, get: r => r.owing },
      measures: [{ label: 'Difference', f: s => s.length ? sum(s, r => r.amount) : null, fmt: v => v == null ? '' : Math.abs(v) < .005 ? '0.00' : F.m(v), cf: v => v == null ? '' : Math.abs(v) < .005 ? 'background:#E3F1E3;color:#0E6B0E' : 'background:#FCEBD5;color:#8A4500;font-weight:600', tip: (s, v) => s.length ? [['Pair', s[0].owed + ' → ' + s[0].owing], ['Difference', F.c(v)], ['Lines', String(s.length)]] : [] }],
      onCell: (p, c) => c && setX(ctx, { owed: p[0], owing: c }, p[0] + ' → ' + c) }); } },
  { type: 'table', title: 'Pairs · balances, difference, open lines · X → P reads "X is owed by P"', x: 23, y: 611, w: 1553, h: 370, render: (el, ctx) => table(el, ctx, { data: pairsAgg(Lpair(ctx)), sort: { i: 3, desc: true }, total: true, onRow: r => setX(ctx, { pair: r.pair }, r.pair),
    cols: [{ label: 'Pair', get: r => r.pair }, { label: 'Receivable balance', get: r => r.R, fmt: F.c, align: 'r', total: d => sum(d, r => r.R) }, { label: 'Payable balance', get: r => r.P, fmt: F.c, align: 'r', total: d => sum(d, r => r.P) }, { label: 'Pair difference', get: r => Math.abs(r.diff), fmt: (v, r) => Math.abs(r.diff) < .005 ? '0.00' : F.c(r.diff), align: 'r', style: (v, r) => Math.abs(r.diff) >= .005 ? 'color:#B85C00;font-weight:600' : '', total: d => sum(d, r => r.diff) }, { label: 'Unmatched lines', get: r => r.open, align: 'r', fmt: F.n }, { label: 'Oldest open item', get: r => r.oldest, fmt: F.dt }, { label: 'Pair status', get: r => Math.abs(r.diff) < .005 && !r.open ? 'Ties' : 'Off', style: v => v === 'Ties' ? 'color:#107C10;font-weight:600' : 'color:#B85C00;font-weight:600' }] }) }
] };
const wlCols = [
  { label: '', get: r => r.flag, w: 24, align: 'c', sortBy: r => stOrd[r.status], style: (v, r) => `color:${stCol[r.status]}` },
  { label: 'Status', get: r => r.status, sortBy: r => stOrd[r.status], style: (v, r) => `color:${stCol[r.status]};font-weight:600` },
  { label: 'Pair', get: r => r.pair }, { label: 'Entity', get: r => r.ent }, { label: 'Side', get: r => r.side }, { label: 'Posting date', get: r => r.date, fmt: F.dt }, { label: 'Entry no', get: r => r.id, align: 'r' }, { label: 'Description', get: r => r.desc }, { label: 'Source code', get: r => r.src }, { label: 'Source no', get: r => r.srcNo }, { label: 'Partner', get: r => r.partner }, { label: 'Resolved by', get: r => r.resolved }, { label: 'Match group', get: r => r.mg }, { label: 'Match rule', get: r => r.rule }, { label: 'Amount', get: r => r.amount, fmt: F.c, align: 'r', total: d => sum(d, r => r.amount) }];
const worklist = { name: 'Pair worklist', visuals: [
  { type: 'textbox', x: 24, y: 28, w: 720, h: 64, pad: 0, render: head('Pair worklist', 'Unmatched and unknown-partner lines first. This is the list someone works through at month end.') },
  SL('month', 'Month', 764, 23, 186, 64, ML), SL('pair', 'Pair', 962, 23, 244, 64), SL('status', 'Status', 1220, 24, 172, 64), SL('sameEnt', 'Same entity', 1406, 24, 172, 64),
  card4(23, 105, 377, 128, '▲ Unmatched $ in this filter', rs => ({ value: F.d0(abs(unm(rs))), color: '#D13438', sub: unm(rs).length + ' lines' })),
  card4(416, 105, 377, 128, '◇ Unknown partner $', rs => { const u = rs.filter(r => r.status === 'Unknown partner'); return { value: F.d0(abs(u)), color: '#7A4FB5', sub: u.length + ' lines' }; }),
  card4(808, 105, 377, 128, 'Open lines — still need a person', rs => ({ value: F.n(rs.filter(r => r.status === 'Unmatched' || r.status === 'Unknown partner').length), sub: 'of ' + F.n(rs.length) + ' lines in the filter' })),
  card4(1199, 105, 377, 128, 'Oldest open line, days since posting', rs => { const o = rs.filter(r => r.status === 'Unmatched' || r.status === 'Unknown partner'); const d = o.length ? ASOF - Math.min(...o.map(r => r.date)) : 0; return { value: F.n(d), color: d > 60 ? '#D13438' : '#101720', sub: 'as at ' + F.dt(ASOF) }; }),
  { type: 'table', title: 'Worklist · receivable lines (1325) and payable lines (3320), unmatched and unknown first', x: 24, y: 269, w: 1552, h: 710, render: (el, ctx) => table(el, ctx, { data: L(ctx), cols: wlCols, sort: { i: 1, desc: false }, total: true }) }
] };
const feature = { name: 'IC feature', visuals: [
  hdr('Is the intercompany feature used?', 'Lines posted through Business Central\'s IC journal carry a partner code. Ordinary journals to 1325/3320 do not, and the standard IC report never sees them.'),
  SL('month', 'Month', 1220, 24, 172, 64, ML), SL('ent', 'Entity', 1406, 24, 172, 64),
  card4(24, 105, 377, 128, 'Lines posted through the IC feature', rs => ({ value: F.n(rs.filter(r => r.src === 'INTERCOMP').length), sub: 'source code INTERCOMP' })),
  card4(416, 105, 377, 128, 'Dollars posted through the IC feature (absolute)', rs => ({ value: F.d0(abs(rs.filter(r => r.src === 'INTERCOMP'))) })),
  card4(808, 105, 377, 128, 'Share of all intercompany lines', rs => { const v = rs.filter(r => r.src === 'INTERCOMP').length / (rs.length || 1); return { value: F.p(v), bar: v, barColor: '#31506E' }; }),
  card4(1200, 105, 377, 128, '◇ Lines sent to the posting entity itself', rs => ({ value: F.n(rs.filter(r => r.sameEnt === 'Yes').length), color: '#7A4FB5', sub: 'partner = own company' })),
  { type: 'matrix', title: 'Lines by entity and source code · INTERCOMP = IC journal, SALES / PURCHASES = IC documents, GENJNL = ordinary journal', x: 23, y: 266, w: 900, h: 712, render: (el, ctx) => matrix(el, ctx, { data: L(ctx), xKey: 'ent', rows: [{ label: 'Entity', get: r => r.ent, tip: k => [['Entity', D.ENAME[k]]] }], col: { values: ['INTERCOMP', 'GENJNL', 'SALES', 'PURCHASES'], get: r => r.src }, measures: [{ label: 'Lines', f: rs => rs.length, fmt: v => v ? F.n(v) : '', cf: (v) => v ? `background:rgba(49,80,110,${Math.min(.35, v / 400).toFixed(2)})` : '' }] }) },
  { type: 'textbox', x: 939, y: 266, w: 637, h: 712, render: (el, ctx) => { const rs = L(ctx), n = rs.length, gj = rs.filter(r => r.src === 'GENJNL').length; el.innerHTML = `<div class="note"><h3>What this page shows</h3><p><b>${F.p(gj / (n || 1))}</b> of intercompany lines in this filter were posted as ordinary general journals. Business Central's own intercompany report lists only lines that carry an IC partner code, so it misses all of these.</p><p>This report pairs the two sides without the partner code. It reads the partner from the customer or vendor the line was posted to, or failing that from the description. Then it matches on four rules:</p><ol><li><b>Rule 1</b> — same IC partner code on both sides (IC feature).</li><li><b>Rule 2</b> — same description on both sides.</li><li><b>Rule 3</b> — same amount, opposite sign, within a 5-day window.</li><li><b>Rule 4</b> — a reversal pair on the same side that cancels out.</li></ol><p>Anything left is <b>unmatched</b>, and lands on the pair worklist with its oldest date.</p></div>`; } }
] };
const register = { name: 'Matched register', visuals: [
  hdr('Matched register', 'Every match group and the rule that made it. Days apart = gap between the two sides.'),
  SL('month', 'Month', 1220, 24, 172, 64, ML), SL('pair', 'Pair', 1406, 24, 172, 64),
  card4(23, 105, 250, 128, '● Rule 2 · same description, both sides', rs => ({ value: F.d0(sum(rs.filter(r => r.rule.startsWith('Rule 2') && r.amount > 0), r => r.amount)), color: '#107C10' })),
  card4(284, 105, 250, 128, '● Rule 3 · same amount inside the window', rs => ({ value: F.d0(sum(rs.filter(r => r.rule.startsWith('Rule 3') && r.amount > 0), r => r.amount)), color: '#107C10' })),
  card4(546, 105, 250, 128, '● Rule 4 · reversal pairs, same side', rs => ({ value: F.d0(sum(rs.filter(r => r.rule.startsWith('Rule 4') && r.amount > 0), r => r.amount)), color: '#107C10' })),
  { type: 'cols', title: 'Matched dollars by month and rule', x: 812, y: 105, w: 764, h: 162, render: (el, ctx) => { const rs = L(ctx).filter(r => r.mg && r.amount > 0); cols(el, ctx, { cats: D.CM.map(m => U.mlabel(m).slice(0, 3)), catFull: D.CM.map(U.mlabel), catName: 'Month', stacked: true, left: 50, bottom: 22, series: [['Rule 2', '#31506E'], ['Rule 3', '#7C8898'], ['Rule 4', '#CBD3DE']].map(([n, c]) => ({ name: n, color: c, values: D.CM.map(m => sum(rs.filter(r => r.month === m && r.rule.startsWith(n)), r => r.amount)) })) }); } },
  { type: 'table', title: 'Register · every match group · days apart = spread between the two sides', x: 23, y: 281, w: 1553, h: 698, render: (el, ctx) => table(el, ctx, { data: L(ctx).filter(r => r.mg), sort: { i: 0, desc: false }, total: true, cols: [{ label: 'Match group', get: r => r.mg }, { label: 'Match rule', get: r => r.rule }, { label: 'Pair', get: r => r.pair }, { label: 'Entity', get: r => r.ent }, { label: 'Side', get: r => r.side }, { label: 'Posting date', get: r => r.date, fmt: F.dt }, { label: 'Entry no', get: r => r.id, align: 'r' }, { label: 'Description', get: r => r.desc }, { label: 'Amount', get: r => r.amount, fmt: F.c, align: 'r', total: d => sum(d, r => r.amount) }, { label: 'Days apart', get: r => r.days, align: 'r' }, { label: 'Group difference', get: r => r.gd, fmt: v => Math.abs(v) < .005 ? '0.00' : F.c(v), align: 'r' }, { label: 'Status', get: r => r.status, style: () => 'color:#107C10;font-weight:600' }] }) }
] };
const probe = { name: 'Data probe', visuals: [
  hdr('Data probe', 'How the lines were posted and how the partner on each line was worked out. This page is for checking the data.'),
  SL('month', 'Month', 1220, 16, 172, 64, ML), SL('ent', 'Entity', 1406, 15, 172, 64),
  card4(23, 105, 377, 128, 'Lines loaded (1325 + 3320)', rs => ({ value: F.n(rs.length), sub: F.n(recv(rs).length) + ' receivable · ' + F.n(rs.length - recv(rs).length) + ' payable' })),
  card4(416, 105, 377, 128, 'Entities with intercompany traffic', rs => ({ value: F.n(new Set(rs.map(r => r.ent)).size), sub: 'of ' + D.ENT.length + ' entities in the group' })),
  card4(808, 105, 377, 128, '◇ Unknown partner $', rs => ({ value: F.d0(abs(rs.filter(r => r.status === 'Unknown partner'))), color: '#7A4FB5' })),
  card4(1199, 105, 377, 128, 'Widest gap between the two sides of a match, days', rs => ({ value: F.n(Math.max(0, ...rs.filter(r => r.days != null).map(r => r.days))), sub: 'window allowed: 5 days' })),
  { type: 'matrix', title: 'Who the IC lines were posted to, and the partner the resolver read', x: 24, y: 254, w: 770, h: 725, render: (el, ctx) => matrix(el, ctx, { data: L(ctx), cls: 'compact', rows: [{ label: 'Entity', get: r => r.ent }, { label: 'Side', get: r => r.side }, { label: 'Resolved by', get: r => r.resolved }, { label: 'Partner', get: r => r.partner }], measures: [{ label: 'Lines', f: rs => rs.length, fmt: F.n }, { label: 'Unmatched $', f: rs => abs(rs.filter(r => r.status === 'Unmatched' || r.status === 'Unknown partner')), fmt: v => v ? F.c(v) : '', cf: v => v ? 'color:#D13438' : '' }] }) },
  { type: 'matrix', title: 'By entity and side — source types and codes say HOW the lines were posted', x: 808, y: 254, w: 768, h: 725, render: (el, ctx) => matrix(el, ctx, { data: L(ctx), cls: 'compact', rows: [{ label: 'Entity', get: r => r.ent }, { label: 'Side', get: r => r.side }], measures: [{ label: 'Lines', f: rs => rs.length, fmt: F.n }, { label: 'Receivable', f: rs => sum(recv(rs), r => r.amount), fmt: F.m }, { label: 'Payable', f: rs => sum(rs.filter(r => r.side === 'Payable 3320'), r => r.amount), fmt: F.m }, { label: 'Source types', align: 'l', f: rs => [...new Set(rs.map(r => r.srcType))].join(', '), fmt: v => v }, { label: 'Source codes', align: 'l', f: rs => [...new Set(rs.map(r => r.src))].join(', '), fmt: v => v }] }) }
] };
REPORTS.push({ id: 'ic', title: 'Intercompany reconciliation', short: 'Intercompany', w: 1600, h: 1000, theme: { bg: '#F5F4F1' }, vals, pages: [matrixPage, worklist, feature, register, probe] });
}

/* ===================================================================
   AGED RECEIVABLES — 1600 × 1000, four pages, dark rail
   =================================================================== */
{
const ASOFS = D.ARM.slice(-12).map(U.mEnd);
const vals = { company: [...new Set(D.inv.map(i => i.company))].sort(), asof: ASOFS, lcy: ['AUD'], grp: ['Tenant', 'Ex-tenant', 'Commercial', 'Government', 'Refund'], state: ['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'], contract: [...new Set(D.cust.map(c => c.contract))].sort(), sub: [...new Set(D.cust.map(c => c.sub))].sort(), cc: [...new Set(D.cust.map(c => c.cc))].sort(), proj: [...new Set(D.cust.map(c => c.proj))].sort() };
const BK = ['Current', '1–30', '31–60', '61–90', '90+'];
const BKC = ['#27896C', '#7DB8A2', '#E8A15A', '#E64A19', '#9E2A10'];
const bucket = d => d <= 0 ? 'Current' : d <= 30 ? '1–30' : d <= 60 ? '31–60' : d <= 90 ? '61–90' : '90+';
const A = ctx => single(ctx, 'asof', ASOFS[11]);
const inv = ctx => rows(ctx, D.inv, { noX: true });
const openAt = (list, a) => { const out = []; for (const i of list) if (i.date <= a && (i.paid == null || i.paid > a)) { const d = a - i.due; out.push({ i, cust: i.cust, custNo: i.cust.no, company: i.company, grp: i.grp, state: i.state, lcy: 'AUD', contract: i.contract, sub: i.sub, cc: i.cc, proj: i.proj, dpd: d, bucket: bucket(d), amt: i.amt }); } return out; };
const OPEN = ctx => rows(ctx, openAt(inv(ctx), A(ctx)));
const bal = o => sum(o, x => x.amt), od = o => sum(o.filter(x => x.dpd > 0), x => x.amt);
const sales = (list, a, b) => sum(list, i => i.type === 'Invoice' && i.date > a && i.date <= b ? i.amt : 0);
const dso = (list, a) => { const o = openAt(list, a); return bal(o) / (sales(list, a - 90, a) || 1) * 90; };
const prevEnd = a => U.mStart(U.mkey(a)) - 1;
const collected = (list, a) => sum(list, i => i.paid != null && i.paid >= U.mStart(U.mkey(a)) && i.paid <= a && i.type === 'Invoice' ? i.amt : 0);
const cei = (list, a) => { const b = prevEnd(a), beg = bal(openAt(list, b)), s = sales(list, b, a), eo = openAt(list, a), end = bal(eo), cur = sum(eo.filter(x => x.dpd <= 0), x => x.amt); return (beg + s - end) / ((beg + s - cur) || 1); };
const DSO_T = 42, CEI_T = .85;
const SLs = (o = {}) => [
  SL('company', 'Company', o.cx ?? 592, 21, 240, 64, { cls: 'ar' }), SL('asof', 'As of date', o.ax ?? 976, 21, 240, 64, { cls: 'ar', single: true, def: ASOFS[11], noFilter: true, label_: F.dt }),
  SL('lcy', 'Currency', o.lx ?? 1234, 21, 122, 64, { cls: 'ar' }), SL('grp', 'Customer posting group', o.gx ?? 1370, 21, 206, 64, { cls: 'ar' }),
  ...(o.state ? [SL('state', 'State', o.state, 21, o.sw || 140, 64, { cls: 'ar' })] : [])
];
const pagesA = ['Executive overview', 'Ageing detail', 'Customer overdue', 'Customer detail'];
const rail = (pi, title, sub) => [
  { type: 'shape', x: 0, y: 0, w: 250, h: 1000, pad: 0, cls: 'arrail', render: () => {} },
  { type: 'textbox', x: 21, y: 28, w: 220, h: 60, pad: 0, render: txt('<div class="ar-t">Accounts receivable</div><div class="ar-s">Northwind Housing Group</div>') },
  { type: 'nav', x: 8, y: 120, w: 234, h: 190, pad: 0, render: el => { el.innerHTML = `<div class="pnav">${pagesA.map((p, i) => `<button class="${i === pi ? 'on' : ''}" data-i="${i}">${esc(p)}</button>`).join('')}</div>`; el.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); S.drill.ar = null; go('ar', +b.dataset.i); }); } },
  { type: 'textbox', x: 21, y: 900, w: 220, h: 90, pad: 0, render: txt('<div class="ar-f">Source: Business Central · customer ledger entries<br>Refreshed 06:00 · 10:00 · 14:00 · 18:00<br>Fictional demo data</div>') },
  { type: 'textbox', x: 265, y: 21, w: 320, h: 70, pad: 0, render: head(title, sub) }
];
const drill = (r, from) => { S.drill.ar = { key: 'custNo', val: r.custNo || r.no, label: (r.custNo || r.no) + ' — ' + r.name, page: 'Customer detail', from }; S.xf.ar = null; go('ar', 3); };
const custAgg = o => [...group(o, x => x.custNo)].map(([no, g]) => { const c = g[0].cust, r = { no, custNo: no, name: c.name, grp: c.grp, state: c.state, limit: c.limit, bal: bal(g), od: od(g), oldest: Math.max(0, ...g.map(x => x.dpd)) }; BK.forEach(b => r[b] = sum(g.filter(x => x.bucket === b), x => x.amt)); return r; });

const exec = { name: 'Executive overview', visuals: [...rail(0, 'Executive overview', 'Ageing at the as-of date · all companies in AUD'), ...SLs(),
  ...[0, 1, 2, 3, 4].map(k => ({ type: 'card', x: 266 + k * 265, y: 112, w: 250, h: 172, cls: 'kp', render: (el, ctx) => {
    const list = inv(ctx), a = A(ctx), p = prevEnd(a), o = OPEN(ctx), po = rows(ctx, openAt(list, p));
    if (k === 0) { const v = bal(o), pv = bal(po), d = (v - pv) / (pv || 1); return card(el, ctx, { label: 'Total AR outstanding', value: F.m(v), sub: `<b style="color:${d > 0 ? '#BA400B' : '#27896C'}">${d >= 0 ? '+' : ''}${F.p(d)}</b> vs ${esc(F.ds(p))}`, subHtml: 1 }); }
    if (k === 1) { const v = od(o), s = v / (bal(o) || 1); return card(el, ctx, { label: 'Overdue', value: F.m(v), sub: `<b style="color:#BA400B">${F.p(s)}</b> of total AR`, subHtml: 1, bar: s, barColor: '#BA400B' }); }
    if (k === 2) { const v = dso(list, a), d = v - DSO_T; return card(el, ctx, { label: 'DSO', value: v.toFixed(1), sub: `<b style="color:${d > 0 ? '#BA400B' : '#27896C'}">${d >= 0 ? '+' : ''}${d.toFixed(1)} d</b> vs ${DSO_T.toFixed(1)} target`, subHtml: 1, bar: Math.min(1, DSO_T / v), barColor: d > 0 ? '#E64A19' : '#27896C' }); }
    if (k === 3) { const v = collected(list, a), t = sales(list, p, a) * .96, s = v / (t || 1); return card(el, ctx, { label: 'Collected MTD', value: F.m(v), sub: `<b style="color:${s >= 1 ? '#27896C' : '#BA400B'}">${F.p(s)}</b> of ${F.m(t)} target`, subHtml: 1, bar: s, barColor: '#27896C' }); }
    const v = cei(list, a), pv = cei(list, p), d = (v - pv) * 100; return card(el, ctx, { label: 'CEI', value: F.p(v), sub: `<b style="color:${d >= 0 ? '#27896C' : '#BA400B'}">${d >= 0 ? '+' : ''}${d.toFixed(1)} pp</b> collection effectiveness · target ${F.p(CEI_T)}`, subHtml: 1, bar: v, barColor: v >= CEI_T ? '#27896C' : '#E64A19' });
  } })),
  { type: 'cols', title: 'Ageing profile', x: 266, y: 300, w: 680, h: 334, render: (el, ctx) => { const o = OPEN(ctx), t = bal(o) || 1, v = BK.map(b => sum(o.filter(x => x.bucket === b), x => x.amt)); cols(el, ctx, { cats: BK, catName: 'Due-date bucket', series: [{ name: 'Amount', color: i => BKC[i], values: v }], labels: true, legend: false, bottom: 42, sub: v.map(x => [F.p(x / t)]), selKey: 'bucket', onClick: i => setX(ctx, { bucket: BK[i] }, 'Bucket ' + BK[i]) }); } },
  { type: 'combo', title: 'Balance & DSO trend', x: 266, y: 648, w: 680, h: 334, render: (el, ctx) => { const list = inv(ctx), xs = ASOFS.filter(a => a <= A(ctx)).slice(-12); const os = xs.map(a => rows(ctx, openAt(list, a)));
    cols(el, ctx, { cats: xs.map(a => U.MON[U.ymd(a)[1] - 1].slice(0, 3)), catFull: xs.map(F.dt), catName: 'Month-end', stacked: true, series: [{ name: 'Current', color: '#27896C', values: os.map(o => sum(o.filter(x => x.dpd <= 0), x => x.amt)) }, { name: 'Overdue', color: '#E64A19', values: os.map(od) }], line: { name: 'DSO (days)', color: '#1A1917', values: xs.map(a => dso(list, a)), fmt: v => v.toFixed(0) } }); } },
  { type: 'map', title: 'Distribution by state', x: 963, y: 300, w: 613, h: 458, render: (el, ctx) => { const o = OPEN(ctx), g = group(o, x => x.state), max = Math.max(1, ...[...g.values()].map(bal));
    const P = { WA: [0, 26, 31, 46], NT: [31, 6, 21, 34], SA: [31, 40, 21, 30], QLD: [52, 0, 28, 46], NSW: [52, 46, 28, 20], VIC: [52, 66, 19, 13], ACT: [82, 54, 10, 9], TAS: [57, 84, 11, 12] };
    const W = ctx.w, H = ctx.h, sx = W / 100, sy = H / 100;
    el.innerHTML = `<svg width="${W}" height="${H}" class="ch">${Object.entries(P).map(([s, [x, y, w, h]]) => { const v = g.has(s) ? bal(g.get(s)) : 0, t = v / max, st = PBI.isSel(ctx, 'state', s); return `<g class="hit" data-s="${s}" style="cursor:pointer;${st === false ? 'opacity:.35' : ''}" data-tip="${T([['State', s], ['AR balance', F.d0(v)], ['Customers', String(g.has(s) ? new Set(g.get(s).map(x => x.custNo)).size : 0)]])}"><rect x="${x * sx + 2}" y="${y * sy + 2}" width="${w * sx - 4}" height="${h * sy - 4}" rx="6" fill="rgb(${Math.round(233 - t * 194)},${Math.round(240 - t * 103)},${Math.round(236 - t * 128)})"/><text x="${(x + w / 2) * sx}" y="${(y + h / 2) * sy - 2}" text-anchor="middle" class="mp-s" fill="${t > .5 ? '#fff' : '#1A1917'}">${s}</text><text x="${(x + w / 2) * sx}" y="${(y + h / 2) * sy + 14}" text-anchor="middle" class="mp-v" fill="${t > .5 ? '#fff' : '#1A1917'}">${F.m(v)}</text></g>`; }).join('')}</svg>`;
    el.querySelectorAll('.hit').forEach(n => n.onclick = e => { e.stopPropagation(); setX(ctx, { state: n.dataset.s }, 'State ' + n.dataset.s); }); } },
  { type: 'bars', title: 'State', x: 963, y: 772, w: 613, h: 210, render: (el, ctx) => { const g = group(OPEN(ctx), x => x.state); hbars(el, ctx, { items: [...g].map(([k, o]) => ({ key: k, label: k, value: bal(o) })).sort((a, b) => b.value - a.value), color: '#27896C', key: 'state', keyName: 'State', valName: 'AR balance', onClick: it => setX(ctx, { state: it.key }, 'State ' + it.key) }); } }
] };
const bucketCols = BK.map((b, i) => ({ label: b, get: r => r[b], fmt: v => v ? F.c(v) : '', align: 'r', total: d => sum(d, r => r[b]), style: v => v && i >= 3 ? 'color:#BA400B' : '' }));
const ageing = { name: 'Ageing detail', visuals: [...rail(1, 'Ageing detail', 'Customer by bucket · click a customer to drill through'), ...SLs({ state: 440, cx: 621, ax: 988, lx: 1228, gx: 1343, sw: 166 }).map(v => v.key === 'company' ? Object.assign(v, { w: 352 }) : v.key === 'lcy' ? Object.assign(v, { w: 100 }) : v.key === 'grp' ? Object.assign(v, { w: 233 }) : v.key === 'asof' ? Object.assign(v, { x: 988, w: 226 }) : v),
  { type: 'table', title: 'Ageing matrix — customer', x: 266, y: 111, w: 1310, h: 578, render: (el, ctx) => table(el, ctx, { data: custAgg(OPEN(ctx)), sort: { i: 8, desc: true }, total: true, onRow: r => drill(r, 1),
    cols: [{ label: 'No.', get: r => r.no }, { label: 'Name', get: r => r.name }, { label: 'Posting group', get: r => r.grp }, ...bucketCols, { label: 'AR balance', get: r => r.bal, fmt: F.c, align: 'r', total: d => sum(d, r => r.bal), style: () => 'font-weight:600' }] }) },
  { type: 'matrix', title: 'Ageing by posting group', x: 265, y: 704, w: 868, h: 278, render: (el, ctx) => matrix(el, ctx, { data: OPEN(ctx), xKey: 'grp', rows: [{ label: 'Posting group', get: r => r.grp }], col: { values: BK, get: r => r.bucket }, measures: [{ label: 'Amount', f: rs => bal(rs), fmt: v => v ? F.m(v) : '', cf: (v) => v > 0 ? '' : '' }] }) },
  { type: 'table', title: 'Ageing movement vs last month', x: 1148, y: 704, w: 428, h: 278, render: (el, ctx) => { const o = OPEN(ctx), p = rows(ctx, openAt(inv(ctx), prevEnd(A(ctx)))); table(el, ctx, { data: BK.map(b => { const v = sum(o.filter(x => x.bucket === b), x => x.amt), pv = sum(p.filter(x => x.bucket === b), x => x.amt); return { b, v, d: (v - pv) / (pv || 1) }; }), total: true,
    cols: [{ label: 'Bucket', get: r => r.b, sortBy: r => BK.indexOf(r.b) }, { label: 'Amount', get: r => r.v, fmt: F.m, align: 'r', total: d => sum(d, r => r.v) }, { label: 'vs last month', get: r => r.d, fmt: v => (v >= 0 ? '▲ +' : '▼ ') + F.p(v), align: 'r', style: (v, r) => (v > 0) === (r.b !== 'Current') ? 'color:#BA400B' : 'color:#27896C' }] }); } }
] };
const overdue = { name: 'Customer overdue', visuals: [...rail(2, 'Customer overdue', 'Who to call first · refunds and ex-tenants excluded'), ...SLs({ state: 559, cx: 715, ax: 1016, lx: 1258, gx: 1377, sw: 142 }).map(v => v.key === 'company' ? Object.assign(v, { w: 286 }) : v.key === 'asof' ? Object.assign(v, { w: 228 }) : v.key === 'lcy' ? Object.assign(v, { w: 106 }) : v.key === 'grp' ? Object.assign(v, { w: 199 }) : v),
  ...[['AR balance', o => F.m(bal(o)), ''], ['Overdue', o => F.m(od(o)), '#BA400B'], ['Oldest item days', o => F.n(Math.max(0, ...o.map(x => x.dpd))), ''], ['Avg days delinquent', o => { const ov = o.filter(x => x.dpd > 0 && x.amt > 0); return (sum(ov, x => x.dpd * x.amt) / (sum(ov, x => x.amt) || 1)).toFixed(1); }, '']].map(([l, f, c], i) => ({ type: 'card', x: 266 + i * 328, y: 112, w: 316, h: 164, cls: 'kp', render: (el, ctx) => { const o = OPEN(ctx); card(el, ctx, { label: l, value: f(o), color: c || null, sub: ['open balance at ' + F.dt(A(ctx)), F.p(od(o) / (bal(o) || 1)) + ' of AR is past due', 'days past due, oldest open item', 'dollar-weighted, overdue items'][i] }); } })),
  { type: 'table', title: 'Top debtors by overdue balance (refund / ex-tenant excluded) · click a row to drill through', x: 264, y: 293, w: 1312, h: 689, render: (el, ctx) => table(el, ctx, { data: custAgg(OPEN(ctx)).filter(r => r.grp !== 'Refund' && r.grp !== 'Ex-tenant' && r.od > 0), sort: { i: 4, desc: true }, total: true, onRow: r => drill(r, 2),
    cols: [{ label: 'Name', get: r => r.name }, { label: 'No.', get: r => r.no }, { label: 'Posting group', get: r => r.grp }, { label: 'AR balance', get: r => r.bal, fmt: F.c, align: 'r', total: d => sum(d, r => r.bal) }, { label: 'Overdue', get: r => r.od, fmt: F.c, align: 'r', total: d => sum(d, r => r.od), style: () => 'color:#BA400B;font-weight:600' }, { label: 'Oldest item days', get: r => r.oldest, align: 'r', fmt: F.n, style: v => v > 90 ? 'color:#9E2A10;font-weight:600' : '' }, { label: 'Credit limit utilisation', get: r => r.bal / r.limit, align: 'l', html: v => `<span class="ut"><i style="width:${Math.min(100, v * 100).toFixed(0)}%;background:${v > 1 ? '#9E2A10' : v > .8 ? '#E64A19' : '#27896C'}"></i></span>${F.p(v)}` }] }) }
] };
const detail = { name: 'Customer detail', visuals: [...rail(3, 'Customer detail', 'Every open entry at the as-of date'), ...SLs({ state: 466, cx: 621, ax: 988, lx: 1228, gx: 1343, sw: 140 }).map(v => v.key === 'company' ? Object.assign(v, { w: 352 }) : v.key === 'asof' ? Object.assign(v, { w: 226 }) : v.key === 'lcy' ? Object.assign(v, { w: 100 }) : v.key === 'grp' ? Object.assign(v, { w: 233 }) : v),
  SL('contract', 'Housing contract', 266, 92, 206, 60, { cls: 'ar' }), SL('sub', 'Sub-program', 484, 92, 206, 60, { cls: 'ar' }), SL('cc', 'Cost centre', 704, 92, 206, 60, { cls: 'ar' }), SL('proj', 'Projects', 920, 92, 206, 60, { cls: 'ar' }),
  { type: 'table', title: 'Customer detail', x: 265, y: 160, w: 1311, h: 822, render: (el, ctx) => table(el, ctx, { data: OPEN(ctx), sort: { i: 16, desc: true }, total: true,
    cols: [{ label: 'Customer no.', get: r => r.custNo }, { label: 'Customer name', get: r => r.cust.name }, { label: 'Posting group', get: r => r.grp }, { label: 'State', get: r => r.state }, { label: 'Document type', get: r => r.i.type }, { label: 'Document no.', get: r => r.i.doc }, { label: 'Description', get: r => r.i.desc }, { label: 'Housing contract', get: r => r.contract }, { label: 'Sub-program', get: r => r.sub }, { label: 'Cost centre', get: r => r.cc }, { label: 'Project', get: r => r.proj },
      ...BK.map((b, i) => ({ label: b, get: r => r.bucket === b ? r.amt : 0, fmt: v => v ? F.c(v) : '', align: 'r', total: d => sum(d.filter(r => r.bucket === b), r => r.amt), style: v => v && i >= 3 ? 'color:#BA400B' : '' })),
      { label: 'AR balance', get: r => r.amt, fmt: F.c, align: 'r', total: d => sum(d, r => r.amt) }, { label: 'Overdue', get: r => r.dpd > 0 ? r.amt : 0, fmt: v => v ? F.c(v) : '', align: 'r', total: d => od(d) }, { label: 'Days past due', get: r => Math.max(0, r.dpd), align: 'r', fmt: F.n }] }) }
] };
REPORTS.push({ id: 'ar', title: 'Aged receivables dashboard', short: 'Aged receivables', w: 1600, h: 1000, theme: { bg: '#F5F4F1' }, vals, pages: [exec, ageing, overdue, detail] });
}
}
