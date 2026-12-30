import { AlertTriangle, Info, ShieldAlert, CheckCircle2 } from 'lucide-react';

export default function DataQualityPanel({ issues }) {
    if (!issues || issues.length === 0) {
        return (
            <section className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                    <h2 className="text-base font-bold text-emerald-900">Clean Dataset</h2>
                    <p className="text-sm text-emerald-800">
                        No duplicates, unit mismatches, date contradictions, or missing years detected.
                    </p>
                </div>
            </section>
        );
    }

    const badgeStyle = (severity) => {
        if (severity === 'critical') return 'bg-rose-100 text-rose-800 border-rose-200';
        if (severity === 'warning') return 'bg-amber-100 text-amber-900 border-amber-200';
        return 'bg-blue-50 text-blue-800 border-blue-200';
    };

    const IconFor = (severity) => {
        if (severity === 'critical') return ShieldAlert;
        if (severity === 'warning') return AlertTriangle;
        return Info;
    };

    return (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div>
                <h2 className="text-lg font-bold text-slate-900">
                    Data Quality Audit ({issues.length} Issues Found)
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                    Every hidden problem detected in the raw JSON and exactly how this page handled it—never silently dropping or rewriting numbers.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {issues.map((issue) => {
                    const Icon = IconFor(issue.severity);
                    return (
                        <div
                            key={issue.id}
                            className="rounded-xl border border-slate-200 p-4 flex flex-col gap-2.5 bg-slate-50/40"
                        >
                            <div className="flex items-start justify-between gap-2">
                <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full border ${badgeStyle(
                        issue.severity
                    )}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                    {issue.category}
                </span>
                                <span className="text-[11px] font-mono text-slate-400 text-right">
                  {issue.records.join(', ')}
                </span>
                            </div>

                            <h3 className="text-sm font-bold text-slate-900">{issue.title}</h3>
                            <p className="text-xs text-slate-600 leading-relaxed">{issue.description}</p>

                            <div className="mt-auto pt-2 border-t border-slate-200/70 text-xs text-slate-700">
                                <span className="font-semibold text-emerald-700">How we handled it: </span>
                                {issue.handling}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}