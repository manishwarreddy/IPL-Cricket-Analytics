import {
  AlertTriangle,
  BrainCircuit,
  Clock,
  Info,
  Loader2,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartCard } from '../components/common/ChartCard'
import { fetchPredictionMeta, postMatchPrediction } from '../services/api'
import type {
  PredictionHistoryEntry,
  PredictionMetaResponse,
  PredictionResponse,
} from '../types/predictions'

const TOOLTIP_STYLE = {
  backgroundColor: '#070d1a',
  border: '1px solid #1e293b',
  borderRadius: '0.5rem',
  color: '#f8fafc',
  fontSize: '12px',
}

export function MatchPredictionsPage() {
  const [meta, setMeta] = useState<PredictionMetaResponse | null>(null)
  const [metaError, setMetaError] = useState<string | null>(null)

  const [team1, setTeam1] = useState<string>('Chennai Super Kings')
  const [team2, setTeam2] = useState<string>('Mumbai Indians')
  const [venue, setVenue] = useState<string>('Wankhede Stadium, Mumbai')
  const [season, setSeason] = useState<string>('2026')
  const [tossWinner, setTossWinner] = useState<string>('Mumbai Indians')
  const [tossDecision, setTossDecision] = useState<'bat' | 'field'>('field')

  const [submitting, setSubmitting] = useState<boolean>(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [result, setResult] = useState<PredictionResponse | null>(null)
  const [history, setHistory] = useState<PredictionHistoryEntry[]>([])

  useEffect(() => {
    const controller = new AbortController()
    fetchPredictionMeta(controller.signal)
      .then((res) => {
        setMeta(res)
        setMetaError(null)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setMetaError(err instanceof Error ? err.message : 'Failed to load model metadata')
      })
    return () => controller.abort()
  }, [])

  const handleTeam1Change = useCallback(
    (next: string) => {
      setTeam1(next)
      setFormError(null)
      if (tossWinner === team1) {
        setTossWinner(next)
      }
    },
    [team1, tossWinner],
  )

  const handleTeam2Change = useCallback(
    (next: string) => {
      setTeam2(next)
      setFormError(null)
      if (tossWinner === team2) {
        setTossWinner(next)
      }
    },
    [team2, tossWinner],
  )

  const handleReset = useCallback(() => {
    setTeam1('Chennai Super Kings')
    setTeam2('Mumbai Indians')
    setVenue('Wankhede Stadium, Mumbai')
    setSeason('2026')
    setTossWinner('Mumbai Indians')
    setTossDecision('field')
    setFormError(null)
    setResult(null)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!team1 || !team2 || !venue || !season || !tossWinner) {
      setFormError('Please complete all required match setup fields.')
      return
    }
    if (team1 === team2) {
      setFormError('Team 1 and Team 2 must be different franchises.')
      return
    }
    if (tossWinner !== team1 && tossWinner !== team2) {
      setFormError('Toss winner must be either Team 1 or Team 2.')
      return
    }

    setSubmitting(true)
    try {
      const pred = await postMatchPrediction({
        team1,
        team2,
        venue,
        season,
        toss_winner: tossWinner,
        toss_decision: tossDecision,
      })
      setResult(pred)
      const entry: PredictionHistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        team1: pred.team1,
        team2: pred.team2,
        venue,
        season,
        toss_winner: tossWinner,
        toss_decision: tossDecision,
        predicted_winner: pred.predicted_winner,
        team1_win_probability: pred.team1_win_probability,
        team2_win_probability: pred.team2_win_probability,
      }
      setHistory((prev) => [entry, ...prev].slice(0, 15))
    } catch (err) {
      setResult(null)
      setFormError(err instanceof Error ? err.message : 'Prediction request failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const probabilityChartData = result
    ? [
        { team: result.team1, probability: result.team1_win_probability, fill: '#06b6d4' },
        { team: result.team2, probability: result.team2_win_probability, fill: '#14b8a6' },
      ]
    : []

  const isSeasonUnseen =
    meta !== null && !meta.known_training_seasons.includes(season)
  const isVenueUnseen =
    meta !== null && !meta.known_training_venues.includes(venue)

  return (
    <div className="space-y-5">
      {/* Experimental Model Disclaimer Banner */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/8 px-4 py-3 text-xs text-amber-100"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div className="space-y-0.5">
          <p className="font-semibold text-amber-200">
            Experimental Pre-Match Model — Estimates Only, Not Guarantees
          </p>
          <p className="text-slate-300">
            {meta
              ? `${meta.model_name} (${meta.prediction_timing}) trained on ${meta.training_matches} matches (${meta.training_start} to ${meta.training_end}) and evaluated on ${meta.testing_matches} chronological test matches (${meta.testing_start} to ${meta.testing_end}): Test Accuracy ${meta.accuracy.toFixed(2)}%, F1 Score ${meta.f1_score.toFixed(2)}%. Probabilities are model estimates, not reliable guaranteed outcomes.`
              : 'Gradient Boosting Classifier trained on 974 matches and tested on 244 chronological matches (50.00% accuracy, 52.71% F1 score). Treat predictions strictly as experimental estimates.'}
          </p>
        </div>
      </div>

      {metaError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          Could not load model metadata: {metaError}
        </div>
      )}

      {/* Main 2-Column Workspace: Compact Form + Results */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Compact Match Setup Form */}
        <form
          onSubmit={handleSubmit}
          aria-label="Match Prediction Input Form"
          className="space-y-4 rounded-xl border border-slate-800/90 bg-[#0b1324] p-5 xl:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">Pre-Match Setup</h2>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setTeam1('Chennai Super Kings')
                  setTeam2('Mumbai Indians')
                  setVenue('Wankhede Stadium, Mumbai')
                  setSeason('2026')
                  setTossWinner('Mumbai Indians')
                  setTossDecision('field')
                  setFormError(null)
                }}
                className="rounded border border-slate-700 bg-[#060b16] px-2 py-1 text-[11px] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300"
              >
                CSK vs MI
              </button>
              <button
                type="button"
                onClick={() => {
                  setTeam1('Royal Challengers Bengaluru')
                  setTeam2('Sunrisers Hyderabad')
                  setVenue('M Chinnaswamy Stadium, Bengaluru')
                  setSeason('2026')
                  setTossWinner('Royal Challengers Bengaluru')
                  setTossDecision('field')
                  setFormError(null)
                }}
                className="rounded border border-slate-700 bg-[#060b16] px-2 py-1 text-[11px] text-slate-300 hover:border-teal-500/40 hover:text-teal-300"
              >
                RCB vs SRH
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="pred-team1" className="text-[11px] font-medium text-slate-400">
                Team 1
              </label>
              <select
                id="pred-team1"
                value={team1}
                onChange={(e) => handleTeam1Change(e.target.value)}
                required
                className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                {(meta?.teams ?? [team1, team2]).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="pred-team2" className="text-[11px] font-medium text-slate-400">
                Team 2
              </label>
              <select
                id="pred-team2"
                value={team2}
                onChange={(e) => handleTeam2Change(e.target.value)}
                required
                className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                {(meta?.teams ?? [team1, team2]).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="pred-venue" className="text-[11px] font-medium text-slate-400">
              Venue (Original Dataset Name)
            </label>
            <select
              id="pred-venue"
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value)
                setFormError(null)
              }}
              required
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              {(meta?.venues ?? [venue]).map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
            {isVenueUnseen && (
              <p className="text-[11px] text-amber-300">
                Note: This venue was unseen during model training (handled safely via OneHotEncoder ignore).
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="pred-season" className="text-[11px] font-medium text-slate-400">
                Season
              </label>
              <select
                id="pred-season"
                value={season}
                onChange={(e) => {
                  setSeason(e.target.value)
                  setFormError(null)
                }}
                required
                className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                {(meta?.seasons ?? [season]).map((s) => (
                  <option key={s} value={s}>
                    {s}
                    {meta && !meta.known_training_seasons.includes(s) ? ' (Post-train)' : ''}
                  </option>
                ))}
              </select>
              {isSeasonUnseen && (
                <p className="text-[11px] text-amber-300">
                  Season unseen in training set; historical team/H2H features still apply.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="pred-toss-decision" className="text-[11px] font-medium text-slate-400">
                Toss Decision
              </label>
              <select
                id="pred-toss-decision"
                value={tossDecision}
                onChange={(e) => setTossDecision(e.target.value as 'bat' | 'field')}
                required
                className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                <option value="field">Field First</option>
                <option value="bat">Bat First</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="pred-toss-winner" className="text-[11px] font-medium text-slate-400">
              Toss Winner
            </label>
            <select
              id="pred-toss-winner"
              value={tossWinner}
              onChange={(e) => {
                setTossWinner(e.target.value)
                setFormError(null)
              }}
              required
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value={team1}>{team1}</option>
              {team2 !== team1 && <option value={team2}>{team2}</option>}
            </select>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              {formError}
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Running Model...
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Predict Match Outcome
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2.5 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </form>

        {/* Prediction Result Panel */}
        <div className="space-y-4 xl:col-span-7">
          {!result ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#0b1324] px-6 py-12 text-center">
              <BrainCircuit className="h-8 w-8 text-slate-600" />
              <h3 className="mt-3 text-sm font-semibold text-slate-200">
                Ready for Pre-Match Estimation
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                Choose two teams, a venue, season, and toss outcome, then click{' '}
                <strong className="text-cyan-300">Predict Match Outcome</strong> to generate leak-free historical features and run the existing Gradient Boosting Classifier.
              </p>
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-slate-800/90 bg-[#0b1324] p-5">
              {/* Winner & Probability Summary */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
                    Estimated Winner ({result.prediction_timing})
                  </span>
                  <h3 className="mt-1 text-xl font-bold text-white">
                    {result.predicted_winner}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Model: {result.model_name} · Test Accuracy {result.model_accuracy_pct.toFixed(2)}% · F1 {result.model_f1_pct.toFixed(2)}%
                  </p>
                </div>
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
                  Experimental Estimate
                </span>
              </div>

              {/* Dual Probability Readouts */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-cyan-500/25 bg-[#070d1a] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">{result.team1}</span>
                    <span className="text-[10px] text-cyan-400">Estimated Prob.</span>
                  </div>
                  <p className="mt-1 text-2xl font-bold text-cyan-300 tabular-nums">
                    {result.team1_win_probability.toFixed(2)}%
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-cyan-500"
                      style={{ width: `${Math.min(100, Math.max(0, result.team1_win_probability))}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-teal-500/25 bg-[#070d1a] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">{result.team2}</span>
                    <span className="text-[10px] text-teal-400">Estimated Prob.</span>
                  </div>
                  <p className="mt-1 text-2xl font-bold text-teal-300 tabular-nums">
                    {result.team2_win_probability.toFixed(2)}%
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-teal-500"
                      style={{ width: `${Math.min(100, Math.max(0, result.team2_win_probability))}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Probability Bar Chart */}
              <ChartCard
                title="Estimated Win Probability Comparison"
                subtitle={`Model estimates sum to ${(result.team1_win_probability + result.team2_win_probability).toFixed(2)}%`}
                badge="Estimates"
              >
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={probabilityChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 24, left: 6, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <YAxis type="category" dataKey="team" width={155} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Estimated Win Prob']}
                      />
                      <Bar dataKey="probability" name="Win Probability" radius={[0, 4, 4, 0]} maxBarSize={36}>
                        {probabilityChartData.map((d) => (
                          <Cell key={d.team} fill={d.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              {/* Historical Feature Explanation */}
              <div className="rounded-lg border border-slate-800 bg-[#070d1a] p-3.5 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-white">
                  <Info className="h-3.5 w-3.5 text-cyan-400" />
                  Historical Features Used ({result.cutoff_date})
                </div>
                <p className="text-slate-300 leading-relaxed">{result.explanation}</p>

                <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] sm:grid-cols-4">
                  <div className="rounded border border-slate-800 bg-[#0b1324] p-2">
                    <span className="text-slate-400">T1 Win Rate</span>
                    <p className="font-semibold text-cyan-300 tabular-nums">
                      {(result.features.team1_win_rate * 100).toFixed(1)}% ({result.features.team1_previous_matches})
                    </p>
                  </div>
                  <div className="rounded border border-slate-800 bg-[#0b1324] p-2">
                    <span className="text-slate-400">T2 Win Rate</span>
                    <p className="font-semibold text-teal-300 tabular-nums">
                      {(result.features.team2_win_rate * 100).toFixed(1)}% ({result.features.team2_previous_matches})
                    </p>
                  </div>
                  <div className="rounded border border-slate-800 bg-[#0b1324] p-2">
                    <span className="text-slate-400">Recent Form (5)</span>
                    <p className="font-semibold text-slate-200 tabular-nums">
                      {(result.features.team1_recent_form * 100).toFixed(0)}% vs {(result.features.team2_recent_form * 100).toFixed(0)}%
                    </p>
                  </div>
                  <div className="rounded border border-slate-800 bg-[#0b1324] p-2">
                    <span className="text-slate-400">H2H T1 Win Rate</span>
                    <p className="font-semibold text-slate-200 tabular-nums">
                      {(result.features.h2h_team1_win_rate * 100).toFixed(1)}% ({result.features.h2h_previous_matches})
                    </p>
                  </div>
                </div>

                {(result.unseen_categories.length > 0 || result.fallback_notes.length > 0) && (
                  <div className="space-y-1 border-t border-slate-800 pt-2 text-[11px] text-amber-300">
                    {result.unseen_categories.length > 0 && (
                      <p>
                        Unseen training category handled safely:{' '}
                        {result.unseen_categories.join(', ')}.
                      </p>
                    )}
                    {result.fallback_notes.map((note) => (
                      <p key={note}>{note}</p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Session Prediction History */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-teal-400" />
            <h3 className="text-sm font-semibold text-white">
              Session Prediction History ({history.length})
            </h3>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#060b16] px-2 py-1 text-[11px] text-slate-300 hover:border-red-500/40 hover:text-red-300"
            >
              <Trash2 className="h-3 w-3" />
              Clear History
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-slate-400">
            Predictions run during this browser session will be listed here (local React state only, no external database).
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                <tr>
                  <th className="px-2.5 py-2 font-medium">Time</th>
                  <th className="px-2.5 py-2 font-medium">Matchup</th>
                  <th className="px-2.5 py-2 font-medium">Venue / Season</th>
                  <th className="px-2.5 py-2 font-medium">Toss</th>
                  <th className="px-2.5 py-2 font-medium">Predicted Winner</th>
                  <th className="px-2.5 py-2 text-right font-medium">Est. Probabilities</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/35">
                    <td className="px-2.5 py-2 tabular-nums text-slate-400">{item.timestamp}</td>
                    <td className="px-2.5 py-2 font-medium text-slate-100">
                      {item.team1} vs {item.team2}
                    </td>
                    <td className="px-2.5 py-2 text-slate-400">
                      {item.venue.split(',')[0]} ({item.season})
                    </td>
                    <td className="px-2.5 py-2 text-slate-400">
                      {item.toss_winner.split(' ').map((w) => w[0]).join('')} · {item.toss_decision}
                    </td>
                    <td className="px-2.5 py-2 font-medium text-cyan-300">
                      {item.predicted_winner}
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums">
                      {item.team1_win_probability.toFixed(1)}% / {item.team2_win_probability.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
