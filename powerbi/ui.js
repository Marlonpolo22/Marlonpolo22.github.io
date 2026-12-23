/* Report engine: canvas, visual containers, slicers, cross-filter, charts, matrix, table */
{
const $ = (s, e = document) => e.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const U = DATA.util;
const abbr = a => a >= 1e9 ? (a / 1e9).toFixed(2) + 'bn' : a >= 1e6 ? (a / 1e6).toFixed(2) + 'M' : a >= 1e3 ? (a / 1e3).toFixed(1) + 'K' : a.toFixed(0);
const F = {
  m: v => v == null || !isFinite(v) ? '' : (v < 0 ? '-$' : '$') + abbr(Math.abs(v)),
  c: v => v == null || v === '' || !isFinite(v) ? '' : (+v).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  d0: v => v == null || !isFinite(v) ? '' : (v < 0 ? '-$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-AU'),
  n: v => v == null || !isFinite(v) ? '' : Math.round(v).toLocaleString('en-AU'),
  p: v => v == null || !isFinite(v) ? '' : (v * 100).toFixed(1) + '%',
  dt: n => { if (n == null) return ''; const [y, m, d] = U.ymd(n); return String(d).padStart(2, '0') + ' ' + U.MON[m - 1] + ' ' + y; },
  ds: n => { if (n == null) return ''; const [, m, d] = U.ymd(n); return d + ' ' + U.MON[m - 1]; }
};
const sum = (a, f) => { let s = 0; for (const r of a) s += f(r); return s; };
const group = (a, f) => { const m = new Map(); for (const r of a) { const k = f(r); let g = m.get(k); if (!g) m.set(k, g = []); g.push(r); } return m; };

/* ---------------- state ---------------- */
const S = { rep: null, page: {}, f: {}, xf: {}, open: null, exp: {}, sort: {}, drill: {}, scroll: {}, fit: 'page' };
const REPORTS = [];

/* filter a list by the current page's slicers + cross-filter + drill-through */
function rows(ctx, list, opt = {}) {
  const rep = ctx.rep, f = S.f[rep.id], page = ctx.page;
  const keys = page.visuals.filter(v => v.type === 'slicer' && !v.noFilter).map(v => v.key);
  const xf = S.xf[rep.id], dr = S.drill[rep.id];
  const tests = [];
  for (const k of keys) {
    if (opt.skip && opt.skip.includes(k)) continue;
    const sel = f[k];
    if (sel == null) continue;
    if (sel.from != null || sel.to != null) tests.push(r => r[k] === undefined || ((sel.from == null || r[k] >= sel.from) && (sel.to == null || r[k] <= sel.to)));
    else if (sel.size) tests.push(r => r[k] === undefined || sel.has(r[k]));
  }
  if (xf && xf.src !== ctx.id && xf.page === page.name && !opt.noX) for (const [k, v] of Object.entries(xf.test)) tests.push(r => r[k] === undefined || r[k] === v);
  if (dr && dr.page === page.name) tests.push(r => r[dr.key] === undefined || r[dr.key] === dr.val);
  return tests.length ? list.filter(r => tests.every(t => t(r))) : list;
}
function setX(ctx, test, label) {
  const cur = S.xf[ctx.rep.id];
  const same = cur && cur.src === ctx.id && JSON.stringify(cur.test) === JSON.stringify(test);
  S.xf[ctx.rep.id] = same ? null : { src: ctx.id, page: ctx.page.name, test, label };
  draw();
}
const isSel = (ctx, k, v) => { const x = S.xf[ctx.rep.id]; return x && x.src === ctx.id && x.page === ctx.page.name ? x.test[k] === v : null; };

/* ---------------- tooltip ---------------- */
const tip = $('#tip');
document.addEventListener('mousemove', e => {
  const t = e.target.closest && e.target.closest('[data-tip]');
  if (!t) { tip.hidden = true; return; }
  tip.innerHTML = t.dataset.tip; tip.hidden = false;
  const W = innerWidth, x = e.clientX + 14, y = e.clientY + 14, w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.min(x, W - w - 8) + 'px'; tip.style.top = (y + h > innerHeight - 8 ? e.clientY - h - 10 : y) + 'px';
});
const T = rows => esc(rows.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join(''));

/* ---------------- slicer ---------------- */
function slicer(el, ctx, v) {
  const rep = ctx.rep, f = S.f[rep.id], vals = typeof v.values === 'function' ? v.values(ctx) : rep.vals[v.key];
  const lab = x => (v.label_ ? v.label_(x) : x);
  const sel = f[v.key];
  const id = ctx.id;
  if (v.range) {
    el.innerHTML = `<div class="sl-h">${esc(v.label)}</div><div class="sl-range"><input type="date" data-k="from" value="${sel && sel.from != null ? iso(sel.from) : ''}"><input type="date" data-k="to" value="${sel && sel.to != null ? iso(sel.to) : ''}"></div>`;
    el.querySelectorAll('input').forEach(i => i.onchange = () => { const cur = Object.assign({}, f[v.key] || {}); const n = i.value ? Date.UTC(...i.value.split('-').map((x, j) => j === 1 ? x - 1 : +x)) / 864e5 : null; cur[i.dataset.k] = n; f[v.key] = cur.from == null && cur.to == null ? null : cur; draw(); });
    return;
  }
  const txt = v.single ? lab(sel && sel.size ? [...sel][0] : v.def) : !sel || !sel.size ? 'All' : sel.size === 1 ? lab([...sel][0]) : 'Multiple selections';
  const open = S.open === id;
  el.innerHTML = `<div class="sl-h">${esc(v.label)}</div><button class="sl-box${sel && sel.size && !v.single ? ' on' : ''}" aria-expanded="${open}"><span>${esc(txt)}</span><svg viewBox="0 0 10 6" width="10" height="6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>` +
    (open ? `<div class="sl-pop">${vals.length > 10 ? '<input class="sl-q" placeholder="Search">' : ''}<div class="sl-list">${v.single ? '' : `<label class="sl-i"><input type="checkbox" data-all ${!sel || !sel.size ? 'checked' : ''}><span>Select all</span></label>`}${vals.map(x => `<label class="sl-i" data-t="${esc(String(lab(x)).toLowerCase())}"><input type="${v.single ? 'radio' : 'checkbox'}" name="${id}" value="${esc(x)}" ${(v.single ? (sel && sel.size ? sel.has(x) : x === v.def) : sel && sel.has(x)) ? 'checked' : ''}><span>${esc(lab(x))}</span></label>`).join('')}</div></div>` : '');
  el.querySelector('.sl-box').onclick = e => { e.stopPropagation(); S.open = open ? null : id; draw(); };
  if (!open) return;
  const pop = el.querySelector('.sl-pop');
  pop.onclick = e => e.stopPropagation();
  const q = pop.querySelector('.sl-q'); if (q) { q.oninput = () => pop.querySelectorAll('[data-t]').forEach(l => l.hidden = !l.dataset.t.includes(q.value.toLowerCase())); setTimeout(() => q.focus(), 0); }
  pop.querySelectorAll('input[type=checkbox],input[type=radio]').forEach(i => i.onchange = () => {
    if (i.hasAttribute('data-all')) f[v.key] = null;
    else if (v.single) { f[v.key] = new Set([vals.find(x => String(x) === i.value)]); S.open = null; }
    else { const s = new Set(f[v.key] || []); const val = vals.find(x => String(x) === i.value); i.checked ? s.add(val) : s.delete(val); f[v.key] = s.size ? s : null; }
    if (S.xf[rep.id]) S.xf[rep.id] = null;
    draw();
  });
}
const iso = n => { const [y, m, d] = U.ymd(n); return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); };
document.addEventListener('click', () => { if (S.open) { S.open = null; draw(); } });
const single = (ctx, key, def) => { const s = S.f[ctx.rep.id][key]; return s && s.size ? [...s][0] : def; };

