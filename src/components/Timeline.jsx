import { useState } from 'react';
import {
    FileText,
    Landmark,
    Users,
    UserMinus,
    UserPlus,
    Building2,
    Coins,
    AlertTriangle,
    History,
} from 'lucide-react';

function getIcon(form) {
    switch (form) {
        case 'Incorporation':
            return Building2;
        case 'Accounts':
            return FileText;
        case 'Annual return':
            return Users;
        case 'Share allotment':
            return Coins;
        case 'Loan registered':
        case 'Loan repaid':
            return Landmark;
        case 'Director left':
            return UserMinus;
        case 'Director joined':
            return UserPlus;
        default:
            return FileText;
    }
}

function describeFiling(item) {
    switch (item.form) {
        case 'Incorporation':
            return `Company incorporated with directors ${item.directors?.join(', ')} and ₹${(item.capital_inr / 100000).toFixed(1)}L paid-up capital.`;
        case 'Accounts':
            return `FY ${item.financial_year} accounts filed — Revenue: ${item.revenue} ${item.unit}, Profit/Loss: ${item.profit} ${item.unit}.`;
        case 'Annual return':
            return `Annual return for FY ${item.financial_year} confirming ${item.shareholders} shareholder(s).`;
        case 'Share allotment':
            return `Allotted ${item.shares?.toLocaleString('en-IN')} shares, raising ₹${(item.raised_inr / 100000).toFixed(1)}L.`;
        case 'Loan registered':
            return `Registered a ₹${(item.amount_inr / 10000000).toFixed(2)} Cr loan from ${item.lender}.`;
        case 'Loan repaid':
            return `Repaid a ₹${(item.amount_inr / 10000000).toFixed(2)} Cr loan to ${item.lender}.`;
        case 'Director left':
            return `${item.name} ceased to be a director.`;
        case 'Director joined':
            return `${item.name} appointed as a director.`;
        default:
            return `${item.form} filing submitted.`;
    }
}

export default function Timeline({ timeline }) {
    const [filter, setFilter] = useState('all');

    const filtered = timeline.filter((item) => {
        if (filter === 'issues') return item._hasAnomaly || item._isSuperseded || item._isSuspectedUnit;
        if (filter === 'accounts') return item.form === 'Accounts';
        if (filter === 'events') return item.form !== 'Accounts' && item.form !== 'Annual return';
        return true;
    });

    return (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold text-slate-900">Chronological Filing Timeline</h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                        Plain-English view of every unique filing sorted by normalized date.
                    </p>
                </div>

                <div className="inline-flex flex-wrap rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs font-medium">
                    {[
                        { id: 'all', label: `All (${timeline.length})` },
                        { id: 'accounts', label: 'Accounts' },
                        { id: 'events', label: 'Key Events' },
                        { id: 'issues', label: 'Flagged Only' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setFilter(tab.id)}
                            className={`px-3 py-1.5 rounded-md transition ${
                                filter === tab.id
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="relative pl-6 border-l-2 border-slate-200 space-y-5">
                {filtered.map((item) => {
                    const Icon = getIcon(item.form);
                    const isWarn = item._hasAnomaly || item._isSuspectedUnit;

                    return (
                        <div key={`${item.id}-${item._originalIndex}`} className="relative">
              <span
                  className={`absolute -left-[33px] top-1 flex items-center justify-center w-6 h-6 rounded-full border-2 border-white shadow-xs ${
                      isWarn
                          ? 'bg-amber-500 text-white'
                          : item._isSuperseded
                              ? 'bg-slate-400 text-white'
                              : 'bg-slate-900 text-white'
                  }`}
              >
                <Icon className="w-3 h-3" />
              </span>

                            <div
                                className={`rounded-xl border p-4 transition ${
                                    isWarn
                                        ? 'bg-amber-50/50 border-amber-200'
                                        : item._isSuperseded
                                            ? 'bg-slate-50 border-slate-200 opacity-75'
                                            : 'bg-white border-slate-200 hover:border-slate-300'
                                }`}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {item.id}
                    </span>
                                        <span className="text-sm font-semibold text-slate-900">{item.form}</span>
                                        {item.note && (
                                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        {item.note}
                      </span>
                                        )}
                                        {item._isSuperseded && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                        <History className="w-3 h-3" /> Superseded
                      </span>
                                        )}
                                        {item._hasAnomaly && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                        <AlertTriangle className="w-3 h-3" /> Date Contradiction
                      </span>
                                        )}
                                        {item._isSuspectedUnit && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                        <AlertTriangle className="w-3 h-3" /> Suspected Unit Error
                      </span>
                                        )}
                                    </div>

                                    <div className="text-xs text-slate-500 font-medium">
                                        Filed: {item._filedIso || 'Unknown'}
                                        {item._dateFormat === 'dmy' && (
                                            <span className="ml-1 text-[10px] text-amber-700">(was {item._rawDate})</span>
                                        )}
                                    </div>
                                </div>

                                <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                                    {describeFiling(item)}
                                </p>
                            </div>
                        </div>
                    );
                })}

                {filtered.length === 0 && (
                    <div className="text-sm text-slate-500 py-4">No filings match this filter.</div>
                )}
            </div>
        </section>
    );
}