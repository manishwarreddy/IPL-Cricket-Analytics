import { ArrowDownUp, Coins, Info, Scale, Shield, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TossAnalyticsResponse } from '../../types/venuesToss'
import { ChartCard } from '../common/ChartCard'
import { KpiCard } from '../common/KpiCard'

interface TossSectionProps {
  data: TossAnalyticsResponse
}

type TeamSortKey =
  | 'team'
  | 'tosses_won'
  | 'field_pct'
  | 'bat_pct'
  | 'toss_winner_win_pct'
  | 'bat_decision_win_pct'
  | 'field_decision_win_pct'

const TOOLTIP_STYLE = {
  backgroundColor: '#070d1a',
  border: '1px solid #1e293b',
  borderRadius: '0.5rem',
  color: '#f8fafc',
  fontSize: '12px',
}

const AXIS_TICK = { fill: '#94a3b8', fontSize: 11 }
const GRID_STROKE = '#1e293b'

export function TossSection({ data }: TossSectionProps) {
  const { kpis } = data
  const [sortKey, setSortKey] = useState<TeamSortKey>('tosses_won')
  const [sortDesc, setSortDesc] = useState<boolean>(true)

  const sortedTeams = useMemo(() => {
    const copy = [...data.team_stats]
    copy.sort((a, b) => {
      const va = a[sortKey]
      const vb = b[sortKey]
      if (typeof va === 'string' && typeof vb === 'string') {
        return sortDesc ? vb.localeCompare(va) : va.localeCompare(vb)
      }
      const na = va === null ? -1 : Number(va)
      const nb = vb === null ? -1 : Number(vb)
      return sortDesc ? nb - na : na - nb
    })
    return copy
  }, [data.team_stats, sortKey, sortDesc])

  const handleSort = (key: TeamSortKey) => {
    if (sortKey === key) {
      setSortDesc((prev) => !prev)
    } else {
      setSortKey(key)
      setSortDesc(key !== 'team')
    }
  }

  const decisionChartData = [
    { decision: 'Field First', count: kpis.field_decisions, pct: kpis.field_decision_pct, fill: '#06b6d4' },
    { decision: 'Bat First', count: kpis.bat_decisions, pct: kpis.bat_decision_pct, fill: '#14b8a6' },
  ]

  const tossOutcomeComparisonData = [
    {
      category: 'Toss Winner Won',
      win_pct: kpis.toss_winner_win_pct ?? 0,
      wins: kpis.toss_winner_won_matches,
      sample: kpis.toss_winner_decided_matches,
    },
    {
      category: 'Chose to Field & Won',
      win_pct: kpis.field_first_decision_win_pct ?? 0,
      wins: kpis.field_first_decision_wins,
      sample: kpis.field_first_decision_decided,
    },
    {
      category: 'Chose to Bat & Won',
      win_pct: kpis.bat_first_decision_win_pct ?? 0,
      wins: kpis.bat_first_decision_wins,
      sample: kpis.bat_first_decision_decided,
    },
    {
      category: 'Overall Chasing Won',
      win_pct: kpis.overall_chasing_win_pct ?? 0,
      wins: kpis.overall_chasing_wins,
      sample: kpis.decided_matches,
    },
    {
      category: 'Overall Bat-1st Won',
      win_pct: kpis.overall_batting_first_win_pct ?? 0,
      wins: kpis.overall_batting_first_wins,
      sample: kpis.decided_matches,
    },
  ]

  const teamDecisionChartData = data.team_stats.slice(0, 12).map((t) => ({
    team: t.team.length > 18 ? t.team.split(' ').map((w) => w[0]).join('') : t.team,
    fullName: t.team,
    field_decisions: t.field_decisions,
    bat_decisions: t.bat_decisions,
    toss_winner_win_pct: t.toss_winner_win_pct,
  }))

  return (
    <div className="space-y-5">
      {/* Statistical Association Note */}
      <div className="flex items-start gap-2.5 rounded-lg border border-slate-700/80 bg-[#0b1324] px-3.5 py-2.5 text-xs text-slate-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        <p>
          Toss outcome percentages represent <strong className="text-white">observed statistical associations</strong> across decided matches (excluding {kpis.ties} ties and {kpis.no_results} no-results), not causal proof that winning the toss determines the winner.
        </p>
      </div>

      {/* Toss KPI Row */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          title="Tosses Recorded"
          value={kpis.total_tosses_recorded.toLocaleString()}
          subtitle={`${kpis.decided_matches} decided matches`}
          accent="cyan"
          icon={<Coins className="h-4 w-4" />}
        />
        <KpiCard
          title="Chose to Field"
          value={`${kpis.field_decision_pct.toFixed(1)}%`}
          subtitle={`${kpis.field_decisions} decisions`}
          accent="cyan"
          icon={<Shield className="h-4 w-4" />}
        />
        <KpiCard
          title="Chose to Bat"
          value={`${kpis.bat_decision_pct.toFixed(1)}%`}
          subtitle={`${kpis.bat_decisions} decisions`}
          accent="teal"
          icon={<Shield className="h-4 w-4" />}
        />
        <KpiCard
          title="Toss Winner Won"
          value={kpis.toss_winner_win_pct !== null ? `${kpis.toss_winner_win_pct.toFixed(1)}%` : 'N/A'}
          subtitle={`${kpis.toss_winner_won_matches}/${kpis.toss_winner_decided_matches} decided`}
          accent="amber"
          icon={<Scale className="h-4 w-4" />}
        />
        <KpiCard
          title="Overall Bat-1st Win %"
          value={kpis.overall_batting_first_win_pct !== null ? `${kpis.overall_batting_first_win_pct.toFixed(1)}%` : 'N/A'}
          subtitle={`${kpis.overall_batting_first_wins}/${kpis.decided_matches} decided`}
          accent="teal"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          title="Overall Chasing Win %"
          value={kpis.overall_chasing_win_pct !== null ? `${kpis.overall_chasing_win_pct.toFixed(1)}%` : 'N/A'}
          subtitle={`${kpis.overall_chasing_wins}/${kpis.decided_matches} decided`}
          accent="green"
          icon={<TrendingUp className="h-4 w-4" />}
        />
      </div>

      {/* Toss Charts Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Toss Decision Distribution"
          subtitle="Field first vs Bat first across recorded tosses"
          badge="Decisions"
          isEmpty={kpis.total_tosses_recorded === 0}
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={decisionChartData} margin={{ top: 10, right: 20, left: -8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="decision" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <YAxis tick={AXIS_TICK} allowDecimals={false} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, _name, props) => [
                    `${Number(value).toLocaleString()} matches (${props.payload.pct.toFixed(1)}%)`,
                    'Toss Decision',
                  ]}
                />
                <Bar dataKey="count" name="Matches" maxBarSize={96} radius={[4, 4, 0, 0]}>
                  {decisionChartData.map((d) => (
                    <Cell key={d.decision} fill={d.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Toss Winner vs Match Outcome Comparisons"
          subtitle="Distinguishing toss-winner wins, decision wins, and overall bat-1st vs chase"
          badge="Win % (Decided)"
          isEmpty={kpis.decided_matches === 0}
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={tossOutcomeComparisonData}
                layout="vertical"
                margin={{ top: 4, right: 22, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} domain={[0, 100]} unit="%" />
                <YAxis type="category" dataKey="category" width={145} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, _name, props) => [
                    `${Number(value).toFixed(2)}% (${props.payload.wins}/${props.payload.sample} decided)`,
                    'Win Rate',
                  ]}
                />
                <Bar dataKey="win_pct" name="Win %" fill="#14b8a6" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Toss Decisions by Season"
          subtitle="Shift in field-first vs bat-first preference across IPL editions"
          badge="Season Trend"
          isEmpty={data.season_trends.length === 0}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.season_trends} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="season"
                  tick={AXIS_TICK}
                  angle={-35}
                  textAnchor="end"
                  height={46}
                  interval="preserveStartEnd"
                  minTickGap={12}
                />
                <YAxis tick={AXIS_TICK} domain={[0, 100]} unit="%" />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name) => [`${Number(value).toFixed(1)}%`, name]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="field_pct" name="Field First %" stackId="s" fill="#06b6d4" />
                <Bar dataKey="bat_pct" name="Bat First %" stackId="s" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Team-wise Toss Decisions"
          subtitle="Bat vs field choices when each franchise won the toss"
          badge="By Franchise"
          isEmpty={teamDecisionChartData.length === 0}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamDecisionChartData} margin={{ top: 8, right: 12, left: -12, bottom: 26 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="team"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={AXIS_TICK} allowDecimals={false} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullName ?? ''}
                />
                <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="field_decisions" name="Chose Field" fill="#06b6d4" radius={[3, 3, 0, 0]} />
                <Bar dataKey="bat_decisions" name="Chose Bat" fill="#14b8a6" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Team-wise Toss Outcomes Sortable Table */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-white">Team-wise Toss Success Statistics</h3>
          <p className="text-xs text-slate-400">
            Win percentages calculated on decided matches only (excluding ties &amp; no-results).
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
              <tr>
                {(
                  [
                    { key: 'team', label: 'Franchise', align: 'left' },
                    { key: 'tosses_won', label: 'Tosses Won', align: 'right' },
                    { key: 'field_pct', label: 'Field %', align: 'right' },
                    { key: 'bat_pct', label: 'Bat %', align: 'right' },
                    { key: 'toss_winner_win_pct', label: 'Match Win % (n)', align: 'right' },
                    { key: 'field_decision_win_pct', label: 'Field→Win %', align: 'right' },
                    { key: 'bat_decision_win_pct', label: 'Bat→Win %', align: 'right' },
                  ] as const
                ).map((col) => (
                  <th
                    key={col.key}
                    className={`px-2.5 py-2 font-medium ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-cyan-300 ${
                        sortKey === col.key ? 'text-cyan-300' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      <ArrowDownUp className="h-3 w-3 opacity-60" />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {sortedTeams.map((row) => (
                <tr key={row.team} className="hover:bg-slate-800/35">
                  <td className="px-2.5 py-2 font-medium text-slate-100">{row.team}</td>
                  <td className="px-2.5 py-2 text-right tabular-nums">{row.tosses_won}</td>
                  <td className="px-2.5 py-2 text-right tabular-nums">{row.field_pct.toFixed(1)}%</td>
                  <td className="px-2.5 py-2 text-right tabular-nums">{row.bat_pct.toFixed(1)}%</td>
                  <td className="px-2.5 py-2 text-right tabular-nums text-cyan-300">
                    {row.toss_winner_win_pct !== null ? `${row.toss_winner_win_pct.toFixed(1)}%` : '—'} ({row.decided_matches})
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums text-emerald-400">
                    {row.field_decision_win_pct !== null ? `${row.field_decision_win_pct.toFixed(1)}%` : '—'} ({row.field_decision_decided})
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums text-amber-300">
                    {row.bat_decision_win_pct !== null ? `${row.bat_decision_win_pct.toFixed(1)}%` : '—'} ({row.bat_decision_decided})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Toss Decisions by Venue Table */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-white">
            Toss Decisions by Venue ({data.venue_stats.length} venues, min {data.min_matches_applied} matches)
          </h3>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
              <tr>
                <th className="px-2.5 py-2 font-medium">Venue</th>
                <th className="px-2.5 py-2 text-right font-medium">Matches</th>
                <th className="px-2.5 py-2 text-right font-medium">Field First</th>
                <th className="px-2.5 py-2 text-right font-medium">Bat First</th>
                <th className="px-2.5 py-2 text-right font-medium">Toss Winner Won %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {data.venue_stats.map((v) => (
                <tr key={v.venue} className="hover:bg-slate-800/35">
                  <td className="px-2.5 py-2 font-medium text-slate-100">{v.venue}</td>
                  <td className="px-2.5 py-2 text-right tabular-nums">{v.matches}</td>
                  <td className="px-2.5 py-2 text-right tabular-nums text-cyan-300">
                    {v.field_decisions} ({v.field_pct.toFixed(1)}%)
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums text-teal-300">
                    {v.bat_decisions} ({v.bat_pct.toFixed(1)}%)
                  </td>
                  <td className="px-2.5 py-2 text-right tabular-nums">
                    {v.toss_winner_win_pct !== null ? `${v.toss_winner_win_pct.toFixed(1)}%` : '—'} ({v.decided_matches})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