/* ---------------- SVG helpers ---------------- */
function nice(max) { if (max <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(max))), n = max / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
function cols(el, ctx, o) {
  const W = ctx.w, H = ctx.h, th = o.theme || ctx.rep.theme;
  const L = o.left ?? 54, Rm = o.line ? 46 : 14, Tp = o.legend === false ? 12 : 30, B = o.bottom ?? 30;
  const cw = W - L - Rm, ch = H - Tp - B, n = o.cats.length;
  const tot = o.cats.map((_, i) => o.stacked ? sum(o.series, s => Math.max(0, s.values[i])) : Math.max(...o.series.map(s => s.values[i])));
  const ymax = nice(Math.max(1, ...tot) * 1.08);
  const y = v => Tp + ch - (v / ymax) * ch, band = cw / n, gap = band * (o.gap ?? .28), bw = (band - gap) / (o.stacked ? 1 : o.series.length);
  let s = `<svg width="${W}" height="${H}" class="ch">`;
  for (let k = 0; k <= 4; k++) { const v = ymax * k / 4, yy = y(v); s += `<line x1="${L}" x2="${L + cw}" y1="${yy}" y2="${yy}" class="grid"/><text x="${L - 8}" y="${yy + 4}" text-anchor="end" class="ax">${esc((o.fy || F.m)(v))}</text>`; }
  if (o.legend !== false) { let lx = L; [...o.series, ...(o.line ? [o.line] : [])].forEach(se => { s += `<rect x="${lx}" y="8" width="9" height="9" rx="${se === o.line ? 4.5 : 1}" fill="${se.color}"/><text x="${lx + 14}" y="16" class="lg">${esc(se.name)}</text>`; lx += 24 + se.name.length * 6.4; }); }
  o.cats.forEach((c, i) => {
    let acc = 0; const sx = L + i * band + gap / 2;
    const selState = o.selKey ? isSel(ctx, o.selKey, o.catVal ? o.catVal[i] : c) : null;
    const dim = selState === false ? ' style="opacity:.35"' : '';
    o.series.forEach((se, j) => {
      const v = se.values[i], x = o.stacked ? sx : sx + j * bw, y0 = o.stacked ? y(acc + Math.max(0, v)) : y(Math.max(0, v)), hgt = o.stacked ? y(acc) - y(acc + Math.max(0, v)) : y(0) - y(Math.max(0, v));
      const col = typeof se.color === 'function' ? se.color(i) : se.color;
      s += `<rect x="${x + .5}" y="${y0}" width="${Math.max(1, bw - 1)}" height="${Math.max(0, hgt)}" fill="${col}"${dim} class="hit" data-i="${i}" data-tip="${T([[o.catName || 'Category', o.catFull ? o.catFull[i] : c], [se.name, (o.fv || F.m)(v)], ...(o.extraTip ? o.extraTip(i) : [])])}"/>`;
      if (o.labels && !o.stacked && hgt > -1) s += `<text x="${x + bw / 2}" y="${y0 - 5}" text-anchor="middle" class="dl">${esc((o.fl || F.m)(v))}</text>`;
      acc += Math.max(0, v);
    });
    if (o.labels && o.stacked) s += `<text x="${sx + bw / 2}" y="${y(acc) - 5}" text-anchor="middle" class="dl">${esc((o.fl || F.m)(acc))}</text>`;
    s += `<text x="${sx + (band - gap) / 2}" y="${H - B + 16}" text-anchor="middle" class="ax">${esc(c)}</text>`;
    if (o.sub) s += `<text x="${sx + (band - gap) / 2}" y="${H - B + 29}" text-anchor="middle" class="ax sub" fill="${o.sub[i][1] || ''}">${esc(o.sub[i][0])}</text>`;
  });
  if (o.line) {
    const lm = nice(Math.max(1, ...o.line.values) * 1.15), y2 = v => Tp + ch - (v / lm) * ch;
    const pts = o.line.values.map((v, i) => [L + i * band + band / 2, y2(v)]);
    s += `<path d="M${pts.map(p => p.join(',')).join('L')}" fill="none" stroke="${o.line.color}" stroke-width="2"/>`;
    pts.forEach((p, i) => s += `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#fff" stroke="${o.line.color}" stroke-width="2" data-tip="${T([[o.catName || 'Month', o.cats[i]], [o.line.name, o.line.fmt(o.line.values[i])]])}"/>`);
    for (let k = 0; k <= 4; k++) s += `<text x="${L + cw + 8}" y="${Tp + ch - ch * k / 4 + 4}" class="ax">${esc(o.line.fmt(lm * k / 4))}</text>`;
  }
  el.innerHTML = s + '</svg>';
  if (o.onClick) el.querySelectorAll('.hit').forEach(r => { r.style.cursor = 'pointer'; r.onclick = e => { e.stopPropagation(); o.onClick(+r.dataset.i); }; });
}
function donut(el, ctx, o) {
  const W = ctx.w, H = ctx.h, R = Math.min(H / 2 - 14, W * .26), cx = R + 18, cy = H / 2, r0 = R * .62;
  const tot = sum(o.items, i => Math.max(0, i.value));
  let a = -Math.PI / 2, s = `<svg width="${W}" height="${H}" class="ch">`;
  o.items.forEach((it, i) => {
    const frac = Math.max(0, it.value) / (tot || 1), a2 = a + frac * Math.PI * 2, lg = frac > .5 ? 1 : 0;
    const p = (rr, ang) => [cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)];
    const [x1, y1] = p(R, a), [x2, y2] = p(R, a2 - 1e-6), [x3, y3] = p(r0, a2 - 1e-6), [x4, y4] = p(r0, a);
    const st = isSel(ctx, o.key, it.key);
    s += `<path d="M${x1},${y1}A${R},${R} 0 ${lg} 1 ${x2},${y2}L${x3},${y3}A${r0},${r0} 0 ${lg} 0 ${x4},${y4}Z" fill="${it.color}" stroke="#fff" stroke-width="1.5" class="hit" data-i="${i}" style="${st === false ? 'opacity:.3' : ''}" data-tip="${T([[o.keyName, it.full || it.label], [o.valName, F.d0(it.value)], ['Share', F.p(frac)]])}"/>`;
    a = a2;
  });
  s += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" class="dn-v">${esc(F.m(tot))}</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="ax">${esc(o.centre)}</text>`;
  const lx = cx + R + 30, rowH = Math.min(22, (H - 10) / o.items.length), colW = (W - lx) / (o.items.length * rowH > H - 10 ? 2 : 1);
  const per = Math.floor((H - 10) / rowH);
  o.items.forEach((it, i) => {
    const c = Math.floor(i / per), r = i % per, x = lx + c * colW, yy = 14 + r * rowH;
    const st = isSel(ctx, o.key, it.key);
    s += `<g class="hit" data-i="${i}" style="${st === false ? 'opacity:.35' : ''}"><rect x="${x}" y="${yy - 9}" width="10" height="10" rx="2" fill="${it.color}"/><text x="${x + 16}" y="${yy}" class="lg">${esc(it.label)}</text><text x="${x + colW - 14}" y="${yy}" text-anchor="end" class="lg num">${esc(F.m(it.value))} · ${esc(F.p(Math.max(0, it.value) / (tot || 1)))}</text></g>`;
  });
  el.innerHTML = s + '</svg>';
  el.querySelectorAll('.hit').forEach(g => { g.style.cursor = 'pointer'; g.onclick = e => { e.stopPropagation(); o.onClick(o.items[+g.dataset.i]); }; });
}
function hbars(el, ctx, o) {
  const max = Math.max(1, ...o.items.map(i => i.value));
  el.innerHTML = `<div class="hb" style="--rows:${o.items.length}">${o.items.map((it, i) => { const st = o.key ? isSel(ctx, o.key, it.key) : null; return `<div class="hb-r hit" data-i="${i}" style="${st === false ? 'opacity:.35' : ''}" data-tip="${T([[o.keyName, it.label], [o.valName, F.d0(it.value)]])}"><span class="hb-l">${esc(it.label)}</span><span class="hb-t"><i style="width:${(Math.max(0, it.value) / max * 100).toFixed(1)}%;background:${it.color || o.color}"></i></span><span class="hb-v">${esc((o.fv || F.m)(it.value))}</span></div>`; }).join('')}</div>`;
  if (o.onClick) el.querySelectorAll('.hit').forEach(g => { g.style.cursor = 'pointer'; g.onclick = e => { e.stopPropagation(); o.onClick(o.items[+g.dataset.i]); }; });
}

