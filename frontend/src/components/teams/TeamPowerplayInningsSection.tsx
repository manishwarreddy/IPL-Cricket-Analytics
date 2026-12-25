import { ArrowDownUp } from 'lucide-react'
import { useMemo, useState } from 'react'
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
import type { LeagueTeamPhaseItem, TeamPhaseBreakdownItem } from '../../types/teams'
import { ChartCard } from '../common/ChartCard'

interface TeamPowerplayInningsSectionProps {
  selectedTeam: string
  phaseBreakdown: TeamPhaseBreakdownItem[]
  leagueTeams: LeagueTeamPhaseItem[]
}

type SortKey =
  | 'team'
  | 'matches_played'
  | 'wins'
  | 'win_percentage'
  | 'total_runs'
  | 'avg_innings_score'
  | 'run_rate'
  | 'avg_powerplay_score'
  | 'powerplay_run_rate'
  | 'powerplay_boundaries'
  | 'middle_runs'
  | 'death_runs'
  | 'total_wickets'

const TOOLTIP_STYLE = {
  backgroundColor: '#070d1a',
  border: '1px solid #1e293b',
  borderRadius: '0.625rem',
  color: '#f8fafc',
  fontSize: '12px',
}

const AXIS_TICK = { fill: '#94a3b8', fontSize: 11 }
const GRID_STROKE = '#1e293b'

