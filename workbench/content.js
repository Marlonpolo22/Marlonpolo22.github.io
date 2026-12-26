/* Input definitions and the guidance library. */
const MONTHS = ['July 2026','August 2026','September 2026','October 2026','November 2026','December 2026','January 2027','February 2027','March 2027','April 2027','May 2027','June 2027'];
const MONTH_OPTS = MONTHS.map((m, k) => [k, m.slice(0, 3) + ' ' + m.slice(-4)]);

// [key, label, type, options]; types: money, int, pct, sel, chk
const FORMS = {
  reporting: [
    ['Company', [['entity', 'Type of entity', 'sel', [['pty', 'Proprietary company'], ['public', 'Unlisted public company'], ['listed', 'Listed company']]], ['staff', 'Employees at 30 June (full-time equivalent)', 'int', [0, 100000]], ['otherAssets', 'Gross assets other than PPE and leases', 'money'], ['foreign', 'Controlled by a foreign company', 'chk']]],
    ['Revenue', [['sales', 'Sales before the contracts', 'money'], ['passive', 'Interest, rent and dividends', 'money']]]
  ],
  revenue: [
    ['Contract', [['contracts', 'Contracts signed this year', 'int', [0, 60]], ['price', 'Price per contract, excluding GST', 'money'], ['deliverMonth', 'Equipment delivered', 'sel', MONTH_OPTS], ['installLag', 'Installation takes', 'sel', [[0, 'Same month'], [1, '1 month'], [2, '2 months'], [3, '3 months']]], ['monitorTerm', 'Monitoring term in months', 'int', [1, 120]]]],
    ['Stand-alone selling prices', [['sspEquip', 'Equipment', 'money'], ['sspInstall', 'Installation', 'money'], ['sspMonitor', 'Monitoring, full term', 'money']]],
    ['Cost and judgement', [['unitCost', 'Equipment cost per contract', 'money'], ['installDistinct', 'Installation is distinct: another installer could do it', 'chk'], ['refundable', 'Customer is refunded for work or monitoring not provided', 'chk']]]
  ],
  lease: [
    ['Lease', [['leaseStart', 'Starts on the first day of', 'sel', MONTH_OPTS], ['leaseTerm', 'Term in months', 'int', [1, 360]], ['leasePay', 'Monthly rent, excluding GST', 'money'], ['leaseGrowth', 'Fixed yearly increase', 'pct', [0, 25]], ['leaseRate', 'Incremental borrowing rate, yearly', 'pct', [0.1, 30]], ['leaseAdvance', 'Rent is paid at the start of each month', 'chk']]]
  ],
  rate: [
    ['Aggregated turnover', [['sales', 'Sales before the contracts', 'money'], ['contracts', 'Contracts signed this year', 'int', [0, 60]], ['affiliates', 'Turnover of connected entities and affiliates', 'money']]],
    ['Passive income', [['passive', 'Interest, rent and dividends', 'money']]]
  ],
  tax: [
    ['Costs', [['cos', 'Cost of sales before the contracts', 'money'], ['employee', 'Employee costs', 'money'], ['opex', 'Other operating costs', 'money'], ['dep', 'Accounting depreciation of PPE', 'money']]],
    ['Tax adjustments', [['taxDep', 'Tax depreciation', 'money'], ['entertainment', 'Non-deductible entertainment', 'money'], ['fines', 'Fines and penalties', 'money'], ['payg', 'PAYG instalments paid', 'money']]],
    ['Losses', [['lossOpen', 'Tax losses brought forward', 'money'], ['lossTest', 'Passes the ownership or business continuity test', 'chk']]]
  ],
  deferred: [
    ['Property, plant and equipment', [['ppeOpen', 'Opening carrying amount', 'money'], ['ppeTaxOpen', 'Opening tax value', 'money'], ['ppeAdd', 'Additions', 'money']]],
    ['Provisions and accruals', [['leaveOpen', 'Leave, opening', 'money'], ['leaveClose', 'Leave, closing', 'money'], ['eclOpen', 'Credit loss allowance, opening', 'money'], ['eclClose', 'Credit loss allowance, closing', 'money'], ['superOpen', 'Unpaid super, opening', 'money'], ['superClose', 'Unpaid super, closing', 'money']]],
    ['Measurement', [['priorRate', 'Rate used last year', 'sel', [[25, '25%'], [30, '30%']]], ['lossProbable', 'Future profits to use the losses are probable', 'chk']]]
  ]
};