/* ---------------- matrix (pivot) ---------------- */
function matrix(el, ctx, o) {
  const id = ctx.id, exp = S.exp[id] || (S.exp[id] = new Set(o.expand || []));
  const ms = o.measures, colVals = o.col ? o.col.values : null;
  const cell = (rs, m, cv) => { const sub = cv == null ? rs : rs.filter(r => o.col.get(r) === cv); const v = m.f(sub, rs); const st = m.cf ? m.cf(v, sub) : ''; return `<td class="${m.align || 'r'}" style="${st || ''}"${m.tip ? ` data-tip="${T(m.tip(sub, v))}"` : ''}${o.onCell ? ` data-c="${cv == null ? '' : esc(cv)}"` : ''}>${esc((m.fmt || F.c)(v, sub))}</td>`; };
  let head = '';
  if (colVals) {
    head = `<tr><th class="corner" rowspan="${ms.length > 1 ? 2 : 1}">${esc(o.rows.map(r => r.label).join(' / '))}</th>${colVals.map(c => `<th colspan="${ms.length}" class="ch-c">${esc(o.col.label ? o.col.label(c) : c)}</th>`).join('')}${o.total !== false ? `<th colspan="${ms.length}" class="ch-c">Total</th>` : ''}</tr>`;
    if (ms.length > 1) head += `<tr>${[...colVals, ...(o.total !== false ? ['t'] : [])].map(() => ms.map(m => `<th class="r">${esc(m.label)}</th>`).join('')).join('')}</tr>`;
  } else head = `<tr><th class="corner">${esc(o.rows.map(r => r.label).join(' / '))}</th>${ms.map(m => `<th class="${m.align || 'r'}">${esc(m.label)}</th>`).join('')}</tr>`;
  const vals = rs => colVals ? [...colVals.map(c => ms.map(m => cell(rs, m, c)).join('')), o.total !== false ? ms.map(m => cell(rs, m, null)).join('') : ''].join('') : ms.map(m => cell(rs, m, null)).join('');
  let body = '';
  const walk = (rs, lvl, path) => {
    const L = o.rows[lvl]; let g = [...group(rs, L.get)];
    g.sort(L.sort || ((a, b) => String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true })));
    for (const [k, sub] of g) {
      const p = [...path, k], key = p.join('\u0001'), kids = lvl < o.rows.length - 1, open = exp.has(key) || o.expandAll;
      const sel = o.xKey && lvl === 0 ? isSel(ctx, o.xKey, k) : null;
      body += `<tr class="l${lvl}${sel === false ? ' dim' : ''}${sel ? ' sel' : ''}" data-p="${esc(JSON.stringify(p))}"><th style="padding-left:${8 + lvl * 16}px">${kids ? `<button class="tg" data-k="${esc(key)}">${open ? '−' : '+'}</button>` : '<span class="tg-sp"></span>'}<span class="rl"${L.tip ? ` data-tip="${T(L.tip(k, sub))}"` : ''}>${esc(L.fmt ? L.fmt(k, sub) : k)}</span></th>${vals(sub)}</tr>`;
      if (kids && open) walk(sub, lvl + 1, p);
    }
  };
  walk(o.data, 0, []);
  if (o.total !== false) body += `<tr class="tot"><th>Total</th>${vals(o.data)}</tr>`;
  el.innerHTML = `<div class="scroll mx-w"><table class="mx${o.cls ? ' ' + o.cls : ''}"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
  el.querySelectorAll('.tg').forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.k; exp.has(k) ? exp.delete(k) : exp.add(k); draw(); });
  if (o.xKey) el.querySelectorAll('tbody tr.l0 .rl').forEach(t => { t.style.cursor = 'pointer'; t.onclick = e => { e.stopPropagation(); const p = JSON.parse(t.closest('tr').dataset.p); setX(ctx, { [o.xKey]: p[0] }); }; });
  if (o.onCell) el.querySelectorAll('tbody tr:not(.tot) td').forEach(td => { td.style.cursor = 'pointer'; td.onclick = e => { e.stopPropagation(); o.onCell(JSON.parse(td.closest('tr').dataset.p), td.dataset.c || null); }; });
}

/* ---------------- table ---------------- */
function table(el, ctx, o) {
  const id = ctx.id, st = S.sort[id] || (S.sort[id] = o.sort || null);
  let data = o.data.slice();
  if (st) { const c = o.cols[st.i], g = c.sortBy || c.get; data.sort((a, b) => { const x = g(a), y = g(b); const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true }); return st.desc ? -r : r; }); }
  const head = `<tr>${o.cols.map((c, i) => `<th class="${c.align || ''}${st && st.i === i ? ' srt' : ''}" data-i="${i}" style="${c.w ? 'width:' + c.w + 'px' : ''}">${esc(c.label)}${st && st.i === i ? (st.desc ? ' ▾' : ' ▴') : ''}</th>`).join('')}</tr>`;
  const row = r => `<tr${o.rowTip ? ` data-tip="${T(o.rowTip(r))}"` : ''}${o.onRow ? ' class="click"' : ''}>${o.cols.map(c => { const v = c.get(r); return `<td class="${c.align || ''}" style="${c.style ? c.style(v, r) : ''}">${c.html ? c.html(v, r) : esc(c.fmt ? c.fmt(v, r) : v)}</td>`; }).join('')}</tr>`;
  const foot = o.total ? `<tfoot><tr>${o.cols.map((c, i) => `<td class="${c.align || ''}">${i === 0 ? 'Total' : c.total ? esc((c.tfmt || (c.fmt === F.m ? F.m : F.c))(c.total(data))) : ''}</td>`).join('')}</tr></tfoot>` : '';
  const CH = 120;
  el.innerHTML = `<div class="scroll tb-w"><table class="tb"><thead>${head}</thead><tbody>${data.slice(0, CH).map(row).join('')}</tbody>${foot}</table>${data.length ? '' : '<div class="empty">No lines for this selection</div>'}</div>`;
  const w = el.querySelector('.tb-w'), tb = el.querySelector('tbody'); let shown = CH;
  w.onscroll = () => { if (shown < data.length && w.scrollTop + w.clientHeight > w.scrollHeight - 300) { tb.insertAdjacentHTML('beforeend', data.slice(shown, shown + CH).map(row).join('')); shown += CH; bindRows(); } };
  const bindRows = () => { if (o.onRow) tb.querySelectorAll('tr').forEach((tr, i) => tr.onclick = e => { e.stopPropagation(); o.onRow(data[i]); }); };
  bindRows();
  el.querySelectorAll('thead th').forEach(th => th.onclick = e => { e.stopPropagation(); const i = +th.dataset.i; const cur = S.sort[id]; S.sort[id] = cur && cur.i === i ? (cur.desc ? { i, desc: false } : null) : { i, desc: true }; draw(); });
}

/* ---------------- cards & text ---------------- */
function card(el, ctx, o) {
  el.innerHTML = `<div class="cd ${o.cls || ''}"><div class="cd-l">${esc(o.label)}</div><div class="cd-v" style="${o.color ? 'color:' + o.color : ''}">${esc(o.value)}</div>${o.sub ? `<div class="cd-s">${o.subHtml ? o.sub : esc(o.sub)}</div>` : ''}${o.bar != null ? `<div class="cd-b"><i style="width:${Math.max(0, Math.min(100, o.bar * 100)).toFixed(0)}%;background:${o.barColor || 'currentColor'}"></i></div>` : ''}</div>`;
}

/* ---------------- page rendering ---------------- */
function draw() {
  const rep = S.rep, cv = $('#canvas'), host = $('#stage');
  document.querySelectorAll('#canvas .scroll').forEach(s => { const v = s.closest('.v'); if (v) S.scroll[v.id] = [s.scrollTop, s.scrollLeft]; });
  $('#wrap').hidden = !rep.pages;
  if (!rep.pages) { cv.hidden = true; $('#story').hidden = false; $('#tabs').innerHTML = ''; rep.render($('#story')); return; }
  cv.hidden = false; $('#story').hidden = true;
  const pi = S.page[rep.id] || 0, page = rep.pages[pi];
  cv.style.width = rep.w + 'px'; cv.style.height = rep.h + 'px'; cv.style.background = rep.theme.bg;
  cv.className = 'canvas th-' + rep.id;
  cv.innerHTML = page.visuals.map((v, i) => `<div class="v t-${v.type}${v.cls ? ' ' + v.cls : ''}" id="${rep.id}-${pi}-${i}" style="left:${v.x}px;top:${v.y}px;width:${v.w}px;height:${v.h}px;${v.z ? 'z-index:' + v.z : ''}">${v.title ? `<div class="vt">${esc(v.title)}</div>` : ''}<div class="vb"></div></div>`).join('');
  page.visuals.forEach((v, i) => {
    const el = $(`#${rep.id}-${pi}-${i}`), body = el.querySelector('.vb');
    const ctx = { rep, page, id: el.id, w: v.w - (v.pad ?? 24), h: v.h - (v.title ? 38 : 0) - (v.pad ?? 24), v };
    try { (v.type === 'slicer' ? slicer : v.render)(body, ctx, v); } catch (err) { body.textContent = 'Visual error: ' + err.message; console.error(err); }
    const sc = el.querySelector('.scroll'); if (sc && S.scroll[el.id]) [sc.scrollTop, sc.scrollLeft] = S.scroll[el.id];
  });
  const xf = S.xf[rep.id], dr = S.drill[rep.id], showDr = dr && dr.page === page.name;
  $('#xf').innerHTML = (xf ? `<span>Cross-filtered by <b>${esc(xf.label || Object.values(xf.test).join(' · '))}</b></span><button id="xfc">Clear</button>` : '') + (showDr ? `<span>Drill-through: <b>${esc(dr.label)}</b></span><button id="drc">Back</button>` : '');
  if (xf) $('#xfc').onclick = e => { e.stopPropagation(); S.xf[rep.id] = null; draw(); };
  if (showDr) $('#drc').onclick = e => { e.stopPropagation(); S.drill[rep.id] = null; go(rep.id, dr.from); };
  $('#tabs').innerHTML = rep.pages.map((p, i) => `<button class="tab${i === pi ? ' on' : ''}" data-i="${i}">${esc(p.name)}</button>`).join('');
  $('#tabs').querySelectorAll('.tab').forEach(b => b.onclick = () => go(rep.id, +b.dataset.i));
  fit();
}
function fit() {
  const rep = S.rep; if (!rep || !rep.pages) return;
  const host = $('#stage'), cv = $('#canvas'), wrap = $('#wrap');
  const W = host.clientWidth - 32, H = host.clientHeight - 32;
  const sc = Math.max(rep.minScale || 0, S.fit === 'page' ? Math.min(W / rep.w, H / rep.h) : W / rep.w);
  cv.style.transform = `scale(${sc})`; wrap.style.width = rep.w * sc + 'px'; wrap.style.height = rep.h * sc + 'px';
}
addEventListener('resize', fit);
function go(repId, pi) {
  S.rep = REPORTS.find(r => r.id === repId); if (pi != null) S.page[repId] = pi;
  S.open = null; if (S.xf[repId] && pi != null) S.xf[repId] = null;
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.r === repId));
  $('#rtitle').textContent = S.rep.title;
  $('#bname').textContent = S.rep.brand || 'Northwind Housing Group · Finance reports';
  const h = repId + (S.rep.pages ? '-' + (S.page[repId] || 0) : ''); if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h);
  try { localStorage.setItem('pbi-last', h); } catch (e) {}
  draw();
}

window.PBI = { $, esc, F, sum, group, S, REPORTS, rows, setX, isSel, single, cols, donut, hbars, matrix, table, card, draw, go, fit, T };
}
