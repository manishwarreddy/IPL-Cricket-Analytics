import { ArrowLeftRight, Swords } from 'lucide-react'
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
import type { TeamComparisonBlock } from '../../types/teams'
import { ChartCard } from '../common/ChartCard'

interface TeamComparisonSectionProps {
  comparison: TeamComparisonBlock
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

export function TeamComparisonSection({ comparison }: TeamComparisonSectionProps) {
  const { team_a: a, team_b: b, head_to_head: h2h } = comparison

  const matchMetricsData = [
    { metric: 'Matches', teamA: a.matches_played, teamB: b.matches_played },
    { metric: 'Wins', teamA: a.wins, teamB: b.wins },
    { metric: 'Losses', teamA: a.losses, teamB: b.losses },
    { metric: 'Win %', teamA: a.win_percentage, teamB: b.win_percentage },
  ]

  const volumeMetricsData = [
    { metric: 'Avg Score', teamA: a.avg_score, teamB: b.avg_score },
    { metric: 'Sixes', teamA: a.sixes, teamB: b.sixes },
    { metric: 'Fours', teamA: a.fours, teamB: b.fours },
    { metric: 'Wickets', teamA: a.total_wickets, teamB: b.total_wickets },
  ]

  const rateMetricsData = [
    { metric: 'Batting Run Rate (RPO)', teamA: a.run_rate, teamB: b.run_rate },
    { metric: 'Bowling Economy (RPO)', teamA: a.economy_rate, teamB: b.economy_rate },
  ]

  const tableRows = [
    { label: 'Matches Played', valA: a.matches_played.toLocaleString(), valB: b.matches_played.toLocaleString() },
    { label: 'Wins / Losses', valA: `${a.wins}W / ${a.losses}L`, valB: `${b.wins}W / ${b.losses}L` },
    { label: 'Win % (Excl. Ties/NR)', valA: `${a.win_percentage.toFixed(2)}%`, valB: `${b.win_percentage.toFixed(2)}%` },
    { label: 'Total Runs', valA: a.total_runs.toLocaleString(), valB: b.total_runs.toLocaleString() },
    { label: 'Avg Innings Score', valA: a.avg_score.toFixed(2), valB: b.avg_score.toFixed(2) },
    { label: 'Total Wickets Taken', valA: a.total_wickets.toLocaleString(), valB: b.total_wickets.toLocaleString() },
    { label: 'Batting Run Rate', valA: `${a.run_rate.toFixed(2)} RPO`, valB: `${b.run_rate.toFixed(2)} RPO` },
    { label: 'Bowling Economy', valA: `${a.economy_rate.toFixed(2)} RPO`, valB: `${b.economy_rate.toFixed(2)} RPO` },
    { label: 'Fours / Sixes', valA: `${a.fours.toLocaleString()} / ${a.sixes.toLocaleString()}`, valB: `${b.fours.toLocaleString()} / ${b.sixes.toLocaleString()}` },
  ]

  return (
    <section className="space-y-4" aria-label="Head-to-Head Team Comparison">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white">
            Team Comparison: {a.team} vs {b.team}
          </h3>
        </div>
        <span className="rounded-md border border-slate-800 bg-[#0b1324] px-2.5 py-1 text-xs text-slate-300">
          Head-to-Head:{' '}
          <strong className="text-cyan-300">{a.team} {h2h.team_a_wins}</strong>
          {' — '}
          <strong className="text-amber-300">{b.team} {h2h.team_b_wins}</strong>
          {h2h.ties > 0 ? ` (${h2h.ties} tie${h2h.ties > 1 ? 's' : ''})` : ''}
          {h2h.no_results > 0 ? ` (${h2h.no_results} NR)` : ''}
          {' · '}
          {h2h.matches} meetings
        </span>
      </div>

      {/* 2x2 Grid for clean spacing and dedicated scales */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-5">
          <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2.5">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
              <Swords className="h-4 w-4 text-teal-400" />
              Side-by-Side Breakdown
            </span>
            <span className="text-[11px] text-slate-400">Regular Innings</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                  <th className="py-2 text-left font-medium">Metric</th>
                  <th className="py-2 text-right font-medium text-cyan-300">{a.team}</th>
                  <th className="py-2 text-right font-medium text-amber-300">{b.team}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {tableRows.map((row) => (
                  <tr key={row.label}>
                    <td className="py-2 text-slate-400">{row.label}</td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {row.valA}
                    </td>
                    <td className="py-2 text-right font-medium text-slate-100 tabular-nums">
                      {row.valB}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <ChartCard
          title="Match Outcomes & Win Percentage"
          subtitle="Matches played, wins, losses, and decided win rate (%)"
          badge="Records"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={matchMetricsData} margin={{ top: 10, right: 12, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="metric" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(6, 182, 212, 0.08)' }} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="teamA" name={a.team} fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="teamB" name={b.team} fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Scoring, Boundaries & Wickets Volume"
          subtitle="Average innings score, sixes, fours, and total wickets taken"
          badge="Volume"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={volumeMetricsData} margin={{ top: 10, right: 12, left: -6, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="metric" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(20, 184, 166, 0.08)' }} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="teamA" name={a.team} fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="teamB" name={b.team} fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Run Rate & Economy Rate Efficiency"
          subtitle="Dedicated runs-per-over scale comparing scoring tempo and bowling containment"
          badge="RPO Scale"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rateMetricsData} margin={{ top: 10, right: 12, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="metric" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} domain={[0, 'auto']} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`${Number(value).toFixed(2)} RPO`, 'Rate']}
                  cursor={{ fill: 'rgba(20, 184, 166, 0.08)' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="teamA" name={a.team} fill="#06b6d4" radius={[4, 4, 0, 0]} maxBarSize={72} />
                <Bar dataKey="teamB" name={b.team} fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={72} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </section>
  )
}
