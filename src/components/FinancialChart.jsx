import {
    ResponsiveContainer,
    ComposedChart,
    Bar,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from 'recharts';
import { AlertCircle } from 'lucide-react';

export default function FinancialChart({
                                           financials,
                                           unit,
                                           onUnitChange,
                                           adjustSuspectedError,
                                           onToggleAdjust,
                                       }) {
    const hasSuspectedError = financials.some((f) => f.suspectedUnitError);
    const divisor = unit === 'crores' ? 100 : 1;
    const unitLabel = unit === 'crores' ? '₹ Cr' : '₹ L';

    const chartData = financials.map((f) => {
        if (f.missing) {
            return {
                fy: `${f.fy}\n(Missing)`,
                rawFy: f.fy,
                revenue: null,
                profit: null,
                missing: true,
            };
        }

        const revLakhs = adjustSuspectedError ? f.adjustedRevenueLakhs : f.revenueLakhs;
        const profLakhs = adjustSuspectedError ? f.adjustedProfitLakhs : f.profitLakhs;

        return {
            fy: f.suspectedUnitError ? `${f.fy}*` : f.fy,
            rawFy: f.fy,
            revenue: Number((revLakhs / divisor).toFixed(2)),
            profit: Number((profLakhs / divisor).toFixed(2)),
            missing: false,
            suspectedUnitError: f.suspectedUnitError,
            originalUnit: f.originalUnit,
            originalRevenue: f.originalRevenue,
            originalProfit: f.originalProfit,
            note: f.note,
        };
    });

    const CustomTooltip = ({ active, payload }) => {
        if (!active || !payload || !payload.length) return null;
        const row = payload[0].payload;

        if (row.missing) {
            return (
                <div className="bg-white border border-rose-200 rounded-lg p-3 shadow-lg text-xs">
                    <div className="font-semibold text-rose-700">FY {row.rawFy} — No Accounts Filed</div>
                    <p className="text-slate-600 mt-1">Explicit gap shown so growth is not overstated.</p>
                </div>
            );
        }

        return (
            <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-lg text-xs space-y-1">
                <div className="font-semibold text-slate-900 flex items-center gap-2">
                    FY {row.rawFy}
                    {row.note && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px]">
              {row.note}
            </span>
                    )}
                </div>
                <div className="text-slate-700">
                    Revenue: <strong>{unitLabel} {row.revenue?.toLocaleString('en-IN')}</strong>
                </div>
                <div className="text-slate-700">
                    Profit:{' '}
                    <strong className={row.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                        {unitLabel} {row.profit?.toLocaleString('en-IN')}
                    </strong>
                </div>
                <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                    Source unit: {row.originalUnit} ({row.originalRevenue} rev / {row.originalProfit} profit)
                </div>
                {row.suspectedUnitError && (
                    <div className="text-[11px] text-amber-700 font-medium pt-0.5">
                        * {adjustSuspectedError ? 'Showing adjusted crores value' : 'Suspected unit mislabel (lakhs vs crores)'}
                    </div>
                )}
            </div>
        );
    };

    return (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-lg font-bold text-slate-900">Revenue & Profit Trend</h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                        All mixed units (rupees, lakhs, crores) normalized into {unit === 'crores' ? '₹ Crores' : '₹ Lakhs'}. Missing years remain blank.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Unit switcher */}
                    <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs font-medium">
                        <button
                            onClick={() => onUnitChange('lakhs')}
                            className={`px-3 py-1.5 rounded-md transition ${
                                unit === 'lakhs'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            ₹ Lakhs
                        </button>
                        <button
                            onClick={() => onUnitChange('crores')}
                            className={`px-3 py-1.5 rounded-md transition ${
                                unit === 'crores'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            ₹ Crores
                        </button>
                    </div>

                    {/* Suspected Unit Error Toggle */}
                    {hasSuspectedError && (
                        <button
                            onClick={onToggleAdjust}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                                adjustSuspectedError
                                    ? 'bg-amber-100 border-amber-300 text-amber-900'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                        >
                            {adjustSuspectedError
                                ? 'Viewing: Adjusted (Crores)'
                                : 'Viewing: As Reported'}
                        </button>
                    )}
                </div>
            </div>

            {hasSuspectedError && (
                <div className="flex items-start gap-2.5 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-3">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p>
                        <strong>FY 2023-24*</strong> is labeled in <em>lakhs</em> (8.91 L revenue), which would mean a sudden ~98.6% drop followed by a 126x jump.{' '}
                        {adjustSuspectedError
                            ? 'Currently showing the adjusted equivalent assuming it was meant to be crores (₹8.91 Cr = ₹891 L).'
                            : 'Currently showing the exact reported figure. Click "Viewing: As Reported" above to compare with the adjusted crores view.'}
                    </p>
                </div>
            )}

            <div className="h-72 sm:h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis
                            dataKey="fy"
                            tick={{ fontSize: 11, fill: '#475569' }}
                            axisLine={{ stroke: '#cbd5e1' }}
                            tickLine={false}
                        />
                        <YAxis
                            tick={{ fontSize: 11, fill: '#475569' }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(v) => `${v}`}
                            width={48}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar
                            dataKey="revenue"
                            name={`Revenue (${unitLabel})`}
                            fill="#0f172a"
                            radius={[6, 6, 0, 0]}
                            maxBarSize={44}
                        />
                        <Line
                            type="monotone"
                            dataKey="profit"
                            name={`Profit (${unitLabel})`}
                            stroke="#10b981"
                            strokeWidth={3}
                            dot={{ r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }}
                            connectNulls={false}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500 pt-1">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-slate-900 inline-block" />
          Revenue ({unitLabel})
        </span>
                <span className="flex items-center gap-1.5">
          <span className="w-3 h-1 rounded-full bg-emerald-500 inline-block" />
          Profit / Loss ({unitLabel})
        </span>
                <span className="text-slate-400">
          Gap at FY 2020-21 = no Accounts filing submitted
        </span>
            </div>
        </section>
    );
}