export function TeamPowerplayInningsSection({
  selectedTeam,
  phaseBreakdown,
  leagueTeams,
}: TeamPowerplayInningsSectionProps) {
  const [sortKey, setSortKey] = useState<SortKey>('avg_powerplay_score')
  const [sortDesc, setSortDesc] = useState<boolean>(true)

  const sortedTeams = useMemo(() => {
    const copy = [...leagueTeams]
    copy.sort((a, b) => {
      const va = a[sortKey]
      const vb = b[sortKey]
      if (typeof va === 'string' && typeof vb === 'string') {
        return sortDesc ? vb.localeCompare(va) : va.localeCompare(vb)
      }
      const na = Number(va)
      const nb = Number(vb)
      return sortDesc ? nb - na : na - nb
    })
    return copy
  }, [leagueTeams, sortKey, sortDesc])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDesc((prev) => !prev)
    } else {
      setSortKey(key)
      setSortDesc(key !== 'team')
    }
  }

  const columns: { key: SortKey; label: string; align: 'left' | 'right' }[] = [
    { key: 'team', label: 'Franchise', align: 'left' },
    { key: 'matches_played', label: 'M', align: 'right' },
    { key: 'wins', label: 'W', align: 'right' },
    { key: 'win_percentage', label: 'Win %', align: 'right' },
    { key: 'total_runs', label: 'Runs', align: 'right' },
    { key: 'avg_innings_score', label: 'Avg Score', align: 'right' },
    { key: 'run_rate', label: 'RPO', align: 'right' },
    { key: 'avg_powerplay_score', label: 'Avg PP', align: 'right' },
    { key: 'powerplay_run_rate', label: 'PP RPO', align: 'right' },
    { key: 'powerplay_boundaries', label: 'PP Bnd', align: 'right' },
    { key: 'middle_runs', label: 'Mid Runs', align: 'right' },
    { key: 'death_runs', label: 'Death Runs', align: 'right' },
    { key: 'total_wickets', label: 'Wkts', align: 'right' },
  ]

  return (
    <section className="space-y-5" aria-label="Powerplay and Innings Phase Analysis">
      <div>
        <h3 className="text-sm font-semibold text-white">
          Powerplay &amp; Innings-Phase Analysis
        </h3>
        <p className="text-xs text-slate-400">
          Phase-wise runs scored, wickets lost, Powerplay scoring averages, and sortable franchise metrics across cleaned deliveries.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Selected Team Phase Scoring & Wickets Lost */}
        <ChartCard
          title={`${selectedTeam} — Phase Runs & Wickets Lost`}
          subtitle="Runs scored vs wickets lost across Powerplay (1–6), Middle (7–15), Death (16–20)"
          badge="Team Phases"
          isEmpty={phaseBreakdown.every((p) => p.runs_scored === 0)}
        >
          <div className="space-y-4">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={phaseBreakdown} margin={{ top: 10, right: 12, left: -6, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                  <XAxis dataKey="phase" tick={AXIS_TICK} />
                  <YAxis yAxisId="left" tick={AXIS_TICK} />
                  <YAxis yAxisId="right" orientation="right" tick={AXIS_TICK} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                  <Bar
                    yAxisId="left"
                    dataKey="runs_scored"
                    name="Runs Scored"
                    fill="#06b6d4"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="wickets_lost"
                    name="Wickets Lost"
                    fill="#ef4444"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {phaseBreakdown.map((p) => (
                <div
                  key={p.phase}
                  className="rounded-lg border border-slate-800/80 bg-[#070d1a] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{p.phase}</span>
                    <span className="text-[11px] text-slate-400">{p.overs_label}</span>
                  </div>
                  <p className="mt-1.5 text-cyan-300 font-medium">
                    {p.runs_scored.toLocaleString()} runs · {p.batting_run_rate.toFixed(2)} RPO
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {p.wickets_lost.toLocaleString()} wkts lost · {p.boundaries.toLocaleString()} boundaries
                  </p>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>

        {/* League Powerplay Comparison Chart */}
        <ChartCard
          title="Average Powerplay Score by Franchise"
          subtitle="Mean Overs 1–6 batting score and Powerplay run rate across teams in scope"
          badge="League Powerplay"
          isEmpty={leagueTeams.length === 0}
        >
          <div className="h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={leagueTeams}
                layout="vertical"
                margin={{ top: 6, right: 20, left: 10, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} />
                <YAxis
                  type="category"
                  dataKey="team"
                  width={155}
                  tick={{ fill: '#cbd5e1', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, _name, props) => [
                    `${Number(value).toFixed(2)} avg PP score · ${props.payload.powerplay_run_rate.toFixed(2)} RPO · ${props.payload.powerplay_boundaries.toLocaleString()} boundaries`,
                    'Powerplay',
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar
                  dataKey="avg_powerplay_score"
                  name="Avg Powerplay Score (Overs 1–6)"
                  fill="#14b8a6"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Sortable Franchise Leaderboard & Phase Table */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-white">
              Franchise Performance &amp; Phase Scoring Table
            </h4>
            <p className="text-xs text-slate-400">
              Click any column header to sort across {sortedTeams.length} franchises in the active season scope.
            </p>
          </div>
          <span className="text-[11px] text-slate-400">
            Active 2026 teams marked with <span className="text-emerald-400">2026</span> badge
          </span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-2 py-2.5 font-medium ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-cyan-300 ${
                        sortKey === col.key ? 'text-cyan-300' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      <ArrowDownUp className="h-3 w-3 opacity-70" />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {sortedTeams.map((row) => {
                const isSelected = row.team === selectedTeam
                return (
                  <tr
                    key={row.team}
                    className={
                      isSelected
                        ? 'bg-cyan-500/10 text-white'
                        : 'hover:bg-slate-800/35'
                    }
                  >
                    <td className="px-2 py-2 font-medium">
                      <div className="flex items-center gap-1.5">
                        <span className={isSelected ? 'text-cyan-300' : 'text-slate-100'}>
                          {row.team}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            row.is_active_2026
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          {row.is_active_2026 ? '2026' : 'Hist'}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.matches_played}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-emerald-400">{row.wins}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.win_percentage.toFixed(1)}%</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.total_runs.toLocaleString()}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.avg_innings_score.toFixed(1)}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-cyan-300">{row.run_rate.toFixed(2)}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-teal-300">{row.avg_powerplay_score.toFixed(1)}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.powerplay_run_rate.toFixed(2)}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.powerplay_boundaries.toLocaleString()}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.middle_runs.toLocaleString()}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.death_runs.toLocaleString()}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{row.total_wickets.toLocaleString()}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
