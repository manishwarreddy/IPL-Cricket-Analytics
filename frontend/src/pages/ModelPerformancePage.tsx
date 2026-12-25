import {
  AlertTriangle,
  BarChart3,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Gauge,
  Info,
  Target,
  XCircle,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartCard } from '../components/common/ChartCard'
import { KpiCard } from '../components/common/KpiCard'
import { ErrorState, OverviewLoadingSkeleton } from '../components/common/StateFeedback'
import { fetchModelPerformance, fetchModelPredictions } from '../services/api'
import type {
  ModelPerformanceResponse,
  ModelPredictionsResponse,
} from '../types/modelPerformance'

const TOOLTIP_STYLE = {
  backgroundColor: '#070d1a',
  border: '1px solid #1e293b',
  borderRadius: '0.5rem',
  color: '#f8fafc',
  fontSize: '12px',
}

const AXIS_TICK = { fill: '#94a3b8', fontSize: 11 }
const GRID_STROKE = '#1e293b'

export function ModelPerformancePage() {
  const [perf, setPerf] = useState<ModelPerformanceResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const [predStatus, setPredStatus] = useState<'all' | 'correct' | 'incorrect'>('all')
  const [predPage, setPredPage] = useState<number>(1)
  const [predData, setPredData] = useState<ModelPredictionsResponse | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchModelPerformance(controller.signal)
      .then((res) => {
        setPerf(res)
        setError(null)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Failed to load model performance')
      })
    return () => controller.abort()
  }, [reloadTick])

  useEffect(() => {
    const controller = new AbortController()
    fetchModelPredictions({ status: predStatus, page: predPage, pageSize: 15 }, controller.signal)
      .then((res) => setPredData(res))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
      })
    return () => controller.abort()
  }, [predStatus, predPage])

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => {
          setError(null)
          setReloadTick((t) => t + 1)
        }}
      />
    )
  }

  if (!perf) {
    return <OverviewLoadingSkeleton label="Loading model performance evaluation" />
  }

  const { baseline, confusion_matrix: cm, error_analysis: ea } = perf

  const accuracyWithBaseline = [
    ...perf.model_comparison.map((m) => ({
      name: m.model.replace('Logistic Regression', 'LogReg').replace('Random Forest', 'RF'),
      fullName: m.model,
      accuracy: m.accuracy,
      fill: m.is_selected ? '#06b6d4' : '#334155',
    })),
  ]

  const metricsComparison = perf.model_comparison.map((m) => ({
    name: m.model.replace('Logistic Regression', 'LogReg').replace('Random Forest', 'RF'),
    fullName: m.model,
    precision: m.precision,
    recall: m.recall,
    f1_score: m.f1_score,
  }))

  const baselineBars = [
    {
      name: 'Training-Majority Dummy',
      accuracy: baseline.dummy_baseline_accuracy_pct,
      fill: '#64748b',
    },
    {
      name: 'Gradient Boosting (Deployed)',
      accuracy: perf.accuracy,
      fill: '#06b6d4',
    },
    {
      name: 'Test Majority Class Prop.',
      accuracy: baseline.test_majority_proportion_pct,
      fill: '#f59e0b',
    },
  ]

  return (
    <div className="space-y-5">
      {/* Honest Evaluation Notice */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/8 px-4 py-3 text-xs text-slate-200"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p>
          <strong className="text-amber-200">Limited Predictive Performance:</strong>{' '}
          The deployed <strong>{perf.model_name}</strong> achieves{' '}
          <strong>{perf.accuracy.toFixed(2)}%</strong> accuracy on the chronological test set ({perf.testing_matches} matches), which is{' '}
          <strong>+{baseline.gradient_boosting_vs_dummy_pp.toFixed(2)} pp</strong> above the valid training-majority DummyClassifier baseline ({baseline.dummy_baseline_accuracy_pct.toFixed(2)}%), yet below the test-set majority class proportion ({baseline.test_majority_proportion_pct.toFixed(2)}%). Pre-match T20 cricket retains substantial irreducible randomness.
        </p>
      </div>

      {/* KPI Row */}
      <section aria-label="Model Evaluation KPIs" className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          title="Selected Model"
          value="Grad. Boosting"
          subtitle={perf.prediction_timing}
          accent="cyan"
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <KpiCard
          title="Test Accuracy"
          value={`${perf.accuracy.toFixed(2)}%`}
          subtitle={`${ea.correct_count}/${ea.total_predictions} correct`}
          accent="amber"
          icon={<Target className="h-4 w-4" />}
        />
        <KpiCard
          title="Precision (T1)"
          value={`${perf.precision.toFixed(2)}%`}
          subtitle="Class 1: Team 1 Win"
          accent="teal"
          icon={<Gauge className="h-4 w-4" />}
        />
        <KpiCard
          title="Recall (T1)"
          value={`${perf.recall.toFixed(2)}%`}
          subtitle="Class 1: Team 1 Win"
          accent="cyan"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KpiCard
          title="F1 Score (T1)"
          value={`${perf.f1_score.toFixed(2)}%`}
          subtitle="Harmonic mean P/R"
          accent="teal"
          icon={<Gauge className="h-4 w-4" />}
        />
        <KpiCard
          title="Chronological Split"
          value={`${perf.training_matches} / ${perf.testing_matches}`}
          subtitle="Train (2008–23) / Test (2023–26)"
          accent="cyan"
          icon={<CalendarRange className="h-4 w-4" />}
        />
      </section>

      {/* Split Bar */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Database className="h-4 w-4 text-cyan-400" />
            Chronological Train / Test Split (1,218 decided IPL matches)
          </span>
          <span className="text-slate-400">
            Train: {perf.training_start} to {perf.training_end} ({perf.training_matches}) · Test: {perf.testing_start} to {perf.testing_end} ({perf.testing_matches})
          </span>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
          <div className="bg-cyan-500" style={{ width: `${(perf.training_matches / (perf.training_matches + perf.testing_matches)) * 100}%` }} title="Training set (80%)" />
          <div className="bg-teal-400" style={{ width: `${(perf.testing_matches / (perf.training_matches + perf.testing_matches)) * 100}%` }} title="Test set (20%)" />
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-cyan-500" />
            Training: {perf.training_matches} matches (79.97% · T1 win rate {baseline.training_majority_pct.toFixed(2)}%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-teal-400" />
            Testing: {perf.testing_matches} matches (20.03% · T1 win rate {((ea.team1_actual_wins / ea.total_predictions) * 100).toFixed(2)}%)
          </span>
        </div>
      </div>

      {/* Charts Grid 1: Model Accuracy & P/R/F1 */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Model Accuracy Comparison"
          subtitle="All 5 evaluated models from model_comparison.csv vs training-majority baseline"
          badge="Accuracy %"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={accuracyWithBaseline} margin={{ top: 12, right: 16, left: -12, bottom: 26 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} angle={-18} textAnchor="end" interval={0} />
                <YAxis tick={AXIS_TICK} domain={[35, 60]} unit="%" />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelFormatter={(_l, p) => p?.[0]?.payload?.fullName ?? ''}
                  formatter={(v) => [`${Number(v).toFixed(2)}%`, 'Accuracy']}
                />
                <ReferenceLine
                  y={baseline.dummy_baseline_accuracy_pct}
                  stroke="#f59e0b"
                  strokeDasharray="4 4"
                  label={{ value: `Dummy ${baseline.dummy_baseline_accuracy_pct}%`, fill: '#f59e0b', fontSize: 10, position: 'insideTopRight' }}
                />
                <Bar dataKey="accuracy" name="Test Accuracy" radius={[3, 3, 0, 0]}>
                  {accuracyWithBaseline.map((item) => (
                    <Cell key={item.name} fill={item.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Precision, Recall & F1 Comparison"
          subtitle="Positive-class (Team 1 Win) classification metrics across candidate models"
          badge="Metrics %"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metricsComparison} margin={{ top: 12, right: 12, left: -12, bottom: 26 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} angle={-18} textAnchor="end" interval={0} />
                <YAxis tick={AXIS_TICK} domain={[0, 70]} unit="%" />
                <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={(_l, p) => p?.[0]?.payload?.fullName ?? ''} />
                <Legend verticalAlign="top" height={26} wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="precision" name="Precision" fill="#06b6d4" radius={[2, 2, 0, 0]} />
                <Bar dataKey="recall" name="Recall" fill="#10b981" radius={[2, 2, 0, 0]} />
                <Bar dataKey="f1_score" name="F1 Score" fill="#f59e0b" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Baseline Distinction + Confusion Matrix + Classification Report */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Baseline Comparison */}
        <ChartCard
          title="Baseline vs Deployed Model"
          subtitle="Distinguishes valid train-majority baseline from test-set majority proportion"
          badge="Baseline"
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={baselineBars} layout="vertical" margin={{ top: 4, right: 22, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" domain={[0, 65]} unit="%" tick={AXIS_TICK} />
                <YAxis type="category" dataKey="name" width={145} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${Number(v).toFixed(2)}%`, 'Accuracy / Share']} />
                <Bar dataKey="accuracy" radius={[0, 3, 3, 0]} maxBarSize={32}>
                  {baselineBars.map((b) => (
                    <Cell key={b.name} fill={b.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Train majority was <strong className="text-slate-200">{baseline.training_majority_label}</strong> ({baseline.training_majority_pct}%), which only won <strong className="text-slate-200">{baseline.dummy_baseline_accuracy_pct}%</strong> in the test period due to distribution shift toward Team 2 wins ({baseline.test_majority_proportion_pct}%).
          </p>
        </ChartCard>

        {/* Confusion Matrix */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Confusion Matrix</h3>
              <p className="text-xs text-slate-400">Verified from test_predictions.csv (n=244)</p>
            </div>
            <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-cyan-300">
              2×2 Counts
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div />
            <div className="text-[11px] font-medium text-slate-400 pb-1">Pred: T2 Win (0)</div>
            <div className="text-[11px] font-medium text-slate-400 pb-1">Pred: T1 Win (1)</div>

            <div className="flex items-center justify-end pr-1 text-[11px] font-medium text-slate-400">
              Actual: T2 (0)
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/12 p-3">
              <p className="text-lg font-bold text-emerald-300 tabular-nums">{cm.tn}</p>
              <p className="text-[10px] text-emerald-200/80">True Negative</p>
            </div>
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3">
              <p className="text-lg font-bold text-red-300 tabular-nums">{cm.fp}</p>
              <p className="text-[10px] text-red-200/80">False Positive</p>
            </div>

            <div className="flex items-center justify-end pr-1 text-[11px] font-medium text-slate-400">
              Actual: T1 (1)
            </div>
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3">
              <p className="text-lg font-bold text-red-300 tabular-nums">{cm.fn}</p>
              <p className="text-[10px] text-red-200/80">False Negative</p>
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/12 p-3">
              <p className="text-lg font-bold text-emerald-300 tabular-nums">{cm.tp}</p>
              <p className="text-[10px] text-emerald-200/80">True Positive</p>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-slate-400">
            Correct: <strong className="text-emerald-400">{ea.correct_count}</strong> ({ea.accuracy_pct.toFixed(2)}%) · Incorrect: <strong className="text-red-400">{ea.incorrect_count}</strong> ({(100 - ea.accuracy_pct).toFixed(2)}%).
          </p>
        </div>

        {/* Classification Report */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-white">Classification Report by Class</h3>
            <p className="text-xs text-slate-400">Precision, recall, F1 score, and support</p>
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
            <table className="w-full text-xs">
              <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                <tr>
                  <th className="px-2.5 py-2 text-left font-medium">Class</th>
                  <th className="px-2 py-2 text-right font-medium">Prec.</th>
                  <th className="px-2 py-2 text-right font-medium">Recall</th>
                  <th className="px-2 py-2 text-right font-medium">F1</th>
                  <th className="px-2 py-2 text-right font-medium">Supp.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {perf.classification_report.map((row) => (
                  <tr key={row.label} className={row.label.includes('avg') ? 'bg-slate-900/50 text-slate-200 font-medium' : ''}>
                    <td className="px-2.5 py-2">{row.label}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.precision.toFixed(1)}%</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.recall.toFixed(1)}%</td>
                    <td className="px-2 py-2 text-right tabular-nums text-cyan-300">{row.f1_score.toFixed(1)}%</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.support}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Actual vs Predicted & Probability Distribution */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Actual vs Predicted Outcomes"
          subtitle="The model over-predicts Team 1 Wins (147 vs 111 actual)"
          badge="Calibration"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perf.outcome_distribution} margin={{ top: 10, right: 16, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="category" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="actual" name="Actual Count" fill="#06b6d4" radius={[3, 3, 0, 0]} maxBarSize={64} />
                <Bar dataKey="predicted" name="Predicted Count" fill="#f59e0b" radius={[3, 3, 0, 0]} maxBarSize={64} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Prediction Probability Distribution (Team 1 Win)"
          subtitle="Stacked correct vs incorrect counts by model probability bucket"
          badge="Recomputed Proba"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perf.probability_distribution} margin={{ top: 10, right: 16, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="bucket" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="correct" name="Correct" stackId="p" fill="#10b981" />
                <Bar dataKey="incorrect" name="Incorrect" stackId="p" fill="#ef4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">{ea.probabilities_source}</p>
        </ChartCard>
      </div>

      {/* Confidence Bands & High-Confidence Errors */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4 xl:col-span-2">
          <h3 className="text-sm font-semibold text-white">Confidence vs Correctness</h3>
          <p className="mb-3 text-xs text-slate-400">Accuracy across predicted-class probability bands</p>
          <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
            <table className="w-full text-xs">
              <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                <tr>
                  <th className="px-2.5 py-2 text-left">Confidence Band</th>
                  <th className="px-2 py-2 text-right">Total</th>
                  <th className="px-2 py-2 text-right">Correct</th>
                  <th className="px-2 py-2 text-right">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {ea.confidence_bands.map((b) => (
                  <tr key={b.band}>
                    <td className="px-2.5 py-2">{b.band}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{b.total}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-emerald-400">{b.correct}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-cyan-300">{b.accuracy_pct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4 xl:col-span-3">
          <h3 className="text-sm font-semibold text-white">Top High-Confidence Incorrect Predictions</h3>
          <p className="mb-3 text-xs text-slate-400">Errors where the model assigned the highest probability to the wrong side</p>
          <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                <tr>
                  <th className="px-2.5 py-2">Date</th>
                  <th className="px-2.5 py-2">Matchup</th>
                  <th className="px-2.5 py-2">Actual</th>
                  <th className="px-2.5 py-2">Predicted</th>
                  <th className="px-2.5 py-2 text-right">Pred. Conf.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {ea.high_confidence_errors.slice(0, 6).map((err) => (
                  <tr key={err.match_id}>
                    <td className="px-2.5 py-2 tabular-nums text-slate-400">{err.start_date}</td>
                    <td className="px-2.5 py-2 font-medium text-slate-100">
                      {err.team1} vs {err.team2}
                    </td>
                    <td className="px-2.5 py-2 text-emerald-400">
                      {err.team1_win === 1 ? 'T1 Win' : 'T2 Win'}
                    </td>
                    <td className="px-2.5 py-2 text-red-400">
                      {err.predicted_team1_win === 1 ? 'T1 Win' : 'T2 Win'}
                    </td>
                    <td className="px-2.5 py-2 text-right font-semibold text-amber-300 tabular-nums">
                      {err.prob_predicted_class.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Methodology & Feature Explanation */}
      <section className="grid grid-cols-1 gap-5 rounded-xl border border-slate-800/90 bg-[#0b1324] p-5 lg:grid-cols-2">
        <div className="space-y-3 text-xs text-slate-300">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Info className="h-4 w-4 text-cyan-400" />
            Evaluation Methodology &amp; Limitations
          </h3>
          <p className="leading-relaxed">
            <strong className="text-white">Why Chronological Splitting:</strong> Sports data is time-ordered. A random train/test split allows future matches (e.g., 2025 squad strength or venue scoring trends) to leak into training for earlier matches, producing artificially inflated accuracy. Splitting chronologically at <code className="text-cyan-300">2023-05-01</code> mirrors real-world deployment.
          </p>
          <p className="leading-relaxed">
            <strong className="text-white">Prediction Timing:</strong> Predictions are generated <em>after the toss and before the first ball</em>. Live match context (powerplay score, wickets fallen, pitch wear, player injuries, impact substitutes, and auction squad changes) is unavailable at this point.
          </p>
          <p className="leading-relaxed">
            <strong className="text-white">Unseen Categories:</strong> Categorical columns use <code className="text-teal-300">OneHotEncoder(handle_unknown=&apos;ignore&apos;)</code> so post-training seasons (2024–2027) and new venues safely produce zero-vector encodings while historical numeric features still apply.
          </p>
        </div>

        <div className="space-y-3 text-xs">
          <h3 className="text-sm font-semibold text-white">14 Pre-Match Model Features</h3>
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-cyan-300 uppercase">Categorical (6)</p>
            <div className="flex flex-wrap gap-1.5">
              {perf.categorical_features.map((f) => (
                <span key={f} className="rounded border border-cyan-500/25 bg-[#070d1a] px-2 py-1 font-mono text-[11px] text-slate-200">
                  {f}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-teal-300 uppercase">Historical Numerical (8 — Strictly Prior Matches)</p>
            <div className="flex flex-wrap gap-1.5">
              {perf.numerical_features.map((f) => (
                <span key={f} className="rounded border border-teal-500/25 bg-[#070d1a] px-2 py-1 font-mono text-[11px] text-slate-200">
                  {f}
                </span>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Win rates compute cumulative decided-match win % prior to the match; recent form computes rolling 5-match prior win %; H2H measures prior meetings between the pair (neutral 0.50 fallback if 0 prior matches).
          </p>
        </div>
      </section>

      {/* Paginated Test Set Predictions Ledger */}
      {predData && (
        <section className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Test Set Predictions Explorer ({predData.total_count} matches)
              </h3>
              <p className="text-xs text-slate-400">
                Chronological test matches ({perf.testing_start} to {perf.testing_end})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'correct', 'incorrect'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setPredStatus(s)
                    setPredPage(1)
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs capitalize ${
                    predStatus === s
                      ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                      : 'border-slate-800 bg-[#060b16] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {s}
                </button>
              ))}
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <span>
                  {predData.page}/{predData.total_pages}
                </span>
                <button
                  type="button"
                  disabled={predData.page <= 1}
                  onClick={() => setPredPage((p) => p - 1)}
                  className="rounded border border-slate-800 bg-[#060b16] p-1 disabled:opacity-40"
                  aria-label="Previous predictions page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={predData.page >= predData.total_pages}
                  onClick={() => setPredPage((p) => p + 1)}
                  className="rounded border border-slate-800 bg-[#060b16] p-1 disabled:opacity-40"
                  aria-label="Next predictions page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                <tr>
                  <th className="px-2.5 py-2">Date</th>
                  <th className="px-2.5 py-2">Matchup</th>
                  <th className="px-2.5 py-2">Actual</th>
                  <th className="px-2.5 py-2">Predicted</th>
                  <th className="px-2.5 py-2 text-right">P(T1 Win)</th>
                  <th className="px-2.5 py-2 text-right">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {predData.items.map((item) => (
                  <tr key={item.match_id} className="hover:bg-slate-800/35">
                    <td className="px-2.5 py-2 tabular-nums text-slate-400">{item.start_date}</td>
                    <td className="px-2.5 py-2 font-medium text-slate-100">
                      {item.team1} vs {item.team2}
                    </td>
                    <td className="px-2.5 py-2">{item.team1_win === 1 ? 'T1 Win' : 'T2 Win'}</td>
                    <td className="px-2.5 py-2">{item.predicted_team1_win === 1 ? 'T1 Win' : 'T2 Win'}</td>
                    <td className="px-2.5 py-2 text-right tabular-nums">{item.prob_team1_win.toFixed(1)}%</td>
                    <td className="px-2.5 py-2 text-right">
                      {item.correct_prediction ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-400">
                          <XCircle className="h-3.5 w-3.5" /> Wrong
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
