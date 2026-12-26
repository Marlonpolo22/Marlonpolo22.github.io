(function () {
  'use strict';
  const W = window.Workbench, main = document.getElementById('main'), nav = document.getElementById('nav');
  let inp = Object.assign({}, W.DEFAULTS), o = W.run(inp), page = 'overview', step = 0, docId = 'taxnote', topic = 'All';
  const start = W.run({}), signed = {};
  const EMBED = window.self !== window.top;
  if (EMBED) document.documentElement.classList.add('embed');
  document.querySelectorAll('.foot a').forEach(a => { a.target = '_top'; });
  const CO = 'Billabend Irrigation Pty Ltd';

  /* ---------- formatting ---------- */
  const nf = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 });
  const $ = v => { v = Math.round(v); return v < 0 ? '($' + nf.format(-v) + ')' : '$' + nf.format(v); };
  const num = v => { v = Math.round(v); return v === 0 ? '0' : v < 0 ? '(' + nf.format(-v) + ')' : nf.format(v); };
  const mil = v => '$' + (v / 1e6).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' million';
  const lim = v => '$' + nf.format(v / 1e6) + 'm';
  const pct = (v, d = 1) => (v * 100).toFixed(d) + '%';
  const rateTxt = r => Math.round(r * 100) + '%';
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const go = (p, row, text) => `<button class="lk" data-go="${p}" data-row="${row || ''}">${text}</button>`;
  const tr = (v, p, row) => `<button class="tr" data-go="${p}" data-row="${row}" title="Show where this comes from">${v}</button>`;
  const line = (id, label, v, cls) => `<tr${id ? ` id="r-${id}"` : ''}${cls ? ` class="${cls}"` : ''}><td>${label}</td><td class="n">${num(v)}</td></tr>`;
  const table = (head, body) => `<div class="scroll"><table><thead><tr>${head.map((h, k) => `<th${k ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;

  /* ---------- pages ---------- */
  const PAGES = [
    ['overview', 'Overview', '', 'Overview', 'Follow one year of figures from signed contract to profit after tax.'],
    ['reporting', 'Reporting requirements', 'Accounting', 'What must this company report?', 'Tests the company against the size limits for this year and next year, which are different.'],
    ['revenue', 'Revenue contracts', 'Accounting', 'Revenue: one price, three promises', 'Splits a bundled contract under AASB 15 and spreads the revenue over the year.'],
    ['lease', 'Leases', 'Accounting', 'Leases: from rent to balance sheet', 'Measures a lease under AASB 16, with fixed increases and the split between current and non-current.'],
    ['rate', 'Company tax rate', 'Tax', 'Is the rate 25% or 30%?', 'Applies the two base rate entity tests. The answer feeds every tax figure.'],
    ['tax', 'Current tax', 'Tax', 'From accounting profit to tax payable', 'Starts with profit before tax and removes what the tax law treats differently.'],
    ['deferred', 'Deferred tax', 'Tax', 'Deferred tax, balance by balance', 'Compares carrying amounts with tax bases under AASB 112 and explains the effective tax rate.'],
    ['documents', 'Documents', 'Output', 'Documents', 'Written from the current figures. Select any underlined figure to see where it comes from.'],
    ['guidance', 'Guidance library', 'Output', 'Guidance library', 'The rules behind the calculations, in plain words, with start dates and sources.']
  ];
  const SIGN = {
    reporting: () => [o.ob.lodge27, o.ob.lodge28, o.ob.tier, o.ob.group, o.ob.size], revenue: () => [o.rv], lease: () => [o.ls.liab0, o.ls.liab, o.ls.rou, o.ls.current, o.ls.paid],
    rate: () => [o.tx.turnover, o.tx.passiveShare, o.tx.rate], tax: () => [o.tx.pbt, o.tx.taxable, o.tx.current, o.tx.payable], deferred: () => [o.tx.rows, o.tx.rec]
  };
  const status = p => !(p in signed) ? '' : signed[p] === JSON.stringify(SIGN[p]()) ? 'ok' : 'ch';

  const contractSteps = [
    ['Contract', 'c1', 'A signed agreement with agreed terms that the customer is able to pay. Paragraph 9.'],
    ['Promises', 'c2', 'Equipment, installation and monitoring. A promise stands alone if the customer can benefit from it and it is separate from the others. Paragraphs 22 to 30.'],
    ['Price', 'c3', 'The transaction price leaves out GST, which is collected for the ATO. Paragraph 47.'],
    ['Allocation', 'c4', 'The price is shared in proportion to stand-alone selling prices, so any bundle discount is spread over all three promises. Paragraphs 76 and 81.'],
    ['Timing', 'c5', 'Equipment that is distinct is recognised on delivery. Installation is recognised as the work is done, because it improves something the customer already controls. Monitoring is recognised month by month. Paragraphs 35 and 38.']
  ];

  const VIEW = {
    overview() {
      const t = o.tx, s = start.tx, dp = t.pbt - s.pbt, dt = t.expense - s.expense;
      const cmp = [['Accounting profit', s.pbt, t.pbt], ['Taxable income', s.taxable, t.taxable], ['Current tax', s.current, t.current], ['Deferred tax', s.deferred, t.deferred], ['Income tax expense', s.expense, t.expense], ['Profit after tax', s.npat, t.npat]];
      const changed = JSON.stringify(inp) !== JSON.stringify(W.DEFAULTS);
      return `<div class="box chain">${[['Contracts invoiced', o.rv.billed, 'revenue', 'rv-billed'], ['Revenue recognised from them', o.rv.total, 'revenue', 'rv-total'], ['Accounting profit', t.pbt, 'tax', 'pbt'], ['Taxable income', t.taxable, 'tax', 'taxable'], ['Income tax expense', t.expense, 'deferred', 'expense'], ['Profit after tax', t.npat, 'deferred', 'npat']].map(c => `<button data-go="${c[2]}" data-row="${c[3]}"><span>${c[0]}</span><b>${$(c[1])}</b></button>`).join('')}</div>
      <div class="box"><h3>Try a change</h3><div class="row"><button class="b main" data-do="more">Sign 4 more contracts</button><button class="b" data-do="rent">Double the rent</button><button class="b" data-do="loss">Fail the tax loss tests</button><button class="b" data-do="reset"${changed ? '' : ' disabled'}>Start again</button></div>
      ${changed ? `<p class="say${t.rate !== s.rate ? ' w' : ''}">${t.rate !== s.rate ? `<b>The tax rate moved from ${rateTxt(s.rate)} to ${rateTxt(t.rate)}.</b> Aggregated turnover is now ${mil(t.turnover)}, and the limit is $50 million. The new rate applies to all taxable income and to the deferred tax already on the balance sheet. ` : ''}Profit before tax changed by ${$(dp)} and tax expense by ${$(dt)}.${dp > 0 && dt > 0 ? ` Tax takes ${pct(dt / dp, 0)} of the extra profit.` : ''}</p>` : '<p class="mute">Signing four more contracts pushes the group over a tax threshold. Watch what happens to the extra profit.</p>'}
      ${table(['', 'Starting case', 'Now', 'Change'], cmp.map((c, k) => `<tr${k === 5 ? ' class="s"' : ''}><td>${c[0]}</td><td class="n">${num(c[1])}</td><td class="n">${num(c[2])}</td><td class="n">${num(c[2] - c[1])}</td></tr>`).join(''))}</div>
      <div class="box"><h3>What a reviewer would raise</h3><ul class="find">${findings().map(f => `<li>${f}</li>`).join('')}</ul></div>`;
    },
    reporting() {
      const b = o.ob, row = (label, k, f) => { const v = b.size[k], a = b.fy27, c = b.fy28; return `<tr><td>${label}</td><td class="n">${f(v)}</td><td class="n">${f(a.lim[k])}</td><td class="n ${a.hit[k] ? 'yes' : 'no'}">${a.hit[k] ? 'Met' : 'Not met'}</td><td class="n">${f(c.lim[k])}</td><td class="n ${c.hit[k] ? 'yes' : 'no'}">${c.hit[k] ? 'Met' : 'Not met'}</td></tr>`; };
      const big = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'm' : $(v), size = b.pty ? [b.fy27.met ? 'Large' : 'Small', b.fy28.met ? 'Large' : 'Small'] : ['Not needed', 'Not needed'];
      const head = !b.pty ? `<b>A public company reports whatever its size.</b> It prepares an audited financial report for both years. Small companies limited by guarantee and some wholly owned companies have relief.` : b.fy27.met && !b.fy28.met ? `<b>Large this year, small next year.</b> The company lodges an audited report for the year ending 30 June 2027. If its size stays the same, the higher limits take it out for the year ending 30 June 2028.` : b.fy27.met ? `<b>Large in both years.</b> The company lodges audited reports for the years ending 30 June 2027 and 2028.` : `<b>Small in both years.</b> There is generally no annual report to lodge, unless ASIC or shareholders direct one${b.foreignCheck ? '. Foreign control can also bring a requirement, so check that rule' : ''}.`;
      const due = b.listed ? '30 September 2027' : '31 October 2027', sus = b.group === 1 ? 'Group 1. Already required for years starting on or after 1 January 2025.' : b.group === 2 ? 'Group 2. The first report covers the year ending 30 June 2027.' : b.group === 3 ? 'Group 3. The first report covers the year ending 30 June 2028. With no material climate risks or opportunities, a short statement that explains why can be lodged instead.' : 'Not required on these size limits.';
      return `<p class="say">${head}</p><div class="box" id="r-size"><h3>Size test: two of three</h3>${table(['', 'Company', 'Limit, year to June 2027', 'Result', 'Limit, year to June 2028', 'Result'], row('Consolidated revenue', 'rev', big) + row('Consolidated gross assets', 'assets', big) + row('Employees', 'staff', v => nf.format(v)) + `<tr class="s"><td>Proprietary company size</td><td></td><td></td><td class="n">${size[0]}</td><td></td><td class="n">${size[1]}</td></tr>`)}<p class="fine">Next year's column assumes the company stays the same size. ASIC notes that Parliament can still disallow the new limits.</p></div>
      <div class="box"><h3>What follows</h3>${table(['Requirement', ''], [
        ['Financial report, year to June 2027', b.lodge27 ? `Audited, lodged with ASIC by ${due}${b.listed || b.pty ? '' : ', or by 30 September 2027 if it is a disclosing entity'}` : 'Generally none'],
        ['Reporting tier, when a general purpose report is prepared', b.tier === 1 ? 'Tier 1: full AASB disclosures' : 'Tier 2: simplified disclosures under AASB 1060, if there is no public accountability'],
        ['AASB 18 presentation', b.tier === 1 ? 'First year ends 30 June 2028. The current year becomes the restated comparative.' : 'Tier 2 stays on AASB 1060. Aligned presentation starts with the year ending 30 June 2031, or earlier by choice.'],
        ['Sustainability report', sus]].map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join(''))}<p class="fine">The sustainability result uses size only. Registration for greenhouse and energy reporting and managed assets of $5 billion or more are separate ways in, and are not tested here.</p></div>
      <p>See the finished statements, with a switch between the old and new presentation, in my <a href="../powerbi/index.html#fs-0" target="_blank" rel="noopener">IFRS financial statements report</a>.</p>`;
    },
    revenue() {
      const v = o.rv, i = o.i, on = c => c === contractSteps[step][1] ? ' class="on"' : '', P = i.price || 1;
      const rows = [['Equipment', i.sspEquip, v.aEquip, v.equip, i.installDistinct ? `On delivery, ${when(i.deliverMonth)}` : `Over installation, ${pct(v.progress, 0)} done`], ['Installation', i.sspInstall, v.aInstall, v.install, `Over installation, ${pct(v.progress, 0)} done`], ['Monitoring', i.sspMonitor, v.aMonitor, v.monitor, `${v.monthsFY} of ${plural(i.monitorTerm, 'month')}`]];
      return `<div class="box"><h3>The contract, read against the five steps</h3><div class="steps">${contractSteps.map((s, k) => `<button class="b" data-step="${k}" aria-pressed="${k === step}">${k + 1}. ${s[0]}</button>`).join('')}</div><p class="say">${contractSteps[step][2]}</p>
      <div class="con"><p><mark${on('c1')}>This agreement is made between ${CO} and the Customer</mark> for the supply of a pump and channel automation system.</p><p>The Supplier will <mark${on('c2')}>deliver the equipment, install it at the Customer's property, and monitor its operation for ${plural(i.monitorTerm, 'month')}</mark>. <mark${on('c5')}>Title and risk pass on delivery. Monitoring begins in the month after installation.</mark></p><p><mark${on('c3')}>The price is ${$(i.price)} plus GST, payable on delivery.</mark> <mark${on('c4')}>Bought separately, the three items would cost ${$(v.ssp)}.</mark> ${i.refundable ? 'If installation or monitoring is not provided, the Supplier refunds the price of the part not provided.' : 'The price is not refundable.'}</p></div></div>
      <div class="box" id="r-rv-split"><h3>Allocation and revenue this year</h3>${table(['', 'Sold separately', 'Allocated, each', 'Revenue, all contracts', 'Recognised'], rows.map(r => `<tr><td>${r[0]}</td><td class="n">${num(r[1])}</td><td class="n">${num(r[2])}</td><td class="n">${num(r[3])}</td><td class="n" style="white-space:normal">${r[4]}</td></tr>`).join('') + `<tr class="s" id="r-rv-total"><td>Total</td><td class="n">${num(v.ssp)}</td><td class="n">${num(i.price)}</td><td class="n">${num(v.total)}</td><td></td></tr>`)}</div>
      <div class="pair"><div class="box"><h3>Contract liability at 30 June 2027</h3>${table(['', '$'], line('rv-billed', `Invoiced, ${plural(v.n, 'contract')}, excluding GST`, v.billed) + line('', 'Revenue recognised', -v.total) + line('rv-cl', 'Contract liability', v.liability, 's') + line('rv-clc', 'Current', v.current) + line('rv-cln', 'Non-current', v.nonCurrent))}</div>
      <div class="box"><h3>Judgements to document</h3><p>${i.installDistinct ? 'Installation is treated as distinct, so equipment revenue is recognised on delivery.' : 'Installation is treated as part of the equipment, so both are recognised together over the installation months. If the equipment is bought in and delivered well before the work, paragraph B19 can limit revenue to its cost until it is installed.'}</p>${i.monitorTerm > 12 ? '<p>The customer pays for monitoring more than a year ahead. At the company\'s borrowing rate the interest would be about ' + $(v.finance) + ' a contract, or ' + pct(v.finance / P) + ' of the price. Decide whether that is significant (paragraphs 60 to 65). None is included here.</p>' : '<p>The gap between payment and service is a year or less, so the practical expedient in paragraph 63 is available for financing.</p>'}<p>The split between current and non-current uses 12 months. If the normal operating cycle is longer, the whole balance is current (AASB 101 paragraphs 69 and 70).</p>${v.discount < 0 ? '<p><b>The price is higher than the parts.</b> Check the stand-alone selling prices.</p>' : ''}</div></div>
      <div class="box"><h3>When is it income for tax?</h3><p>${i.refundable ? 'The customer would be refunded for work or monitoring not provided, so that part is not yet income for tax.' : 'With no right to a refund, the ATO view is that the whole price is income once it is due. The company pays tax on it before the accounts recognise it, which creates a deferred tax asset.'}</p>${table(['', '$'], line('', 'Invoiced, excluding GST', v.billed) + line('', 'Not yet income for tax', -v.unearnedTax) + line('rv-taxinc', 'Contract income for tax', v.taxIncome, 's') + line('', 'Contract revenue in the accounts', v.total))}</div>`;
    },
    lease() {
      const l = o.ls, i = o.i;
      return `${l.shortTerm ? '<p class="say w"><b>The short-term exemption is available.</b> With a term of 12 months or less, and no purchase option, the company can expense the rent instead. The figures below show the lease on the balance sheet.</p>' : `<p class="say">Rent of ${$(l.paid)} was paid this year, and profit carries ${$(l.cost)} of depreciation and interest. ${l.difference >= 0 ? `The extra ${$(l.difference)} reverses later in the lease.` : ''}</p>`}
      <div class="pair"><div class="box"><h3>Lease liability</h3>${table(['', '$'], line('ls-l0', `Recognised in ${MONTHS[i.leaseStart]}`, l.liab0) + line('ls-int', 'Interest', l.interest) + line('ls-paid', i.leaseAdvance ? 'Rent paid after the first payment' : 'Rent paid', -(l.paid - l.first)) + line('ls-liab', 'At 30 June 2027', l.liab, 's') + line('ls-cur', 'Current', l.current) + line('ls-non', 'Non-current', l.nonCurrent))}</div>
      <div class="box"><h3>Right-of-use asset</h3>${table(['', '$'], line('', 'Lease liability', l.liab0) + line('', 'First payment, made at the start', l.first) + line('ls-r0', 'Cost', l.rou0, 'sub') + line('ls-dep', `Depreciation, ${l.m} of ${plural(i.leaseTerm, 'month')}`, -l.dep) + line('ls-rou', 'At 30 June 2027', l.rou, 's'))}</div></div>
      <div class="box"><h3>Balances over the lease</h3>${chart(l, i)}</div>
      <div class="box" id="r-ls-mat"><h3>Payments still to come, before discounting</h3>${table(['', '$'], line('', 'Within 1 year', l.mat[0]) + line('', 'Between 1 and 5 years', l.mat[1]) + line('', 'After 5 years', l.mat[2]) + line('', 'Total', l.undiscounted, 's'))}<p class="fine">The yearly borrowing rate is converted to an equivalent monthly rate of ${(l.monthly * 100).toFixed(4)}%. Options, incentives, restoration costs and rent linked to CPI are not modelled.</p></div>`;
    },
    rate() {
      const t = o.tx, scale = Math.max(60e6, t.turnover * 1.1), w = v => Math.min(100, v / scale * 100);
      return `<p class="say${t.base ? '' : ' w'}"><b>The rate is ${rateTxt(t.rate)}.</b> ${t.base ? `The company passes both tests and has ${$(t.headroom)} of turnover to spare.` : t.turnover >= 50e6 ? `Aggregated turnover is ${$(-t.headroom)} above the limit. The higher rate costs ${$(t.taxable * .05)} of current tax this year.` : 'More than 80% of assessable income is passive.'}</p>
      <div class="box"><h3>Test 1: aggregated turnover under $50 million</h3><div class="meter${t.turnover >= 50e6 ? ' over' : ''}" role="img" aria-label="Aggregated turnover of ${mil(t.turnover)} against a limit of $50 million"><div class="bar"><i style="width:${w(t.turnover)}%"></i><span class="cap" style="left:${w(50e6)}%"></span></div><div class="lb"><span style="left:${w(50e6)}%">$50m limit</span></div></div>
      ${table(['', '$'], line('', 'Sales before the contracts', o.i.sales) + `<tr><td>Contract income for tax</td><td class="n">${tr(num(o.rv.taxIncome), 'revenue', 'rv-taxinc')}</td></tr>` + line('', 'Interest, rent and dividends', o.i.passive) + line('', 'Connected entities and affiliates, after removing dealings within the group', o.i.affiliates) + line('turnover', 'Aggregated turnover', t.turnover, 's'))}</div>
      <div class="box"><h3>Test 2: passive income no more than 80%</h3><p>Leave out dividends from companies in which it holds at least 10% of the votes, and add any net capital gains and royalties. Passive income is ${pct(t.passiveShare)} of assessable income. <span class="${t.passiveShare <= .8 ? 'yes' : 'no'}">${t.passiveShare <= .8 ? 'Passed' : 'Failed'}</span></p></div>
      <div class="box"><h3>Other things turnover decides</h3><p><b>Instant asset write-off.</b> ${t.smallBusiness ? 'Turnover is under $10 million, so assets that cost less than $20,000 each can be written off, if the simplified depreciation rules are used.' : 'Not available. It needs aggregated turnover under $10 million.'}</p><p><b>Franking.</b> The franking rate looks at the previous year, so a dividend can carry a different rate from this year's tax. Check it before a dividend is declared.</p></div>`;
    },
    tax() {
      const t = o.tx, i = o.i;
      return `${t.before < 0 ? `<p class="say w"><b>There is a tax loss of ${$(t.newLoss)} this year.</b> It can be carried forward. A company outside the significant global entity rules may instead carry it back against tax paid in the last two years, up to its franking account balance. The refund is not modelled here.</p>` : `<p class="say">Tax on this year's income is <b>${$(t.current)}</b>. After instalments, the company ${t.payable >= 0 ? `owes ${$(t.payable)}` : `is due a refund of ${$(-t.payable)}`}.</p>`}
      <div class="pair"><div class="box"><h3>Accounting profit</h3>${table(['', '$'], line('', 'Sales before the contracts', i.sales) + `<tr><td>Contract revenue</td><td class="n">${tr(num(o.rv.total), 'revenue', 'rv-total')}</td></tr>` + line('', 'Interest, rent and dividends', i.passive) + line('', 'Cost of sales', -i.cos - o.rv.cost) + line('', 'Employee costs', -i.employee) + line('', 'Other operating costs', -i.opex) + line('', 'Depreciation of PPE', -i.dep) + `<tr><td>Lease depreciation and interest</td><td class="n">${tr(num(-o.ls.cost), 'lease', 'ls-dep')}</td></tr>` + line('pbt', 'Profit before tax', t.pbt, 's'))}</div>
      <div class="box"><h3>Taxable income</h3>${table(['', '$'], line('', 'Profit before tax', t.pbt, 'sub') + t.lines.map(l => l.id === 'lease' ? `<tr><td>${l.label}</td><td class="n">${tr(num(l.amt), 'lease', 'ls-paid')}</td></tr>` : line('', l.label, l.amt)).join('') + line('', 'Before losses', t.before, 'sub') + line('used', 'Tax losses used, the company can choose less', -t.used) + line('taxable', t.before < 0 ? 'Taxable income (nil, the loss is kept)' : 'Taxable income', t.taxable, 's'))}</div></div>
      <div class="box"><h3>Tax payable</h3>${table(['', '$'], `<tr id="r-current"><td>Tax at ${tr(rateTxt(t.rate), 'rate', 'turnover')}</td><td class="n">${num(t.current)}</td></tr>` + line('', 'PAYG instalments paid', -i.payg) + line('payable', t.payable >= 0 ? 'Payable at 30 June 2027' : 'Refundable at 30 June 2027', t.payable, 's') + line('lossclose', 'Tax losses carried forward', t.lossClose))}</div>
      <p class="fine">Rent is deducted as it falls due and is paid, on the basis that the lease is an ordinary property lease. Tax law does not follow the AASB 16 depreciation and interest. The refund clause decides when contract income is taxed. Leave, credit losses and super movements are already inside the costs above.</p>`;
    },
    deferred() {
      const t = o.tx;
      return `<p class="say"><b>The effective tax rate is ${t.pbt > 0 ? pct(t.etr) : 'not meaningful on a loss'}</b>${t.pbt > 0 ? `, against a company rate of ${rateTxt(t.rate)}` : ''}. ${t.rate !== t.r0 ? `The rate changed from ${rateTxt(t.r0)}, so the opening balance is restated through profit.` : 'The table at the bottom explains the gap.'}</p>
      <div class="box" id="r-dt"><h3>Differences at 30 June 2027</h3>${table(['', 'Carrying amount', 'Tax base', 'Difference', 'Opening deferred tax', 'Closing deferred tax'], t.rows.map(r => `<tr id="r-dt-${r.id}"><td>${r.label}</td><td class="n">${r.loss ? '' : r.id === 'rou' ? tr(num(r.carryC), 'lease', 'ls-rou') : r.id === 'll' ? tr(num(r.carryC), 'lease', 'ls-liab') : num(r.carryC)}</td><td class="n">${r.loss ? '' : num(r.baseC)}</td><td class="n">${num(r.cd)}</td><td class="n">${num(r.dto)}</td><td class="n">${num(r.dtc)}</td></tr>`).join('') + `<tr class="s" id="r-net"><td>Net deferred tax asset or (liability)</td><td></td><td></td><td></td><td class="n">${num(t.netO)}</td><td class="n">${num(t.netC)}</td></tr>`)}<p class="fine">Brackets mean a difference that will be taxed later, which is a liability. The lease appears twice because the asset and the liability are separate differences. Closing balances use this year's rate, on the assumption that it continues.</p></div>
      <div class="pair"><div class="box"><h3>Income tax expense</h3>${table(['', '$'], `<tr><td>Current tax</td><td class="n">${tr(num(t.current), 'tax', 'current')}</td></tr>` + line('deferred', 'Deferred tax', t.deferred) + line('expense', 'Income tax expense', t.expense, 's') + line('npat', 'Profit after tax', t.npat))}</div>
      <div class="box" id="r-rec"><h3>Why tax is not simply ${rateTxt(t.rate)} of profit</h3>${table(['', '$'], t.rec.filter((r, k) => !k || r.amt).map(r => line('', r.label, r.amt)).join('') + (t.gap ? line('', 'Rounding', t.gap) : '') + line('', 'Income tax expense', t.expense, 's'))}</div></div>`;
    },
    documents() {
      const list = [['taxnote', 'Income tax note'], ['revmemo', 'Revenue memo'], ['leasememo', 'Lease memo'], ['journals', 'Journals']];
      return `<div class="row noprint" role="group" aria-label="Document">${list.map(d => `<button class="b" data-doc="${d[0]}" aria-pressed="${d[0] === docId}">${d[1]}</button>`).join('')}</div><div class="row noprint"><button class="b" data-do="copy">Copy text</button><button class="b" data-do="print">Print or save as PDF</button>${docId === 'journals' ? '<button class="b" data-do="csv">Download for Excel (CSV)</button>' : ''}</div><article class="doc" id="doc">${DOC[docId]()}</article>`;
    },
    guidance() {
      const list = GUIDE.filter(g => topic === 'All' || g[0] === topic);
      return `<div class="row" role="group" aria-label="Topic">${['All', 'Accounting', 'Reporting', 'Tax'].map(x => `<button class="b" data-topic="${x}" aria-pressed="${x === topic}">${x}</button>`).join('')}</div><div class="box">${list.map(g => `<div class="g"><h3>${g[1]}</h3><p class="when${g[4] ? ' soon' : ''}">${g[3]}</p><p>${g[2]}</p><p class="src">Source: ${g[6] ? `<a href="${g[6]}" target="_blank" rel="noopener">${g[5]}</a>` : g[5]}. ${go(g[7], '', 'See it applied')}</p></div>`).join('')}</div><div class="box"><h3>What this model leaves out</h3>${LIMITS.map(l => `<p><b>${l[0]}.</b> ${l[1]}</p>`).join('')}</div>`;
    }
  };

  function when(m) { return m <= 11 ? MONTHS[m] : ['July', 'August', 'September', 'October', 'November', 'December'][m - 12] + ' 2027, next year'; }

  function findings() {
    const t = o.tx, b = o.ob, f = [];
    if (t.turnover < 50e6 && t.headroom < 5e6) f.push(`Turnover is ${$(t.headroom)} under the limit for the 25% rate. Confirm the connected entities before year end. ${go('rate', 'turnover', 'Rate test')}`);
    if (t.rate !== t.r0) f.push(`The company rate has changed since last year. Restating opening deferred tax changes tax expense by ${$(t.rec[2].amt)}. ${go('deferred', 'rec', 'Tax reconciliation')}`);
    if (b.pty && b.fy27.met !== b.fy28.met) f.push(`The company is large for the year ending June 2027 and, at the same size, small for the next one. ${go('reporting', 'size', 'Size test')}`);
    if (b.group) f.push(`A sustainability report applies: Group ${b.group}. ${go('reporting', 'size', 'Requirements')}`);
    if (o.i.monitorTerm > 12) f.push(`Customers pay for monitoring more than a year ahead, so the file needs a conclusion on financing. ${go('revenue', 'rv-cl', 'Contract liability')}`);
    if (!o.i.lossTest && o.i.lossOpen) f.push(`Tax losses of ${$(o.i.lossOpen)} fail the ownership and business continuity tests. The deferred tax asset is written off. ${go('deferred', 'dt', 'Deferred tax')}`);
    if (o.i.lossTest && t.used) f.push(`Tax losses of ${$(t.used)} are used this year. Keep evidence that the ownership or business continuity test is met. ${go('tax', 'used', 'Taxable income')}`);
    if (o.rv.taxIncome !== o.rv.total) f.push(`Contract income of ${$(o.rv.taxIncome - o.rv.total)} is taxed before the accounts recognise it. ${go('revenue', 'rv-taxinc', 'Contract income')}`);
    if (o.ls.shortTerm) f.push(`The lease is short enough for the exemption. ${go('lease', '', 'Lease')}`);
    const open = Object.keys(SIGN).filter(p => status(p) !== 'ok').length;
    f.push(open ? `${plural(open, 'working paper')} of ${Object.keys(SIGN).length} still ${open === 1 ? 'needs' : 'need'} review. A review lapses when the figures behind it change.` : 'Every working paper is reviewed.');
    return f;
  }

  function chart(l, i) {
    const w = 760, h = 250, L = 66, B = 32, T = 14, Rr = 128, max = Math.max(l.liab0, l.rou0) || 1, n = i.leaseTerm;
    const x = m => L + (w - L - Rr) * m / n, y = v => T + (h - T - B) * (1 - v / max), path = k => l.curve.map((p, j) => (j ? 'L' : 'M') + x(p.m).toFixed(1) + ' ' + y(p[k]).toFixed(1)).join('');
    const mid = Math.max(1, Math.round(n / 2)), pm = l.curve[mid], top = pm.liab >= pm.rou;
    const ticks = [0, .5, 1].map(f => `<line x1="${L}" x2="${w - Rr}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(max * f) + 4}" text-anchor="end">${!f ? '$0' : max >= 2e6 ? '$' + (max * f / 1e6).toFixed(1) + 'm' : '$' + nf.format(max * f / 1e3) + 'k'}</text>`).join('');
    const months = [0, mid, n].map(m => `<text x="${x(m)}" y="${h - 8}" text-anchor="middle">${m ? 'Month ' + m : 'Start'}</text>`).join('');
    const key = (yy, c, t) => `<line x1="${w - Rr + 12}" x2="${w - Rr + 30}" y1="${yy}" y2="${yy}" stroke="${c}" stroke-width="3"/><text x="${w - Rr + 36}" y="${yy + 4}">${t}</text>`;
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Lease liability and right-of-use asset falling to zero over ${n} months">${ticks}${months}<path d="${path('rou')}" fill="none" stroke="var(--teal)" stroke-width="2.5"/><path d="${path('liab')}" fill="none" stroke="var(--blue)" stroke-width="2.5"/><line x1="${x(l.m)}" x2="${x(l.m)}" y1="${T}" y2="${h - B}" stroke="var(--mute)" stroke-dasharray="4 4"/><text x="${x(l.m) + 6}" y="${h - B - 8}">June 2027</text>${key(24, 'var(--blue)', 'Liability')}${key(46, 'var(--teal)', 'Asset')}</svg>`;
  }

  /* ---------- documents ---------- */
  const meta = `<p class="meta">${CO}. Year ending 30 June 2027. Draft for review. Invented figures.</p>`;
  const DOC = {
    taxnote() {
      const t = o.tx, r = t.rows.filter(x => x.dto || x.dtc);
      return `<h3>Income tax</h3>${meta}<h4>(a) Income tax expense</h4>${table(['', '$'], `<tr><td>Current tax</td><td class="n">${tr(num(t.current), 'tax', 'current')}</td></tr><tr><td>Deferred tax</td><td class="n">${tr(num(t.deferred), 'deferred', 'deferred')}</td></tr><tr class="s"><td>Income tax expense</td><td class="n">${tr(num(t.expense), 'deferred', 'expense')}</td></tr>`)}
      <h4>(b) Reconciliation to accounting profit</h4>${table(['', '$'], `<tr><td>Profit before income tax</td><td class="n">${tr(num(t.pbt), 'tax', 'pbt')}</td></tr>` + t.rec.filter((x, k) => !k || x.amt).map(x => `<tr><td>${x.label}</td><td class="n">${tr(num(x.amt), 'deferred', 'rec')}</td></tr>`).join('') + (t.gap ? line('', 'Rounding', t.gap) : '') + `<tr class="s"><td>Income tax expense</td><td class="n">${num(t.expense)}</td></tr>`)}
      <h4>(c) Deferred tax</h4>${table(['', 'Opening', 'Charged to profit', 'Closing'], r.map(x => `<tr><td>${x.label}</td><td class="n">${num(x.dto)}</td><td class="n">${num(x.dtc - x.dto)}</td><td class="n">${tr(num(x.dtc), 'deferred', 'dt-' + x.id)}</td></tr>`).join('') + `<tr class="s"><td>Net deferred tax asset or (liability)</td><td class="n">${num(t.netO)}</td><td class="n">${num(t.netC - t.netO)}</td><td class="n">${num(t.netC)}</td></tr>`)}
      <p>Deferred tax assets and liabilities are offset because they relate to the same taxpayer and the same tax authority. Deferred tax is measured at ${rateTxt(t.rate)}, the rate expected to apply when the differences reverse.${t.rate !== t.r0 ? ` The rate was ${rateTxt(t.r0)} in the previous year. ${t.rate < t.r0 ? 'The company now passes both tests for the lower rate.' : t.turnover >= 50e6 ? 'Aggregated turnover reached the $50 million limit for the lower rate.' : 'Passive income is above the 80% limit for the lower rate.'}` : ''}</p>${t.unrec ? `<p>Tax losses of ${$(t.unrec)} are not recognised${!o.i.lossTest ? ' because the tests for using them are not met' : ' because future taxable profit is not probable'}.</p>` : ''}`;
    },
    revmemo() {
      const v = o.rv, i = o.i;
      return `<h3>Revenue memo: supply, install and monitor contracts</h3>${meta}<h4>Question</h4><p>How should the company recognise revenue from ${plural(v.n, 'contract')} that ${v.n === 1 ? 'combines' : 'each combine'} equipment, installation and ${plural(i.monitorTerm, 'month')} of monitoring for one price?</p>
      <h4>Conclusion</h4><p>Revenue of ${tr($(v.total), 'revenue', 'rv-total')} is recognised this year. The remaining ${tr($(v.liability), 'revenue', 'rv-cl')} of the amount invoiced is a contract liability.</p>
      <h4>Analysis under AASB 15</h4><ol><li>${contractSteps[0][2]}</li><li>${i.installDistinct ? 'There are three performance obligations. Installation is distinct because the customer could use another installer and the equipment is not significantly modified (paragraphs 27 and 29).' : 'There are two performance obligations. Equipment and installation form one combined item because the company integrates them into one working system (paragraphs 29 and 30). Monitoring is separate.'}</li><li>The transaction price is ${$(i.price)} per contract. GST is excluded (paragraph 47).</li><li>The stand-alone selling prices total ${tr($(v.ssp), 'revenue', 'rv-split')}. ${v.discount > 0 ? `The discount of ${$(v.discount)} is allocated in proportion` : 'The price is allocated in proportion'}, giving ${$(v.aEquip)} to equipment, ${$(v.aInstall)} to installation and ${$(v.aMonitor)} to monitoring (paragraphs 76 and 81).</li><li>${i.installDistinct ? `Equipment is recognised on delivery in ${when(i.deliverMonth)}, when title, risk and possession pass (paragraph 38). Installation is` : 'Equipment and installation are'} recognised over the installation period, because the work improves an asset the customer controls (paragraph 35(b)). Installation ${v.progress < 1 ? `is ${pct(v.progress, 0)} complete at 30 June 2027` : `finished in ${when(v.commission)}`}. Monitoring is recognised evenly, because the customer receives the benefit as the service is given (paragraph 35(a)). ${v.monthsFY} ${v.monthsFY === 1 ? 'month falls' : 'months fall'} in this year.</li></ol>
      <h4>Open points</h4><ul>${i.monitorTerm > 12 ? '<li>Payment is received more than a year before some of the service. Interest at the borrowing rate would be about ' + $(v.finance) + ' a contract. Conclude on whether a significant financing component exists.</li>' : ''}${i.installDistinct ? '' : '<li>Consider whether paragraph B19 limits revenue on equipment delivered but not yet installed.</li>'}<li>Obtain evidence for each stand-alone selling price.</li><li>${i.refundable ? 'For tax, the part of the price that could be refunded is not yet income (TR 2014/1, by analogy). Keep the refund clause on file.' : 'The price is not refundable, so for tax the whole amount is income when it is due (TR 2014/1, by analogy). The difference is in deferred tax.'}</li></ul>`;
    },
    leasememo() {
      const l = o.ls, i = o.i;
      return `<h3>Lease memo</h3>${meta}<h4>Facts</h4><p>The lease starts in ${MONTHS[i.leaseStart]} for ${plural(i.leaseTerm, 'month')}. Rent is ${$(i.leasePay)} a month, paid ${i.leaseAdvance ? 'in advance' : 'in arrears'}, with a fixed increase of ${i.leaseGrowth}% a year. The incremental borrowing rate is ${i.leaseRate}%.</p>
      <h4>Conclusion</h4><p>The company recognises a right-of-use asset of ${tr($(l.rou0), 'lease', 'ls-r0')} and a lease liability of ${tr($(l.liab0), 'lease', 'ls-l0')} at commencement (AASB 16 paragraphs 22 to 26).${l.shortTerm ? ' The term is 12 months or less, so the short-term exemption in paragraph 5 is available as an alternative.' : ''}</p>
      <h4>Balances at 30 June 2027</h4>${table(['', '$'], `<tr><td>Right-of-use asset</td><td class="n">${tr(num(l.rou), 'lease', 'ls-rou')}</td></tr><tr><td>Lease liability, current</td><td class="n">${tr(num(l.current), 'lease', 'ls-cur')}</td></tr><tr><td>Lease liability, non-current</td><td class="n">${tr(num(l.nonCurrent), 'lease', 'ls-non')}</td></tr><tr><td>Depreciation for the year</td><td class="n">${tr(num(l.dep), 'lease', 'ls-dep')}</td></tr><tr><td>Interest for the year</td><td class="n">${tr(num(l.interest), 'lease', 'ls-int')}</td></tr><tr><td>Total rent paid in the year</td><td class="n">${tr(num(l.paid), 'lease', 'ls-paid')}</td></tr>`)}
      <h4>Tax</h4><p>Rent is deducted when paid. The asset and the liability create separate temporary differences, with a deferred tax liability of ${tr($(-o.tx.rows[1].dtc), 'deferred', 'dt-rou')} and a deferred tax asset of ${tr($(o.tx.rows[2].dtc), 'deferred', 'dt-ll')}.</p>
      <h4>Open points</h4><ul><li>Confirm the borrowing rate for a similar term and security.</li><li>Check for extension options, incentives and restoration costs. None are included.</li></ul>`;
    },
    journals() {
      const all = o.je.reduce((s, j) => s + j.lines.reduce((a, l) => a + l[1], 0), 0);
      return `<h3>Journals</h3>${meta}${o.je.map(j => `<div class="je"><h4>${j.id}. ${j.title} <span class="ref">${j.ref}</span></h4><table><thead><tr><th>Account</th><th class="n">Debit</th><th class="n">Credit</th></tr></thead><tbody>${j.lines.map(l => `<tr><td${l[2] ? ' class="cr"' : ''}>${l[0]}</td><td class="n">${l[1] ? tr(num(l[1]), j.from, '') : ''}</td><td class="n">${l[2] ? tr(num(l[2]), j.from, '') : ''}</td></tr>`).join('')}</tbody></table></div>`).join('')}<p><b>Total debits and total credits: ${$(all)}.</b> Every journal balances.</p>`;
    }
  };

  /* ---------- rendering ---------- */
  function renderNav() {
    let g = null;
    nav.innerHTML = PAGES.map(p => { const h = p[2] !== g && p[2] ? `<h2>${p[2]}</h2>` : ''; g = p[2]; const s = SIGN[p[0]] ? status(p[0]) : null; return h + `<button data-go="${p[0]}"${p[0] === page ? ' aria-current="page"' : ''}>${p[1]}${s === null ? '' : `<i class="d ${s}" title="${s === 'ok' ? 'Reviewed' : s === 'ch' ? 'Changed since review' : 'Not reviewed'}"></i>`}</button>`; }).join('');
  }
  const show = (v, t) => t === 'money' || t === 'int' ? nf.format(v) : v;
  function form(p) {
    return `<div class="box form">${FORMS[p].map(g => `<fieldset><legend>${g[0]}</legend>${g[1].map(([k, l, t, x]) => {
      if (t === 'chk') return `<label class="f c"><input type="checkbox" data-k="${k}" data-t="chk"${inp[k] ? ' checked' : ''}><span>${l}</span></label>`;
      if (t === 'sel') return `<label class="f${x.some(a => String(a[1]).length > 14) ? ' w' : ''}"><span>${l}</span><select data-k="${k}" data-t="sel">${x.map(a => `<option value="${a[0]}"${String(a[0]) === String(inp[k]) ? ' selected' : ''}>${a[1]}</option>`).join('')}</select></label>`;
      return `<label class="f"><span>${l}${t === 'pct' ? ', %' : t === 'money' ? ', $' : ''}</span><input type="text" inputmode="decimal" autocomplete="off" data-k="${k}" data-t="${t}" data-lo="${x ? x[0] : 0}" data-hi="${x ? x[1] : 5e9}" value="${show(inp[k], t)}"></label>`;
    }).join('')}</fieldset>`).join('')}</div>`;
  }
  function signBox(p) {
    if (!SIGN[p]) return '';
    const s = status(p);
    return s === 'ok' ? `<span class="ok">Reviewed</span><button class="b" data-sign="${p}">Undo</button>` : `<span class="${s}">${s === 'ch' ? 'Changed since review' : 'Not reviewed'}</span><button class="b" data-sign="${p}">Mark as reviewed</button>`;
  }
  function results() { document.getElementById('out').innerHTML = VIEW[page](); const s = document.getElementById('sign'); if (s) s.innerHTML = signBox(page); renderNav(); }
  function render() {
    const p = PAGES.find(x => x[0] === page);
    main.innerHTML = `<div class="mh"><div><h2 class="t">${p[3]}</h2><p>${p[4]}</p></div><div class="sign" id="sign"></div></div>` + (FORMS[page] ? `<div class="two">${form(page)}<div id="out"></div></div>` : '<div id="out"></div>');
    results();
    document.title = p[1] + ' | Australian IFRS and tax workbench';
  }
  function open(p, row, push) {
    page = p; render();
    if (push !== false) history[EMBED ? 'replaceState' : 'pushState'](null, '', '#' + p);
    const cur = nav.querySelector('[aria-current]'); if (cur && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = cur.offsetLeft - 16;
    const el = row && document.getElementById('r-' + row);
    if (el) { const r = el.getBoundingClientRect(); window.scrollBy(0, r.top - Math.max(80, (window.innerHeight - r.height) / 2)); el.classList.add('flash'); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
    else { const top = document.querySelector('.app').getBoundingClientRect().top; if (top < 0) window.scrollBy(0, top); main.focus({ preventScroll: true }); }
  }
  const say = t => { document.getElementById('say').textContent = t; };
  const recalc = () => { o = W.run(inp); };

  /* ---------- events ---------- */
  function read(el, done) {
    const k = el.dataset.k, t = el.dataset.t;
    if (t === 'chk') inp[k] = el.checked;
    else if (t === 'sel') inp[k] = k === 'entity' ? el.value : +el.value;
    else {
      const raw = parseFloat(el.value.replace(/[^0-9.]/g, ''));
      if (isNaN(raw)) { if (done) el.value = show(inp[k], t); return; }
      let v = Math.min(+el.dataset.hi, Math.max(+el.dataset.lo, raw)); if (t !== 'pct') v = Math.round(v);
      if (!done && v !== raw && t !== 'pct' && raw < +el.dataset.lo) return; // still typing
      inp[k] = v; if (done) el.value = show(v, t);
    }
    recalc(); results();
  }
  main.addEventListener('input', e => { if (e.target.dataset.k && e.target.type === 'text') read(e.target, false); });
  main.addEventListener('change', e => { if (e.target.dataset.k) read(e.target, true); });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.go) return open(d.go, d.row);
    if (d.step) { step = +d.step; results(); main.querySelector(`[data-step="${step}"]`).focus(); }
    else if (d.doc) { docId = d.doc; results(); main.querySelector(`[data-doc="${docId}"]`).focus(); }
    else if (d.topic) { topic = d.topic; results(); main.querySelector(`[data-topic="${topic}"]`).focus(); }
    else if (d.sign) { if (status(d.sign) === 'ok') delete signed[d.sign]; else signed[d.sign] = JSON.stringify(SIGN[d.sign]()); results(); main.querySelector('[data-sign]').focus(); }
    else if (d.do === 'print') window.print();
    else if (d.do === 'copy') copy(b);
    else if (d.do === 'csv') csv();
    else if (d.do) {
      if (d.do === 'reset') inp = Object.assign({}, W.DEFAULTS);
      if (d.do === 'more') inp.contracts = Math.min(60, inp.contracts + 4);
      if (d.do === 'rent') inp.leasePay = inp.leasePay * 2;
      if (d.do === 'loss') inp.lossTest = false;
      recalc(); results(); say('Figures updated. Profit after tax is ' + $(o.tx.npat));
      (main.querySelector(`[data-do="${d.do}"]:not([disabled])`) || main).focus({ preventScroll: true });
    }
  });
  function copy(b) {
    const text = document.getElementById('doc').innerText, ok = () => { b.textContent = 'Copied'; say('Copied'); setTimeout(() => { b.textContent = 'Copy text'; }, 1800); };
    const old = () => { const a = document.createElement('textarea'); a.value = text; document.body.appendChild(a); a.select(); const w = document.execCommand('copy'); a.remove(); if (w) ok(); else b.textContent = 'Select the text to copy it'; };
    navigator.clipboard ? navigator.clipboard.writeText(text).then(ok, old) : old();
  }
  function csv() {
    const q = s => '"' + String(s).replace(/"/g, '""') + '"';
    const rows = [['Journal', 'Description', 'Reference', 'Account', 'Debit', 'Credit']].concat(...o.je.map(j => j.lines.map(l => [j.id, j.title, j.ref, l[0], l[1] || '', l[2] || ''])));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'workbench-journals.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const fromHash = () => { const h = location.hash.slice(1); return PAGES.some(p => p[0] === h) ? h : 'overview'; };
  window.addEventListener('popstate', () => open(fromHash(), '', false));
  page = fromHash(); render();
})();
