import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  GitBranch,
  LayoutDashboard,
  Menu,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { AnalysisDatasetState, NOTEBOOK_BASELINE_DATA } from './data/youtubeAnalysisData';
import { SAMPLE_VIDEOS_500 } from './data/sampleVideos500';
import { analyzeUploadedCsv } from './utils/csvAnalyzer';
import { OverviewView } from './components/OverviewView';
import { DistributionsView } from './components/DistributionsView';
import { CorrelationView } from './components/CorrelationView';
import { PredictorView, ScenarioDraft } from './components/PredictorView';

type TabKey = 'predictor' | 'overview' | 'distributions' | 'correlation';

const NAV_ITEMS: Array<{ key: TabKey; label: string; icon: React.FC<{ className?: string }> }> = [
  { key: 'predictor', label: 'Predictor & Scenarios', icon: SlidersHorizontal },
  { key: 'overview', label: 'Overview & Video Explorer', icon: LayoutDashboard },
  { key: 'distributions', label: 'Distributions & Features', icon: BarChart3 },
  { key: 'correlation', label: 'Correlation & VIF', icon: GitBranch },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('predictor');
  const [dataset, setDataset] = useState<AnalysisDatasetState>(NOTEBOOK_BASELINE_DATA);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isParsingCsv, setIsParsingCsv] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [importedScenario, setImportedScenario] = useState<ScenarioDraft | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeNavLabel =
    NAV_ITEMS.find((n) => n.key === activeTab)?.label ?? 'Predictor & Scenarios';

  const trainingRecords = useMemo(() => {
    if (dataset.isCustomCsv) {
      return dataset.sampleRecords;
    }
    return SAMPLE_VIDEOS_500;
  }, [dataset]);

  const explorerRecords = useMemo(() => {
    if (dataset.isCustomCsv) {
      return dataset.sampleRecords;
    }
    const removedExamples = NOTEBOOK_BASELINE_DATA.sampleRecords.filter(
      (r) => r.video_error_or_removed
    );
    return [...SAMPLE_VIDEOS_500, ...removedExamples];
  }, [dataset]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvError(null);
    setIsParsingCsv(true);
    try {
      const analyzed = await analyzeUploadedCsv(file);
      setDataset(analyzed);
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Unable to parse CSV file.');
    } finally {
      setIsParsingCsv(false);
      e.target.value = '';
    }
  };

  const handleResetBaseline = () => {
    setCsvError(null);
    setDataset(NOTEBOOK_BASELINE_DATA);
  };

  const handleTestInPredictor = (draft: ScenarioDraft) => {
    setImportedScenario(draft);
    setActiveTab('predictor');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200 print:hidden">
        <div className="px-6 py-5 border-b border-slate-200">
          <div className="text-base font-bold tracking-tight text-slate-900 font-display whitespace-nowrap">
            YT Trends Canada
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Creator Strategy &amp; Random Forest Lab
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1.5">
          <div className="font-medium text-slate-700">Active Data Source</div>
          <div className="truncate" title={dataset.sourceLabel}>
            {dataset.sourceLabel}
          </div>
          <div className="font-mono tabular-nums text-[11px] text-slate-400">
            {trainingRecords.length.toLocaleString()} live RF rows ·{' '}
            {dataset.cleanedRowCount.toLocaleString()} stats
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-base font-bold text-slate-900 font-display">
                YT Trends Canada
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 md:pl-64 print:pl-0 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 print:static">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md print:hidden"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                Trending YouTube Videos
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">{activeNavLabel}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 print:hidden">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
            />
            {dataset.isCustomCsv ? (
              <button
                type="button"
                onClick={handleResetBaseline}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to Baseline
              </button>
            ) : (
              <button
                type="button"
                disabled={isParsingCsv}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                {isParsingCsv ? 'Analyzing CSV...' : 'Load CAvideos.csv'}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1280px] w-full mx-auto">
          {csvError && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-800 rounded-md px-4 py-3 text-xs flex items-center justify-between gap-4">
              <span>{csvError}</span>
              <button
                type="button"
                onClick={() => setCsvError(null)}
                className="text-red-700 hover:text-red-900 font-medium whitespace-nowrap shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'predictor' && (
            <PredictorView
              data={dataset}
              trainingRecords={trainingRecords}
              importedScenario={importedScenario}
              onClearImportedScenario={() => setImportedScenario(null)}
            />
          )}
          {activeTab === 'overview' && (
            <OverviewView
              data={dataset}
              explorerRecords={explorerRecords}
              onTestInPredictor={handleTestInPredictor}
            />
          )}
          {activeTab === 'distributions' && <DistributionsView data={dataset} />}
          {activeTab === 'correlation' && <CorrelationView data={dataset} />}
        </main>
      </div>
    </div>
  );
}

export default App;
