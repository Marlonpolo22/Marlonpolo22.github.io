/* App shell: impact story page, navigation, routing */
{
const { $, esc, F, sum, S, REPORTS, go, draw, fit } = PBI;
const D = DATA;

/* ---------- impact story page (numbers computed from the same fictional data) ---------- */
const impact = {
  id: 'impact', title: 'How four Power BI reports save the finance team time', short: 'Impact summary',
  render(el) {
    const accts = D.accts.length, ents = D.ENT.length, icPairs = new Set(D.ic.map(r => r.pair)).size, clLines = D.cl.length, icLines = D.ic.length, cust = D.cust.length;
    const rowsT = [
      ['Bank reconciliation', `Message each officer, or open ${ents} companies one by one to check ${accts} bank accounts`, 'One control tower: every account, status, days overdue, GL vs bank variance', '2–3 hrs a day', 'minutes', 'bank'],
      ['Clearance account', 'Hand-match bank receipts to tenant allocations in Excel, per entity, per month', 'Rule-based matching; only exceptions left to review', '1–2 days per entity per month', '1–2 hrs', 'clear'],
      ['Intercompany', 'Open two companies side by side and compare 1325 vs 3320, pair by pair', 'Every entity pair at once, net difference, unmatched lines listed', '2–3 days at month end', 'under ½ day', 'ic'],
      ['Aged receivables', 'Run an aged-debtors report per company and combine them in Excel', 'One multi-company ageing, DSO and CEI view, refreshed 4× a day', '4–6 hrs per monthly pack', 'automatic', 'ar']
    ];
    const cards = [
      ['bank', 'Bank reconciliation', '4 pages', `${ents} entities · ${accts} bank accounts`, ['Status of every account against its own rhythm — daily, weekly or monthly', 'A daily grid of the last 30 working days, one glyph per account per day', 'A weekly email to the named officer when an account is more than 10 working days behind']],
      ['clear', 'Clearance account', '3 pages', `5 entities · ${F.n(clLines)} lines`, ['Three payment types: direct deposits (one to one), bulk direct debits, and Centrelink bulks keyed by an 8-digit code', 'Matched, partly matched or unmatched for every receipt', 'Click any figure in the matrix to list the lines behind it']],
      ['ic', 'Intercompany reconciliation', '5 pages', `${icPairs} entity pairs · ${F.n(icLines)} lines`, ['A grid of entity owed × entity owing where every cell should be 0.00', 'Catches lines posted as ordinary journals, which the standard IC report misses', 'Four matching rules and a worklist with the oldest item first']],
      ['ar', 'Aged receivables', '4 pages', `${cust} customers · 17 companies`, ['True point-in-time ageing: pick any month-end', 'DSO, CEI and collections against target', 'Click a debtor to drill through to every open entry']]
    ];
    el.innerHTML = `<div class="st">
      <section class="st-hero">
        <div><p class="st-k">Finance reporting portfolio · Business Central + Power BI</p>
        <h1>Four reports that give a finance team about 100 hours a month back</h1>
        <p class="st-l">Bank reconciliation, clearing-account matching, intercompany tie-out and aged receivables used to mean opening entity after entity in Business Central and comparing figures in Excel. Each is now one Power BI report. It refreshes before the team starts work and opens on the exceptions, with the person who owns each one.</p>
        <div class="st-btns">${cards.map(c => `<button data-r="${c[0]}">${esc(c[1])} →</button>`).join('')}</div></div>
        <div class="st-big"><div><b>85–150</b><span>hours a month back (est.)</span></div><div><b>0.5–1</b><span>full-time role moved to fixing exceptions</span></div><div><b>16</b><span>report pages, all interactive</span></div><div><b>${ents}</b><span>entities · ${accts} bank accounts</span></div></div>
      </section>
      <section><h2>Before and after</h2><div class="scroll"><table class="st-t"><thead><tr><th>Report</th><th>Before</th><th>After</th><th class="r">Time before</th><th class="r">Time after</th></tr></thead><tbody>${rowsT.map(r => `<tr><th><button class="lk" data-r="${r[5]}">${esc(r[0])}</button></th><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td class="r nw">${esc(r[3])}</td><td class="r nw good">${esc(r[4])}</td></tr>`).join('')}<tr class="tot"><th>Total</th><td colspan="2">Hours a month across the four processes</td><td class="r nw">≈100–170</td><td class="r nw good">≈17</td></tr></tbody></table></div>
      <p class="st-n">Hour figures are estimates of the manual effort each report replaced.</p></section>
      <section><h2>The reports</h2><div class="st-cards">${cards.map(c => `<article><div class="st-ch"><h3>${esc(c[1])}</h3><span>${esc(c[2])}</span></div><p class="st-m">${esc(c[3])}</p><ul>${c[4].map(x => `<li>${esc(x)}</li>`).join('')}</ul><button data-r="${c[0]}">Open the report</button></article>`).join('')}</div></section>
      <section class="st-fs"><div><h2>And one that produces the financial statements</h2><p>A full IFRS set for a fictional outdoor equipment group: financial position, profit or loss (IFRS 18), changes in equity, cash flows and notes. It adds a management summary, ratios and variance analysis, and every figure drills down to the journal.</p></div><button data-r="fs">Open the IFRS report</button></section>
      <section class="st-how"><h2>How it is built</h2><ol>
        <li><b>Source.</b> Business Central online via the Analytics API (OData), one call per company, throttle-safe with retry and back-off.</li>
        <li><b>Model.</b> Power Query (M) shapes ledger entries; DAX carries the matching rules, point-in-time ageing, DSO and CEI.</li>
        <li><b>Report.</b> PBIP / PBIR source files, a custom theme per report, synced slicers, cross-filtering and drill-through.</li>
        <li><b>Run.</b> Scheduled refresh, row-level security so each officer sees only their entities, Power Automate alerts.</li></ol>
        <p class="st-n">Every company, bank account, tenant and amount on this site is fictional (Northwind Housing Group and Arden Ridge Outdoor Group). The pages, visuals, measures and matching rules of the four operational reports match the production versions; the IFRS report follows the design of a production one, with a new example.</p></section>
    </div>`;
    el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => go(b.dataset.r, 0));
  }
};
REPORTS.unshift(impact);