const S = 'https://standards.aasb.gov.au';
// topic, title, text, when, soon, source label, url, page
const GUIDE = [
  ['Accounting', 'AASB 15 Revenue from Contracts with Customers', 'Identify the promises in the contract, split the price in proportion to stand-alone selling prices, and recognise revenue as each promise is met. Money billed ahead of the work is a contract liability.', 'In force', 0, 'AASB 15 paragraphs 22 to 30, 31 to 38, 73 to 86, 106', S, 'revenue'],
  ['Accounting', 'AASB 16 Leases', 'A lessee puts almost every lease on the balance sheet at the present value of the remaining payments. Leases of 12 months or less and leases of low-value assets can stay off it.', 'In force', 0, 'AASB 16 paragraphs 5, 22 to 26, 31, 36', S, 'lease'],
  ['Accounting', 'AASB 112 Income Taxes', 'Compare each carrying amount with its tax base and measure deferred tax at the rate expected when the difference reverses. A lease creates two separate differences, one on the asset and one on the liability.', 'In force', 0, 'AASB 112 paragraphs 15, 22A, 24, 34, 47, 60, 74, 81', S, 'deferred'],
  ['Accounting', 'AASB 18 Presentation and Disclosure in Financial Statements', 'Replaces AASB 101 with set categories and subtotals in profit or loss. For a for-profit Tier 1 entity with a June year end the first year is the one ending 30 June 2028, and the year ending 30 June 2027 is the comparative that has to be restated.', 'Years starting on or after 1 January 2027, Tier 1 for-profit', 1, 'KPMG Australia, standards on issue, December 2026', 'https://assets.kpmg.com/content/dam/kpmgsites/au/pdf/2026/standards-on-issue-december-2026.pdf.coredownload.inline.pdf', 'reporting'],
  ['Accounting', 'AASB 2026-6: AASB 18 presentation for Tier 2', 'Entities that prepare simplified disclosures stay on AASB 1060. The AASB 18 style of presentation reaches them later, and they can adopt it early.', 'Years starting on or after 1 July 2030', 1, 'AASB news', 'https://aasb.gov.au/news/amendments-to-tier-2-classification-and-presentation/', 'reporting'],
  ['Reporting', 'Large proprietary company test, this year', 'A proprietary company is large when it meets two of three: revenue of $50 million, gross assets of $25 million, 100 employees. Large companies lodge audited financial reports with ASIC.', 'Years starting before 1 July 2027', 0, 'ASIC', 'https://www.asic.gov.au/regulatory-resources/financial-reporting-and-audit/preparers-of-financial-reports/are-you-a-large-or-small-proprietary-company', 'reporting'],
  ['Reporting', 'Large proprietary company test, from next year', 'Revenue and gross assets limits double to $100 million and $50 million. The employee limit stays at 100. ASIC notes that Parliament can still disallow the regulations.', 'Years starting on or after 1 July 2027', 1, 'ASIC, 22 December 2026', 'https://www.asic.gov.au/about-asic/news-centre/news-items/asic-updates-guidance-for-financial-and-sustainability-reporting-to-reflect-new-thresholds', 'reporting'],
  ['Reporting', 'Sustainability reports', 'Climate reporting under AASB S2 arrives in three groups by size. The third group starts next year, and the higher size limits take some companies out of it. A Group 3 entity with no material climate risks or opportunities can lodge a short statement that says so and explains why.', 'Group 2 from 1 July 2026, Group 3 from 1 July 2027', 1, 'ASIC Regulatory Guide 280', 'https://download.asic.gov.au/media/iw1frzlv/rg280-published-31-march-2025-20261210.pdf', 'reporting'],
  ['Tax', 'Base rate entity: 25% or 30%', 'A company pays 25% when aggregated turnover is under $50 million and no more than 80% of its assessable income is passive. Otherwise it pays 30% on all of its taxable income. Passive income includes interest, rent, royalties, net capital gains and most dividends, but not dividends from a company in which it holds at least 10% of the votes.', 'In force', 0, 'ATO', 'https://www.ato.gov.au/tax-rates-and-codes/company-tax-rate-changes', 'rate'],
  ['Tax', 'Instant asset write-off', 'A business with aggregated turnover under $10 million can write off each asset that costs less than $20,000. The measure is now permanent.', 'From 1 July 2026', 0, 'ATO', 'https://www.ato.gov.au/businesses-and-organisations/small-business-newsroom/20000-instant-asset-writeoff-iawo-here-to-stay', 'rate'],
  ['Tax', 'Loss carry back', 'A company outside the significant global entity rules can set a revenue loss against tax paid in the two previous years and receive a refund, up to the balance of its franking account.', 'Income years starting on or after 1 July 2026', 0, 'ATO', 'https://www.ato.gov.au/about-ato/new-legislation/in-detail/businesses/tax-reform-tax-loss-carry-back', 'tax'],
  ['Tax', 'Payday Super', 'Contributions of 12% of qualifying earnings are on time when the fund receives them within 7 business days after payday. Unpaid super at year end is not deductible until it is paid, so it creates deferred tax.', 'From 1 July 2026', 0, 'ATO', 'https://www.ato.gov.au/businesses-and-organisations/super-for-employers/payday-super/missed-or-late-payday-super-payments/the-new-super-guarantee-charge', 'deferred'],
  ['Tax', 'Expenses that are deducted later, or never', 'Leave is deducted when it is paid and bad debts when they are written off, so the provisions create deferred tax. Fines are never deductible. Entertainment is generally not deductible either, unless it is provided as a fringe benefit.', 'In force', 0, 'ATO for entertainment and fines, and section 26-10 of the Income Tax Assessment Act 1997 for leave', 'https://www.ato.gov.au/businesses-and-organisations/income-deductions-and-concessions/income-and-deductions-for-business/deductions', 'tax'],
  ['Tax', 'Income received in advance', 'Money for services still to be given is not yet income while the customer could be entitled to get it back, for example through a refund clause. Without that, the ATO treats the full amount as income once it is due. The ruling linked here is about software. It is applied by analogy, based on the High Court decision in Arthur Murray (1965).', 'In force', 0, 'ATO ruling TR 2014/1', 'https://www.ato.gov.au/law/view/pdf?DocId=TXR%2FTR20141%2FNAT%2FATO%2F00001&filename=law%2Fview%2Fpdf%2Fpbr%2Ftr2014-001.pdf&PiT=99991231235958', 'revenue']
];

// What the model leaves out, shown under the guidance library
const LIMITS = [
  ['Revenue', 'Progress on installation is measured by time, on the basis that effort is even. When installation is not distinct, paragraph B19 can limit revenue on equipment that is delivered but not yet installed. Contract modifications, variable prices, refunds and financing are left out.'],
  ['Leases', 'Extension and purchase options, incentives, restoration costs, rent linked to an index and changes to the lease are left out.'],
  ['Income tax', 'Assessable income is taken from the accounts. The research and development incentive, capital gains, franked dividends, foreign income, tax consolidation and the loss carry back refund are left out.'],
  ['Turnover', 'Dealings between the company and its connected entities must be removed before the turnover is entered. GST is excluded.'],
  ['Deferred tax', 'All balances use one rate. When turnover is close to $50 million, estimate the rate for the year each difference reverses. Items recognised in equity are left out.'],
  ['Reporting', 'Special rules for charities, companies limited by guarantee, wholly owned companies under a deed of cross guarantee, crowd-funded companies and financial services licensees are not tested.']
];
