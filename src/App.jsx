import { useMemo, useState } from 'react';
import { FileCheck2, AlertCircle } from 'lucide-react';
import { TARANGINI_FILINGS } from './data/sampleFilings';
import { processFilings } from './utils/processFilings';
import ExecutiveSummary from './components/ExecutiveSummary';
import FinancialChart from './components/FinancialChart';
import Timeline from './components/Timeline';
import DataQualityPanel from './components/DataQualityPanel';
import JsonTester from './components/JsonTester';

export default function App() {
  const [rawJson, setRawJson] = useState(() =>
      JSON.stringify(TARANGINI_FILINGS, null, 2)
  );
  const [unit, setUnit] = useState('lakhs');
  const [adjustSuspectedError, setAdjustSuspectedError] = useState(false);

  const result = useMemo(() => processFilings(rawJson), [rawJson]);

  return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        {/* Header */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <FileCheck2 className="w-5 h-5 text-emerald-600" />
              <span>FileSure</span>
              <span className="text-slate-300 font-normal">|</span>
              <span className="text-sm font-medium text-slate-600">Company Story</span>
            </div>
            <span className="text-xs text-slate-400 hidden sm:inline">
            Automated MCA Filing Audit & Narrative
          </span>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          <JsonTester rawJson={rawJson} onApplyJson={setRawJson} />

          {!result.ok ? (
              <div className="bg-white border border-rose-200 rounded-2xl p-6 sm:p-8 flex items-start gap-4 shadow-xs">
                <AlertCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-rose-800">
                    Could not generate company story ({result.errorType})
                  </h2>
                  <p className="text-sm text-slate-600">{result.errorMessage}</p>
                  <button
                      onClick={() => setRawJson(JSON.stringify(TARANGINI_FILINGS, null, 2))}
                      className="mt-3 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
                  >
                    Restore Tarangini Packaging Sample
                  </button>
                </div>
              </div>
          ) : (
              <>
                <ExecutiveSummary data={result} unit={unit} />
                <FinancialChart
                    financials={result.financials}
                    unit={unit}
                    onUnitChange={setUnit}
                    adjustSuspectedError={adjustSuspectedError}
                    onToggleAdjust={() => setAdjustSuspectedError((v) => !v)}
                />
                <DataQualityPanel issues={result.issues} />
                <Timeline timeline={result.timeline} />
              </>
          )}
        </main>

        <footer className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-center text-xs text-slate-400">
          Built as a take-home demonstration for FileSure (filesure.in). All company figures are fictional.
        </footer>
      </div>
  );
}