/* ---------- shell ---------- */
REPORTS.forEach(r => { S.f[r.id] = {}; S.page[r.id] = 0; });
$('#nav').innerHTML = REPORTS.map(r => `<button data-r="${r.id}"><span class="nv-t">${esc(r.short)}</span><span class="nv-s">${r.pages ? r.pages.length + ' pages' : 'Start here'}</span></button>`).join('');
$('#nav').querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.r, b.dataset.r === S.rep?.id ? S.page[b.dataset.r] : null));
$('#reset').onclick = e => { e.stopPropagation(); const r = S.rep; if (!r.pages) return; S.f[r.id] = {}; S.xf[r.id] = null; S.drill[r.id] = null; Object.keys(S.exp).forEach(k => k.startsWith(r.id + '-') && delete S.exp[k]); Object.keys(S.sort).forEach(k => k.startsWith(r.id + '-') && delete S.sort[k]); draw(); };
$('#fitb').onclick = e => { e.stopPropagation(); S.fit = S.fit === 'page' ? 'width' : 'page'; $('#fitb').textContent = S.fit === 'page' ? 'Fit to width' : 'Fit to page'; fit(); };
const route = () => {
  let h = location.hash.slice(1); if (!h) { try { h = localStorage.getItem('pbi-last') || ''; } catch (e) {} }
  const [id, p] = h.split('-'); const rep = REPORTS.find(r => r.id === id) || REPORTS[0];
  go(rep.id, rep.pages ? Math.min(rep.pages.length - 1, +p || 0) : null);
};
addEventListener('hashchange', route);
if (matchMedia('(max-width: 760px)').matches) { S.fit = 'width'; $('#fitb').textContent = 'Fit to page'; }
route();
}
