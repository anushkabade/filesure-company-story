import { useState } from 'react';
import { Upload, RotateCcw, Code2, ChevronDown, ChevronUp } from 'lucide-react';
import { TARANGINI_FILINGS, generateLargeTestDataset } from '../data/sampleFilings';

export default function JsonTester({ rawJson, onApplyJson }) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState(rawJson);

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const content = String(ev.target?.result || '');
            setDraft(content);
            onApplyJson(content);
        };
        reader.readAsText(file);
    };

    const applyPreset = (value) => {
        setDraft(value);
        onApplyJson(value);
    };

    return (
        <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <button
                onClick={() => setOpen((o) => !o)}
                className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition"
            >
                <div className="flex items-center gap-2.5">
                    <Code2 className="w-5 h-5 text-slate-600" />
                    <div>
                        <div className="text-sm font-bold text-slate-900">
                            Test Custom JSON & Edge Cases
                        </div>
                        <div className="text-xs text-slate-500">
                            Upload any filings .json file or test Empty, Broken JSON, and 600-filing Stress Inputs.
                        </div>
                    </div>
                </div>
                {open ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                )}
            </button>

            {open && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-4">
                    <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer hover:bg-slate-800">
                            <Upload className="w-3.5 h-3.5" />
                            Upload .json
                            <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
                        </label>

                        <button
                            onClick={() => applyPreset(JSON.stringify(TARANGINI_FILINGS, null, 2))}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reset Default
                        </button>

                        <button
                            onClick={() => applyPreset('')}
                            className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-medium text-rose-700 hover:bg-rose-100"
                        >
                            Test Empty
                        </button>

                        <button
                            onClick={() => applyPreset('{ "company": "Broken Inc", "filings": [ { invalid json ')}
                            className="px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-xs font-medium text-amber-800 hover:bg-amber-100"
                        >
                            Test Malformed JSON
                        </button>

                        <button
                            onClick={() => applyPreset(generateLargeTestDataset())}
                            className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-xs font-medium text-blue-700 hover:bg-blue-100"
                        >
                            Test 600 Filings (Large)
                        </button>
                    </div>

                    <textarea
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        rows={8}
                        placeholder="Paste filings JSON here..."
                        className="w-full font-mono text-xs bg-slate-950 text-slate-100 rounded-xl p-4 border border-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />

                    <div className="flex justify-end">
                        <button
                            onClick={() => onApplyJson(draft)}
                            className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition"
                        >
                            Analyze JSON
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}