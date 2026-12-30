import { Building2, TrendingUp, AlertTriangle, CheckCircle2, Users } from 'lucide-react';

export default function ExecutiveSummary({ data, unit }) {
    const { companyName, note, financials, timeline, issues, totalRawCount, cleanCount, duplicateCount } = data;

    const validYears = financials.filter((f) => !f.missing);
    const firstYear = validYears[0];
    const latestYear = validYears[validYears.length - 1];

    const divisor = unit === 'crores' ? 100 : 1;
    const unitLabel = unit === 'crores' ? 'Cr' : 'L';

    const formatMoney = (valLakhs) => {
        if (valLakhs === null || valLakhs === undefined) return '—';
        const v = valLakhs / divisor;
        return `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: v % 1 !== 0 ? 1 : 0 })} ${unitLabel}`;
    };

    const growthMultiple =
        firstYear && latestYear && firstYear.revenueLakhs > 0
            ? (latestYear.revenueLakhs / firstYear.revenueLakhs).toFixed(1)
            : null;

    const criticalCount = issues.filter((i) => i.severity === 'critical').length;
    const warningCount = issues.filter((i) => i.severity === 'warning').length;

    const latestShareholders = [...timeline]
        .reverse()
        .find((t) => t.form === 'Annual return' && typeof t.shareholders === 'number');

    const incorporated = timeline.find((t) => t.form === 'Incorporation');

    return (
        <section className="space-y-4">
            {/* Top Story Banner */}
            <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2 max-w-3xl">
                        <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-300 bg-emerald-500/10 border border-emerald-400/20 px-3 py-1 rounded-full">
                            <Building2 className="w-3.5 h-3.5" />
                            1-Minute Company Story
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                            {companyName}
                        </h1>
                        <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                            {incorporated
                                ? `Incorporated on ${incorporated._filedIso} with ₹${(incorporated.capital_inr / 100000).toFixed(1)}L paid-up capital. `
                                : ''}
                            {firstYear && latestYear
                                ? `Revenue grew from ${formatMoney(firstYear.revenueLakhs)} in FY ${firstYear.fy} to ${formatMoney(latestYear.revenueLakhs)} in FY ${latestYear.fy}${growthMultiple ? ` (~${growthMultiple}x)` : ''}, turning early losses into ${formatMoney(latestYear.profitLakhs)} in profit. `
                                : ''}
                            Our audit caught <strong className="text-amber-300">{issues.length} data issue(s)</strong> across {totalRawCount} raw filings
                            {duplicateCount > 0 ? ` (including ${duplicateCount} duplicate removed)` : ''}—highlighted clearly below so you never misread the numbers.
                        </p>
                        {note && (
                            <p className="text-xs text-slate-400 italic pt-1">Note: {note}</p>
                        )}
                    </div>

                    <div className="flex flex-col gap-2 shrink-0 text-xs">
                        <div className="flex items-center gap-2 bg-white/10 px-3 py-2 rounded-lg">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <span>{cleanCount} unique filings analyzed</span>
                        </div>
                        {criticalCount > 0 && (
                            <div className="flex items-center gap-2 bg-amber-500/20 border border-amber-400/30 px-3 py-2 rounded-lg text-amber-200">
                                <AlertTriangle className="w-4 h-4 text-amber-400" />
                                <span>
                  {criticalCount} critical · {warningCount} warnings
                </span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* KPI Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                    <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        Latest Revenue (FY {latestYear?.fy || '—'})
                    </div>
                    <div className="mt-2 text-2xl font-bold text-slate-900">
                        {formatMoney(latestYear?.revenueLakhs)}
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-xs text-emerald-600 font-medium">
                        <TrendingUp className="w-3.5 h-3.5" />
                        {growthMultiple ? `${growthMultiple}x since FY ${firstYear?.fy}` : 'Normalized'}
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                    <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        Latest Profit (FY {latestYear?.fy || '—'})
                    </div>
                    <div className={`mt-2 text-2xl font-bold ${(latestYear?.profitLakhs ?? 0) >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {formatMoney(latestYear?.profitLakhs)}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                        {latestYear?.revenueLakhs
                            ? `${((latestYear.profitLakhs / latestYear.revenueLakhs) * 100).toFixed(1)}% net margin`
                            : 'No margin data'}
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                    <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                        Verified Shareholders
                    </div>
                    <div className="mt-2 text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <Users className="w-5 h-5 text-slate-400" />
                        {latestShareholders ? latestShareholders.shareholders : '—'}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                        {latestShareholders
                            ? `As of FY ${latestShareholders.financial_year} Annual Return`
                            : 'No Annual Return filed'}
                    </div>
                </div>

                <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-xs bg-amber-50/40">
                    <div className="text-xs font-medium text-amber-800 uppercase tracking-wide">
                        Data Issues Flagged
                    </div>
                    <div className="mt-2 text-2xl font-bold text-amber-700">
                        {issues.length}
                    </div>
                    <div className="mt-1 text-xs text-amber-700/80">
                        {criticalCount} critical · {warningCount} warnings
                    </div>
                </div>
            </div>
        </section>
    );
}