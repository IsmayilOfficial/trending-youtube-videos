import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import { AnalysisDatasetState } from '../data/youtubeAnalysisData';

interface CorrelationViewProps {
  data: AnalysisDatasetState;
}

function getHeatmapCellStyle(val: number): { bg: string; text: string } {
  if (val >= 0.99) return { bg: 'bg-slate-900', text: 'text-white' };
  if (val >= 0.75) return { bg: 'bg-blue-700', text: 'text-white' };
  if (val >= 0.5) return { bg: 'bg-blue-500', text: 'text-white' };
  if (val >= 0.2) return { bg: 'bg-blue-200', text: 'text-slate-900' };
  if (val >= 0) return { bg: 'bg-slate-100', text: 'text-slate-900' };
  return { bg: 'bg-slate-200', text: 'text-slate-900' };
}

export const CorrelationView: React.FC<CorrelationViewProps> = ({ data }) => {
  const [selectedPair, setSelectedPair] = useState<{ row: number; col: number }>({
    row: 1,
    col: 2,
  });

  const vars = data.correlationVariables;
  const selectedR =
    data.correlationMatrix[selectedPair.row]?.[selectedPair.col] ?? 0;

  return (
    <div className="space-y-8">
      {/* Heatmap + VIF Diagnostics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Pearson Correlation Matrix
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any cell to inspect pairwise correlation between raw numerical variables
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-700">
              {vars[selectedPair.row]} × {vars[selectedPair.col]}: r = {selectedR.toFixed(2)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr>
                  <th className="p-2 text-left text-slate-500 font-medium">Variable</th>
                  {vars.map((v) => (
                    <th key={v} className="p-2 text-center font-mono text-slate-700 font-medium">
                      {v}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {vars.map((rowVar, rIdx) => (
                  <tr key={rowVar}>
                    <td className="p-2 font-mono text-slate-700 font-medium whitespace-nowrap">
                      {rowVar}
                    </td>
                    {vars.map((colVar, cIdx) => {
                      const val = data.correlationMatrix[rIdx]?.[cIdx] ?? 0;
                      const style = getHeatmapCellStyle(val);
                      const isSelected =
                        selectedPair.row === rIdx && selectedPair.col === cIdx;
                      return (
                        <td key={colVar} className="p-1">
                          <button
                            type="button"
                            onClick={() => setSelectedPair({ row: rIdx, col: cIdx })}
                            className={`w-full py-3 px-2 rounded font-mono tabular-nums text-center transition-transform ${
                              style.bg
                            } ${style.text} ${
                              isSelected ? 'ring-2 ring-red-600 ring-offset-1' : 'hover:opacity-90'
                            }`}
                          >
                            {val.toFixed(2)}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-600 mt-4">
            Views, likes, dislikes, and comment count exhibit strong positive collinearity (up to r = 0.84 between likes and comments).
          </p>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Variance Inflation Factors (VIF)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Multicollinearity check motivating non-parametric Random Forest &amp; ratio engineering
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2 pr-3">Variable</th>
                  <th className="py-2 px-2 text-right">VIF</th>
                  <th className="py-2 pl-3">Diagnostic</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {data.vifScores.map((item) => (
                  <tr key={item.variable} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-mono font-medium text-slate-900">
                      {item.variable}
                    </td>
                    <td
                      className={`py-2.5 px-2 text-right font-mono tabular-nums font-semibold ${
                        item.vif >= 5 ? 'text-amber-600' : 'text-slate-900'
                      }`}
                    >
                      {item.vif.toFixed(2)}
                    </td>
                    <td className="py-2.5 pl-3 text-slate-600">{item.interpretation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Correlation to Target days_trending */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Feature Correlations with Target (days_trending)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pearson correlation across the engineered 23-column modeling dataframe
            </p>
          </div>
          <span className="text-xs text-slate-500">Positive vs. negative linear association</span>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.targetCorrelations}
              layout="vertical"
              margin={{ top: 4, right: 28, left: 20, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis
                type="number"
                domain={[-0.3, 0.5]}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(v: number) => v.toFixed(2)}
              />
              <YAxis
                type="category"
                dataKey="feature"
                width={205}
                tick={{ fontSize: 11, fill: '#334155' }}
              />
              <ReferenceLine x={0} stroke="#94a3b8" />
              <Tooltip
                formatter={(value) => [Number(value).toFixed(4), 'Pearson r']}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="corr" radius={[0, 3, 3, 0]}>
                {data.targetCorrelations.map((entry) => (
                  <Cell
                    key={entry.feature}
                    fill={entry.corr >= 0 ? '#0f172a' : '#dc2626'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
