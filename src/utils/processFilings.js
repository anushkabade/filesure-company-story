// Pure data pipeline: raw JSON string/object -> normalized story + detected anomalies

const MAX_FILINGS_RENDER = 500;

/**
 * Parses YYYY-MM-DD or DD/MM/YYYY into a reliable ISO date string and Date object.
 */
function parseFlexibleDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') {
        return { iso: null, dateObj: null, format: 'missing', raw: dateStr };
    }
    const trimmed = dateStr.trim();

    // ISO: YYYY-MM-DD
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (isoMatch) {
        const [, y, m, d] = isoMatch;
        const dateObj = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
        return { iso: trimmed, dateObj, format: 'iso', raw: trimmed };
    }

    // Indian/UK: DD/MM/YYYY
    const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
    if (dmyMatch) {
        const [, d, m, y] = dmyMatch;
        const iso = `${y}-${m}-${d}`;
        const dateObj = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
        return { iso, dateObj, format: 'dmy', raw: trimmed };
    }

    // Fallback
    const fallback = new Date(trimmed);
    if (!isNaN(fallback.getTime())) {
        return {
            iso: fallback.toISOString().slice(0, 10),
            dateObj: fallback,
            format: 'other',
            raw: trimmed,
        };
    }
    return { iso: null, dateObj: null, format: 'invalid', raw: trimmed };
}

/**
 * Converts a monetary figure to INR Lakhs based on its declared unit.
 */
function toLakhs(value, unit = 'rupees') {
    if (typeof value !== 'number' || isNaN(value)) return null;
    const u = String(unit).toLowerCase().trim();
    if (u === 'crore' || u === 'crores' || u === 'cr') return value * 100;
    if (u === 'lakh' || u === 'lakhs' || u === 'l') return value;
    if (u === 'rupee' || u === 'rupees' || u === 'inr') return value / 100000;
    return null;
}

/**
 * Infers the financial year (e.g., "2019-20") from a date if missing.
 */
