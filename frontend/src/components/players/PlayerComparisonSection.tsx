import { ArrowLeftRight, Users } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { PlayerComparisonResponse } from '../../types/players'
import { ChartCard } from '../common/ChartCard'

interface PlayerComparisonSectionProps {
  playerAName: string
  playerBName: string
  allPlayerNames: string[]
  comparison: PlayerComparisonResponse | null
  loading: boolean
  onChangePlayerA: (name: string) => void
  onChangePlayerB: (name: string) => void
  onQuickPreset: (a: string, b: string) => void
}

const TOOLTIP_STYLE = {
  backgroundColor: '#070d1a',
  border: '1px solid #1e293b',
  borderRadius: '0.625rem',
  color: '#f8fafc',
  fontSize: '12px',
}

const AXIS_TICK = { fill: '#94a3b8', fontSize: 11 }
const GRID_STROKE = '#1e293b'

export function PlayerComparisonSection({
  playerAName,
  playerBName,
  allPlayerNames,
  comparison,
  loading,
  onChangePlayerA,
  onChangePlayerB,
  onQuickPreset,
}: PlayerComparisonSectionProps) {
  const a = comparison?.player_a
  const b = comparison?.player_b

  const battingRateData =
    a && b
      ? [
          { metric: 'Batting Avg', playerA: a.batting_average ?? 0, playerB: b.batting_average ?? 0 },
          { metric: 'Strike Rate', playerA: a.strike_rate, playerB: b.strike_rate },
          { metric: 'Highest Score', playerA: a.highest_score, playerB: b.highest_score },
        ]
      : []

  const battingVolumeData =
    a && b
      ? [
          { metric: 'Total Runs', playerA: a.total_runs, playerB: b.total_runs },
          { metric: 'Fours', playerA: a.fours, playerB: b.fours },
          { metric: 'Sixes', playerA: a.sixes, playerB: b.sixes },
        ]
      : []

  const bowlingRateData =
    a && b && (a.has_bowling_records || b.has_bowling_records)
      ? [
          { metric: 'Economy', playerA: a.economy_rate ?? 0, playerB: b.economy_rate ?? 0 },
          { metric: 'Bowling Avg', playerA: a.bowling_average ?? 0, playerB: b.bowling_average ?? 0 },
          { metric: 'Bowling SR', playerA: a.bowling_strike_rate ?? 0, playerB: b.bowling_strike_rate ?? 0 },
        ]
      : []

  const bowlingWicketData =
    a && b && (a.has_bowling_records || b.has_bowling_records)
      ? [{ metric: 'Wickets', playerA: a.wickets, playerB: b.wickets }]
      : []

  return (
    <div className="space-y-5">
      {/* Player A vs B Selector Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-[#0b1324] p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="compare-player-a" className="text-[11px] font-medium text-cyan-300">
              Player A
            </label>
            <select
              id="compare-player-a"
              value={playerAName}
              onChange={(e) => onChangePlayerA(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              {allPlayerNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="compare-player-b" className="text-[11px] font-medium text-amber-300">
              Player B
            </label>
            <select
              id="compare-player-b"
              value={playerBName}
              onChange={(e) => onChangePlayerB(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              {allPlayerNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onQuickPreset('V Kohli', 'MS Dhoni')}
            className="rounded-lg border border-slate-700 bg-[#060b16] px-2.5 py-2 text-xs text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300"
          >
            Kohli vs Dhoni
          </button>
          <button
            type="button"
            onClick={() => onQuickPreset('JJ Bumrah', 'Rashid Khan')}
            className="rounded-lg border border-slate-700 bg-[#060b16] px-2.5 py-2 text-xs text-slate-300 hover:border-teal-500/40 hover:text-teal-300"
          >
            Bumrah vs Rashid Khan
          </button>
        </div>
      </div>

      {loading || !a || !b ? (
        <div className="rounded-xl border border-slate-800 bg-[#0b1324] p-8 text-center text-xs text-slate-400">
          Loading player comparison...
        </div>
      ) : (
        <>
          {/* Side-by-side Table */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-5">
            <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="h-4 w-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">
                  {a.player} ({a.role}) vs {b.player} ({b.role})
                </h3>
              </div>
              <Users className="h-4 w-4 text-slate-500" />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[360px] text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                    <th className="py-2 pr-3 text-left font-medium">Metric</th>
                    <th className="py-2 px-3 text-right font-medium text-cyan-300">{a.player}</th>
                    <th className="py-2 pl-3 text-right font-medium text-amber-300">{b.player}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  <tr>
                    <td className="py-2 text-slate-400">Matches / POTM Awards</td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {a.matches_played} / {a.potm_awards}
                    </td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {b.matches_played} / {b.potm_awards}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Total Runs</td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {a.total_runs.toLocaleString()}
                    </td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {b.total_runs.toLocaleString()}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Batting Average</td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {a.batting_average !== null ? a.batting_average.toFixed(2) : 'N/A'}
                    </td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {b.batting_average !== null ? b.batting_average.toFixed(2) : 'N/A'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Strike Rate</td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {a.has_batting_records ? a.strike_rate.toFixed(2) : 'No batting'}
                    </td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {b.has_batting_records ? b.strike_rate.toFixed(2) : 'No batting'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Highest Score</td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {a.has_batting_records ? `${a.highest_score}${a.highest_score_not_out ? '*' : ''}` : '—'}
                    </td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {b.has_batting_records ? `${b.highest_score}${b.highest_score_not_out ? '*' : ''}` : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Fours / Sixes</td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {a.fours.toLocaleString()} / {a.sixes.toLocaleString()}
                    </td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {b.fours.toLocaleString()} / {b.sixes.toLocaleString()}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Wickets (Bowler-Credited)</td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {a.has_bowling_records ? a.wickets : 'No bowling'}
                    </td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {b.has_bowling_records ? b.wickets : 'No bowling'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Economy Rate</td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {a.economy_rate !== null ? a.economy_rate.toFixed(2) : 'No bowling'}
                    </td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {b.economy_rate !== null ? b.economy_rate.toFixed(2) : 'No bowling'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-400">Bowling Avg / Strike Rate</td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {a.has_bowling_records
                        ? `${a.bowling_average !== null ? a.bowling_average.toFixed(2) : '—'} / ${a.bowling_strike_rate !== null ? a.bowling_strike_rate.toFixed(2) : '—'}`
                        : 'No bowling'}
                    </td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {b.has_bowling_records
                        ? `${b.bowling_average !== null ? b.bowling_average.toFixed(2) : '—'} / ${b.bowling_strike_rate !== null ? b.bowling_strike_rate.toFixed(2) : '—'}`
                        : 'No bowling'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Separate Batting Comparison Charts */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <ChartCard
              title="Batting Comparison — Efficiency & Peak"
              subtitle="Batting Average, Strike Rate, and Highest Score"
              badge="Batting Rates"
              isEmpty={!a.has_batting_records && !b.has_batting_records}
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={battingRateData} margin={{ top: 10, right: 12, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                    <XAxis dataKey="metric" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                    <Bar dataKey="playerA" name={a.player} fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="playerB" name={b.player} fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Batting Comparison — Runs & Boundaries"
              subtitle="Cumulative Runs, Fours, and Sixes"
              badge="Batting Volume"
              isEmpty={!a.has_batting_records && !b.has_batting_records}
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={battingVolumeData} margin={{ top: 10, right: 12, left: -6, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                    <XAxis dataKey="metric" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                    <Bar dataKey="playerA" name={a.player} fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="playerB" name={b.player} fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Separate Bowling Comparison Charts */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <ChartCard
              title="Bowling Comparison — Economy, Average & Strike Rate"
              subtitle={
                !a.has_bowling_records || !b.has_bowling_records
                  ? 'Note: Players with zero bowling records show 0 only in chart alignment; see table for N/A.'
                  : 'Lower values indicate tighter containment and faster wicket-taking'
              }
              badge="Bowling Rates"
              isEmpty={!a.has_bowling_records && !b.has_bowling_records}
              emptyMessage="Neither selected player has recorded bowling statistics in this scope."
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bowlingRateData} margin={{ top: 10, right: 12, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                    <XAxis dataKey="metric" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                    <Bar dataKey="playerA" name={a.player} fill="#14b8a6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="playerB" name={b.player} fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Bowling Comparison — Total Wickets"
              subtitle="Bowler-credited dismissals"
              badge="Wickets"
              isEmpty={!a.has_bowling_records && !b.has_bowling_records}
              emptyMessage="Neither selected player has recorded bowling statistics in this scope."
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bowlingWicketData} margin={{ top: 10, right: 12, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                    <XAxis dataKey="metric" tick={AXIS_TICK} />
                    <YAxis tick={AXIS_TICK} allowDecimals={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                    <Bar dataKey="playerA" name={a.player} fill="#14b8a6" radius={[4, 4, 0, 0]} maxBarSize={72} />
                    <Bar dataKey="playerB" name={b.player} fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={72} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>
        </>
      )}
    </div>
  )
}
