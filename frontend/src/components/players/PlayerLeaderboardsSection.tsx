import { ArrowDownUp, Award, Flame, Info, Shield, Sparkles, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type {
  BattingLeaderboardItem,
  BowlingLeaderboardItem,
  PlayerLeaderboardsResponse,
} from '../../types/players'
import { ChartCard } from '../common/ChartCard'

interface PlayerLeaderboardsSectionProps {
  leaderboards: PlayerLeaderboardsResponse
  minInnings: number
  minBalls: number
  minOvers: number
  onChangeMinInnings: (v: number) => void
  onChangeMinBalls: (v: number) => void
  onChangeMinOvers: (v: number) => void
  onSelectPlayer: (name: string) => void
}

type BatBoardKey = 'runs' | 'average' | 'strike_rate' | 'fours' | 'sixes'
type BowlBoardKey = 'wickets' | 'economy' | 'average'

const TOOLTIP_STYLE = {
  backgroundColor: '#070d1a',
  border: '1px solid #1e293b',
  borderRadius: '0.625rem',
  color: '#f8fafc',
  fontSize: '12px',
}

const AXIS_TICK = { fill: '#94a3b8', fontSize: 11 }
const GRID_STROKE = '#1e293b'

export function PlayerLeaderboardsSection({
  leaderboards,
  minInnings,
  minBalls,
  minOvers,
  onChangeMinInnings,
  onChangeMinBalls,
  onChangeMinOvers,
  onSelectPlayer,
}: PlayerLeaderboardsSectionProps) {
  const [sectionTab, setSectionTab] = useState<'batting' | 'bowling' | 'advanced'>('batting')
  const [batBoard, setBatBoard] = useState<BatBoardKey>('runs')
  const [bowlBoard, setBowlBoard] = useState<BowlBoardKey>('wickets')
  const [batSortDesc, setBatSortDesc] = useState<boolean>(true)
  const [bowlSortDesc, setBowlSortDesc] = useState<boolean>(true)

  const activeBatList: BattingLeaderboardItem[] = useMemo(() => {
    const raw =
      batBoard === 'runs'
        ? leaderboards.top_run_scorers
        : batBoard === 'average'
          ? leaderboards.highest_batting_averages
          : batBoard === 'strike_rate'
            ? leaderboards.highest_strike_rates
            : batBoard === 'fours'
              ? leaderboards.most_fours
              : leaderboards.most_sixes
    return batSortDesc ? raw : [...raw].reverse()
  }, [leaderboards, batBoard, batSortDesc])

  const activeBowlList: BowlingLeaderboardItem[] = useMemo(() => {
    const raw =
      bowlBoard === 'wickets'
        ? leaderboards.top_wicket_takers
        : bowlBoard === 'economy'
          ? leaderboards.best_economy
          : leaderboards.best_bowling_average
    return bowlSortDesc ? raw : [...raw].reverse()
  }, [leaderboards, bowlBoard, bowlSortDesc])

  const batChartMetric =
    batBoard === 'runs'
      ? 'runs'
      : batBoard === 'average'
        ? 'batting_average'
        : batBoard === 'strike_rate'
          ? 'strike_rate'
          : batBoard === 'fours'
            ? 'fours'
            : 'sixes'

  const bowlChartMetric =
    bowlBoard === 'wickets'
      ? 'wickets'
      : bowlBoard === 'economy'
        ? 'economy_rate'
        : 'bowling_average'

  return (
    <div className="space-y-5">
      {/* Sub-tabs & Minimum Sample Threshold Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-[#0b1324] p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'batting', label: 'Batting Leaderboards', icon: Flame },
              { id: 'bowling', label: 'Bowling Leaderboards', icon: Shield },
              { id: 'advanced', label: 'Advanced Analysis & Caps', icon: Sparkles },
            ] as const
          ).map((t) => {
            const Icon = t.icon
            const active = sectionTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSectionTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                    : 'border-slate-800 bg-[#060b16] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            )
          })}
        </div>

        {/* Threshold Controls */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 text-slate-400">
            <span>Min Innings:</span>
            <select
              value={minInnings}
              onChange={(e) => onChangeMinInnings(Number(e.target.value))}
              className="rounded border border-slate-700 bg-[#060b16] px-2 py-1 text-slate-100"
            >
              {[3, 5, 10, 15, 25, 50].map((v) => (
                <option key={v} value={v}>
                  {v}+
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-slate-400">
            <span>Min Balls:</span>
            <select
              value={minBalls}
              onChange={(e) => onChangeMinBalls(Number(e.target.value))}
              className="rounded border border-slate-700 bg-[#060b16] px-2 py-1 text-slate-100"
            >
              {[30, 50, 100, 150, 300, 500].map((v) => (
                <option key={v} value={v}>
                  {v}+
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-slate-400">
            <span>Min Overs:</span>
            <select
              value={minOvers}
              onChange={(e) => onChangeMinOvers(Number(e.target.value))}
              className="rounded border border-slate-700 bg-[#060b16] px-2 py-1 text-slate-100"
            >
              {[5, 10, 20, 40, 80].map((v) => (
                <option key={v} value={v}>
                  {v}+
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* BATTING LEADERBOARDS */}
      {sectionTab === 'batting' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'runs', label: 'Top 20 Run Scorers' },
                  { id: 'average', label: `Highest Batting Avg (${minInnings}+ inn)` },
                  { id: 'strike_rate', label: `Highest Strike Rate (${minBalls}+ balls)` },
                  { id: 'fours', label: 'Most Fours (4s)' },
                  { id: 'sixes', label: 'Most Sixes (6s)' },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setBatBoard(b.id)
                    setBatSortDesc(true)
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    batBoard === b.id
                      ? 'border-teal-500/40 bg-teal-500/15 text-teal-300'
                      : 'border-slate-800 bg-[#0b1324] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setBatSortDesc((s) => !s)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0b1324] px-2.5 py-1.5 text-xs text-slate-300 hover:text-cyan-300"
            >
              <ArrowDownUp className="h-3.5 w-3.5" />
              {batSortDesc ? 'Descending' : 'Ascending'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
            <div className="xl:col-span-2">
              <ChartCard
                title="Top 10 Visual Ranking"
                subtitle="Click any player row in the table to open full profile"
                badge={batBoard.replace('_', ' ')}
                isEmpty={activeBatList.length === 0}
              >
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={activeBatList.slice(0, 10)}
                      layout="vertical"
                      margin={{ top: 5, right: 18, left: 6, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                      <XAxis type="number" tick={AXIS_TICK} />
                      <YAxis type="category" dataKey="player" width={112} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey={batChartMetric} fill="#06b6d4" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4 xl:col-span-3">
              <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                    <tr>
                      <th className="px-2.5 py-2">#</th>
                      <th className="px-2.5 py-2">Player</th>
                      <th className="px-2.5 py-2 text-right">Inn</th>
                      <th className="px-2.5 py-2 text-right">Runs</th>
                      <th className="px-2.5 py-2 text-right">Avg</th>
                      <th className="px-2.5 py-2 text-right">SR</th>
                      <th className="px-2.5 py-2 text-right">4s</th>
                      <th className="px-2.5 py-2 text-right">6s</th>
                      <th className="px-2.5 py-2 text-right">Bnd %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {activeBatList.map((row, idx) => (
                      <tr key={row.player} className="hover:bg-slate-800/35">
                        <td className="px-2.5 py-2 text-slate-500">{idx + 1}</td>
                        <td className="px-2.5 py-2 font-medium">
                          <button
                            type="button"
                            onClick={() => onSelectPlayer(row.player)}
                            className="text-left text-cyan-300 hover:underline"
                          >
                            {row.player}
                          </button>
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{row.innings}</td>
                        <td className="px-2.5 py-2 text-right font-semibold text-white tabular-nums">
                          {row.runs.toLocaleString()}
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums">
                          {row.batting_average !== null ? row.batting_average.toFixed(2) : 'N/A'}
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-teal-300">
                          {row.strike_rate.toFixed(2)}
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{row.fours}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{row.sixes}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">
                          {row.boundary_percentage.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOWLING LEADERBOARDS */}
      {sectionTab === 'bowling' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'wickets', label: 'Top 20 Wicket-Takers' },
                  { id: 'economy', label: `Best Economy (${minOvers}+ overs)` },
                  {
                    id: 'average',
                    label: `Best Bowling Avg (${leaderboards.applied_min_wickets}+ wkts)`,
                  },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setBowlBoard(b.id)
                    setBowlSortDesc(true)
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                    bowlBoard === b.id
                      ? 'border-teal-500/40 bg-teal-500/15 text-teal-300'
                      : 'border-slate-800 bg-[#0b1324] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setBowlSortDesc((s) => !s)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0b1324] px-2.5 py-1.5 text-xs text-slate-300 hover:text-cyan-300"
            >
              <ArrowDownUp className="h-3.5 w-3.5" />
              Order Toggle
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
            <div className="xl:col-span-2">
              <ChartCard
                title="Top 10 Bowling Comparison"
                subtitle="Bowler-credited dismissals & legal-ball rates"
                badge={bowlBoard}
                isEmpty={activeBowlList.length === 0}
              >
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={activeBowlList.slice(0, 10)}
                      layout="vertical"
                      margin={{ top: 5, right: 18, left: 6, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                      <XAxis type="number" tick={AXIS_TICK} />
                      <YAxis type="category" dataKey="player" width={112} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey={bowlChartMetric} fill="#14b8a6" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4 xl:col-span-3">
              <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
                <table className="w-full min-w-[660px] text-left text-xs">
                  <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                    <tr>
                      <th className="px-2.5 py-2">#</th>
                      <th className="px-2.5 py-2">Bowler</th>
                      <th className="px-2.5 py-2 text-right">Inn</th>
                      <th className="px-2.5 py-2 text-right">Overs</th>
                      <th className="px-2.5 py-2 text-right">Wkts</th>
                      <th className="px-2.5 py-2 text-right">Econ</th>
                      <th className="px-2.5 py-2 text-right">Avg</th>
                      <th className="px-2.5 py-2 text-right">SR</th>
                      <th className="px-2.5 py-2 text-right">4W / 5W</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {activeBowlList.map((row, idx) => (
                      <tr key={row.player} className="hover:bg-slate-800/35">
                        <td className="px-2.5 py-2 text-slate-500">{idx + 1}</td>
                        <td className="px-2.5 py-2 font-medium">
                          <button
                            type="button"
                            onClick={() => onSelectPlayer(row.player)}
                            className="text-left text-teal-300 hover:underline"
                          >
                            {row.player}
                          </button>
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{row.innings}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{row.overs}</td>
                        <td className="px-2.5 py-2 text-right font-semibold text-white tabular-nums">
                          {row.wickets}
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-cyan-300">
                          {row.economy_rate.toFixed(2)}
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums">
                          {row.bowling_average !== null ? row.bowling_average.toFixed(2) : 'N/A'}
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums">
                          {row.bowling_strike_rate !== null ? row.bowling_strike_rate.toFixed(2) : 'N/A'}
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums">
                          {row.four_w} / {row.five_w}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADVANCED PLAYER ANALYSIS */}
      {sectionTab === 'advanced' && (
        <div className="space-y-5">
          {/* Transparent Ranking Criteria Banner */}
          <div className="flex items-start gap-2.5 rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4 text-xs text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
            <div className="space-y-1">
              <p className="font-semibold text-white">Ranking Criteria &amp; Minimum Sample Thresholds</p>
              <p className="text-slate-400">
                <strong className="text-slate-200">Consistent Batters:</strong> min {minInnings} innings, ranked by 30+ score frequency (%) and batting average.{' '}
                <strong className="text-slate-200">Boundary-Dependent:</strong> min {minBalls} balls faced, ranked by % of runs from 4s &amp; 6s.{' '}
                <strong className="text-slate-200">High-Impact Score:</strong> transparent composite of Batting (<code className="text-cyan-300">Runs/100 + SR bonus above 120</code>), Bowling (<code className="text-teal-300">Wkts×0.75 + Economy containment below 8.5</code>), and <code className="text-amber-300">POTM×4</code>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {/* Most Consistent Batters */}
            <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4">
              <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                <Award className="h-4 w-4 text-cyan-400" />
                Most Consistent Batters ({minInnings}+ Innings)
              </h4>
              <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                    <tr>
                      <th className="px-2.5 py-2">Player</th>
                      <th className="px-2.5 py-2 text-right">Inn</th>
                      <th className="px-2.5 py-2 text-right">Avg</th>
                      <th className="px-2.5 py-2 text-right">30+ Inn</th>
                      <th className="px-2.5 py-2 text-right">30+ %</th>
                      <th className="px-2.5 py-2 text-right">Std Dev</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {leaderboards.most_consistent_batters.map((r) => (
                      <tr key={r.player} className="hover:bg-slate-800/35">
                        <td className="px-2.5 py-2 font-medium">
                          <button type="button" onClick={() => onSelectPlayer(r.player)} className="text-cyan-300 hover:underline">
                            {r.player}
                          </button>
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.innings}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.batting_average.toFixed(2)}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.thirty_plus_count}</td>
                        <td className="px-2.5 py-2 text-right font-semibold text-emerald-400 tabular-nums">{r.thirty_plus_pct}%</td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-slate-400">{r.std_dev_score.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Boundary-Dependent Batters */}
            <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4">
              <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                <Flame className="h-4 w-4 text-amber-400" />
                Boundary-Dependent Batters ({minBalls}+ Balls)
              </h4>
              <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                    <tr>
                      <th className="px-2.5 py-2">Player</th>
                      <th className="px-2.5 py-2 text-right">Runs</th>
                      <th className="px-2.5 py-2 text-right">BF</th>
                      <th className="px-2.5 py-2 text-right">4s / 6s</th>
                      <th className="px-2.5 py-2 text-right">Bnd %</th>
                      <th className="px-2.5 py-2 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {leaderboards.boundary_dependent_batters.map((r) => (
                      <tr key={r.player} className="hover:bg-slate-800/35">
                        <td className="px-2.5 py-2 font-medium">
                          <button type="button" onClick={() => onSelectPlayer(r.player)} className="text-cyan-300 hover:underline">
                            {r.player}
                          </button>
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.runs.toLocaleString()}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.balls_faced}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.fours} / {r.sixes}</td>
                        <td className="px-2.5 py-2 text-right font-semibold text-amber-300 tabular-nums">{r.boundary_percentage.toFixed(1)}%</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.strike_rate.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* High-Impact Players */}
            <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4">
              <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                <Sparkles className="h-4 w-4 text-teal-400" />
                High-Impact All-Round &amp; Match Winners
              </h4>
              <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                    <tr>
                      <th className="px-2.5 py-2">Player</th>
                      <th className="px-2.5 py-2 text-right">M</th>
                      <th className="px-2.5 py-2 text-right">Runs</th>
                      <th className="px-2.5 py-2 text-right">Wkts</th>
                      <th className="px-2.5 py-2 text-right">POTM</th>
                      <th className="px-2.5 py-2 text-right">Impact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {leaderboards.high_impact_players.map((r) => (
                      <tr key={r.player} className="hover:bg-slate-800/35">
                        <td className="px-2.5 py-2 font-medium">
                          <button type="button" onClick={() => onSelectPlayer(r.player)} className="text-cyan-300 hover:underline">
                            {r.player}
                          </button>
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.matches}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.runs.toLocaleString()}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.wickets}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.potm_awards}</td>
                        <td className="px-2.5 py-2 text-right font-semibold text-teal-300 tabular-nums">{r.impact_score.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Player of the Match Leaders */}
            <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4">
              <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                <Trophy className="h-4 w-4 text-amber-400" />
                Player of the Match Award Leaders
              </h4>
              <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                    <tr>
                      <th className="px-2.5 py-2">Player</th>
                      <th className="px-2.5 py-2 text-right">Awards</th>
                      <th className="px-2.5 py-2 text-right">Matches</th>
                      <th className="px-2.5 py-2 text-right">Award Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {leaderboards.potm_leaders.map((r) => (
                      <tr key={r.player} className="hover:bg-slate-800/35">
                        <td className="px-2.5 py-2 font-medium">
                          <button type="button" onClick={() => onSelectPlayer(r.player)} className="text-cyan-300 hover:underline">
                            {r.player}
                          </button>
                        </td>
                        <td className="px-2.5 py-2 text-right font-semibold text-amber-300 tabular-nums">{r.awards}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.matches}</td>
                        <td className="px-2.5 py-2 text-right tabular-nums">{r.award_rate_pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Season-wise Top Performers (Orange & Purple Caps) */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4">
            <h4 className="mb-3 text-sm font-semibold text-white">
              Season-wise Top Performers (Leading Run Scorer &amp; Wicket Taker)
            </h4>
            <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Season</th>
                    <th className="px-3 py-2">Top Run Scorer</th>
                    <th className="px-3 py-2 text-right">Runs (SR)</th>
                    <th className="px-3 py-2">Top Wicket Taker</th>
                    <th className="px-3 py-2 text-right">Wickets (Econ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {leaderboards.season_top_performers.map((s) => (
                    <tr key={s.season} className="hover:bg-slate-800/35">
                      <td className="px-3 py-2 font-semibold text-white">{s.season}</td>
                      <td className="px-3 py-2">
                        <button type="button" onClick={() => onSelectPlayer(s.top_batter)} className="text-amber-300 hover:underline">
                          {s.top_batter}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {s.top_batter_runs.toLocaleString()} ({s.top_batter_sr.toFixed(1)})
                      </td>
                      <td className="px-3 py-2">
                        <button type="button" onClick={() => onSelectPlayer(s.top_bowler)} className="text-teal-300 hover:underline">
                          {s.top_bowler}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {s.top_bowler_wickets} ({s.top_bowler_econ !== null ? s.top_bowler_econ.toFixed(2) : '—'})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