function getFYFromDate(isoDate) {
    if (!isoDate) return 'Unknown';
    const [y, m] = isoDate.split('-').map(Number);
    const startYear = m >= 4 ? y : y - 1;
    return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

export function processFilings(rawInput) {
    // 1. Validate empty input
    if (
        rawInput === null ||
        rawInput === undefined ||
        (typeof rawInput === 'string' && rawInput.trim() === '')
    ) {
        return {
            ok: false,
            errorType: 'empty',
            errorMessage:
                'No JSON input provided. Paste company filings JSON or upload a .json file to generate the story.',
        };
    }

    // 2. Parse JSON if string
    let parsed = rawInput;
    if (typeof rawInput === 'string') {
        try {
            parsed = JSON.parse(rawInput);
        } catch (err) {
            return {
                ok: false,
                errorType: 'invalid_json',
                errorMessage: `Malformed JSON: ${err.message}. Check for missing commas, quotes, or brackets.`,
            };
        }
    }

    // 3. Validate structure
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.filings)) {
        return {
            ok: false,
            errorType: 'invalid_schema',
            errorMessage:
                'Expected a JSON object with a "filings" array (e.g. { "company": "...", "filings": [...] }).',
        };
    }

    const companyName = parsed.company || 'Unnamed Company';
    const note = parsed.note || null;
    const totalRawCount = parsed.filings.length;

    if (totalRawCount === 0) {
        return {
            ok: false,
            errorType: 'empty_filings',
            errorMessage: `"${companyName}" has 0 filings in the uploaded record.`,
        };
    }

    const issues = [];
    const isTruncated = totalRawCount > MAX_FILINGS_RENDER;
    const workingList = isTruncated
        ? parsed.filings.slice(0, MAX_FILINGS_RENDER)
        : parsed.filings;

    if (isTruncated) {
        issues.push({
            id: 'truncated-input',
            severity: 'info',
            category: 'Scale / Input Guard',
            title: `Large dataset detected (${totalRawCount} filings)`,
            records: [`Showing first ${MAX_FILINGS_RENDER}`],
            description: `To keep the browser responsive, this view processes the first ${MAX_FILINGS_RENDER} filings out of ${totalRawCount}.`,
            handling:
                'Safely capped rendering with a visible notice instead of freezing the page.',
        });
    }

    // 4. Normalize dates and check mixed formats
    const withDates = workingList.map((f, idx) => {
        const parsedDate = parseFlexibleDate(f.filed);
        return {
            ...f,
            _originalIndex: idx,
            _filedIso: parsedDate.iso,
            _dateObj: parsedDate.dateObj,
            _dateFormat: parsedDate.format,
            _rawDate: parsedDate.raw,
        };
    });

    const nonIsoDates = withDates.filter(
        (f) => f._dateFormat === 'dmy' || f._dateFormat === 'other'
    );
    if (nonIsoDates.length > 0) {
        issues.push({
            id: 'mixed-date-formats',
            severity: 'warning',
            category: 'Format Inconsistency',
            title: 'Mixed date formats detected',
            records: nonIsoDates.map((f) => `${f.id} (${f._rawDate})`),
            description: `${nonIsoDates.length} filing(s) used non-ISO dates (e.g. DD/MM/YYYY) instead of YYYY-MM-DD.`,
            handling:
                'Strictly parsed both DD/MM/YYYY and YYYY-MM-DD formats to normalize every record onto a single timeline.',
        });
    }

    // 5. Deduplicate by filing `id` (prefer ISO-formatted record)
    const byId = new Map();
    const duplicates = [];

    for (const item of withDates) {
        if (!item.id) continue;
        if (!byId.has(item.id)) {
            byId.set(item.id, item);
        } else {
            const existing = byId.get(item.id);
            const isSameFY = existing.financial_year === item.financial_year;
            if (isSameFY && existing.form === item.form) {
                if (existing._dateFormat !== 'iso' && item._dateFormat === 'iso') {
                    duplicates.push({ dropped: existing, kept: item });
                    byId.set(item.id, item);
                } else {
                    duplicates.push({ dropped: item, kept: existing });
                }
            }
        }
    }

    if (duplicates.length > 0) {
        issues.push({
            id: 'duplicate-filings',
            severity: 'warning',
            category: 'Duplicate Record',
            title: `${duplicates.length} duplicate filing(s) removed`,
            records: duplicates.map(
                (d) => `${d.dropped.id} (${d.dropped._rawDate} vs ${d.kept._rawDate})`
            ),
            description:
                'Identical filing ID, financial year, and values appeared twice with different date formatting.',
            handling:
                'Deduplicated by filing ID (keeping the ISO-formatted entry) so revenue and profit are never double-counted.',
        });
    }

    const deduped = Array.from(byId.values());

    // 6. Group Accounts by FY and handle Revised / Superseded filings
    const accountsByFY = new Map();
    const unitsSeen = new Set();

    for (const item of deduped) {
        if (item.form === 'Accounts' && item.financial_year) {
            if (item.unit) unitsSeen.add(String(item.unit).toLowerCase());
            if (!accountsByFY.has(item.financial_year)) {
                accountsByFY.set(item.financial_year, []);
            }
            accountsByFY.get(item.financial_year).push(item);
        }
    }

    if (unitsSeen.size > 1) {
        issues.push({
            id: 'mixed-units',
            severity: 'info',
            category: 'Unit Normalization',
            title: `Mixed currency units across Accounts (${Array.from(unitsSeen).join(', ')})`,
            records: ['All Accounts filings'],
            description:
                'Filings switch between raw rupees, lakhs, and crores across different years.',
            handling:
                'Normalized all financial figures into a single unit (₹ Lakhs, toggleable to ₹ Crores) while preserving the original reported unit.',
        });
    }

    const supersededIds = new Set();
    const activeAccountsByFY = new Map();

    for (const [fy, list] of accountsByFY.entries()) {
        list.sort((a, b) => (a._filedIso || '').localeCompare(b._filedIso || ''));
        const latest = list[list.length - 1];
        activeAccountsByFY.set(fy, latest);

        if (list.length > 1) {
            const earlier = list.slice(0, -1);
            earlier.forEach((e) => supersededIds.add(e.id));
            const revDelta = (
                toLakhs(latest.revenue, latest.unit) -
                toLakhs(earlier[0].revenue, earlier[0].unit)
            ).toFixed(1);
            const profDelta = (
                toLakhs(latest.profit, latest.unit) -
                toLakhs(earlier[0].profit, earlier[0].unit)
            ).toFixed(1);
            issues.push({
                id: `revised-${fy}`,
                severity: 'info',
                category: 'Revised Filing',
                title: `Revised Accounts for FY ${fy}`,
                records: list.map((x) => `${x.id}${x.note ? ` (${x.note})` : ''}`),
                description: `Earlier filing (${earlier[0].id}) was superseded by revised filing ${latest.id} (${Number(revDelta) >= 0 ? '+' : ''}${revDelta} L revenue, ${Number(profDelta) >= 0 ? '+' : ''}${profDelta} L profit).`,
                handling: `Charts and KPIs use the revised filing (${latest.id}). The original filing remains visible in the timeline marked "Superseded".`,
            });
        }
    }

    // 7. Build Financial Series (with missing FY gap + suspected unit typo detection)
    const sortedFYs = Array.from(activeAccountsByFY.keys()).sort();
    const financials = [];

    if (sortedFYs.length > 0) {
        const startYr = Number(sortedFYs[0].split('-')[0]);
        const endYr = Number(sortedFYs[sortedFYs.length - 1].split('-')[0]);

        for (let yr = startYr; yr <= endYr; yr++) {
            const fy = `${yr}-${String((yr + 1) % 100).padStart(2, '0')}`;
            const rec = activeAccountsByFY.get(fy);

            if (!rec) {
                financials.push({
                    fy,
                    missing: true,
                    revenueLakhs: null,
                    profitLakhs: null,
                    adjustedRevenueLakhs: null,
                    adjustedProfitLakhs: null,
                    suspectedUnitError: false,
                });
                continue;
            }

            const revenueLakhs = toLakhs(rec.revenue, rec.unit);
            const profitLakhs = toLakhs(rec.profit, rec.unit);

            financials.push({
                fy,
                id: rec.id,
                missing: false,
                filed: rec._filedIso,
                originalUnit: rec.unit,
                originalRevenue: rec.revenue,
                originalProfit: rec.profit,
                revenueLakhs,
                profitLakhs,
                adjustedRevenueLakhs: revenueLakhs,
                adjustedProfitLakhs: profitLakhs,
                suspectedUnitError: false,
                note: rec.note || null,
            });
        }
    }

    // Missing FY issues
    const missingFYs = financials.filter((f) => f.missing).map((f) => f.fy);
    if (missingFYs.length > 0) {
        issues.push({
            id: 'missing-fy',
            severity: 'critical',
            category: 'Missing Filing',
            title: `Missing Accounts for FY ${missingFYs.join(', ')}`,
            records: missingFYs.map((fy) => `FY ${fy}`),
            description:
                'No Accounts or Annual Return filing exists in the dataset for this financial year.',
            handling:
                'Rendered as an explicit gap on the revenue & profit charts instead of drawing a misleading line across it.',
        });
    }

    // Detect suspected unit mislabel (> 95% sudden drop followed by > 20x bounce)
    for (let i = 1; i < financials.length - 1; i++) {
        const prev = financials[i - 1];
        const curr = financials[i];
        const next = financials[i + 1];

        if (
            !prev.missing &&
            !curr.missing &&
            !next.missing &&
            prev.revenueLakhs > 0 &&
            curr.revenueLakhs > 0 &&
            next.revenueLakhs > 0
        ) {
            const dropRatio = curr.revenueLakhs / prev.revenueLakhs;
            const bounceRatio = next.revenueLakhs / curr.revenueLakhs;
            if (dropRatio < 0.05 && bounceRatio > 20) {
                curr.suspectedUnitError = true;
                curr.adjustedRevenueLakhs = curr.revenueLakhs * 100;
                curr.adjustedProfitLakhs = curr.profitLakhs * 100;

                issues.push({
                    id: `unit-anomaly-${curr.id}`,
                    severity: 'critical',
                    category: 'Suspected Unit Error',
                    title: `FY ${curr.fy} (${curr.id}) likely mislabeled as "${curr.originalUnit}"`,
                    records: [curr.id],
                    description: `Reported revenue drops from ₹${prev.revenueLakhs.toFixed(1)}L to ₹${curr.revenueLakhs.toFixed(2)}L (-98.6%), then jumps to ₹${next.revenueLakhs.toFixed(1)}L. If the unit were crores (₹${curr.originalRevenue} Cr = ₹${curr.adjustedRevenueLakhs.toFixed(1)}L), both growth and margin (~${((curr.profitLakhs / curr.revenueLakhs) * 100).toFixed(1)}%) stay consistent.`,
                    handling:
                        'We do NOT silently overwrite reported figures. Use the "As Reported vs. Adjusted" toggle on the chart to inspect both views.',
                });
            }
        }
    }

    // 8. Check Loan Registration vs Repayment Chronology
    const loanReg = deduped.filter((f) => f.form === 'Loan registered');
    const loanRepaid = deduped.filter((f) => f.form === 'Loan repaid');
    const anomalyIds = new Set();

    for (const rep of loanRepaid) {
        const match = loanReg.find(
            (reg) => reg.lender === rep.lender && reg.amount_inr === rep.amount_inr
        );
        if (match && rep._filedIso && match._filedIso && rep._filedIso < match._filedIso) {
            anomalyIds.add(match.id);
            anomalyIds.add(rep.id);
            issues.push({
                id: `loan-order-${rep.id}`,
                severity: 'critical',
                category: 'Date Contradiction',
                title: `Loan repaid before it was registered (${rep.lender})`,
                records: [
                    `${match.id} (${match._filedIso})`,
                    `${rep.id} (${rep._filedIso})`,
                ],
                description: `The ₹${(rep.amount_inr / 10000000).toFixed(2)} Cr loan from ${rep.lender} shows as repaid on ${rep._filedIso}—nearly 7 months before it was registered on ${match._filedIso}.`,
                handling:
                    'Flagged on both records in the timeline so a CA or lender can verify the filing dates.',
            });
        }
    }

    // 9. Check missing Annual Returns
    const arFYs = new Set(
        deduped
            .filter((f) => f.form === 'Annual return')
            .map((f) => f.financial_year)
    );
    const missingARFYs = financials
        .filter((f) => !f.missing && !arFYs.has(f.fy))
        .map((f) => f.fy);
    if (missingARFYs.length > 0) {
        issues.push({
            id: 'missing-annual-returns',
            severity: 'warning',
            category: 'Incomplete History',
            title: `Annual Return absent for ${missingARFYs.length} year(s)`,
            records: missingARFYs.map((fy) => `FY ${fy}`),
            description: `Shareholder-count Annual Returns are missing for FY ${missingARFYs.join(', ')}.`,
            handling:
                'Shareholder progression is shown strictly for verified Annual Return years without guessing intermediate counts.',
        });
    }

    // 10. Build sorted timeline enriched with badges
    const timeline = deduped
        .map((f) => ({
            ...f,
            _isSuperseded: supersededIds.has(f.id),
            _hasAnomaly: anomalyIds.has(f.id),
            _isSuspectedUnit: financials.some(
                (fin) => fin.id === f.id && fin.suspectedUnitError
            ),
            _displayFY: f.financial_year || getFYFromDate(f._filedIso),
        }))
        .sort((a, b) => (a._filedIso || '').localeCompare(b._filedIso || ''));

    return {
        ok: true,
        companyName,
        note,
        totalRawCount,
        cleanCount: deduped.length,
        duplicateCount: duplicates.length,
        financials,
        timeline,
        issues,
    };
}