import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TeamSeasonPerformanceItem } from '../../types/teams'
import { ChartCard } from '../common/ChartCard'

interface TeamHistoricalChartsProps {
  teamName: string
  history: TeamSeasonPerformanceItem[]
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

export function TeamHistoricalCharts({ teamName, history }: TeamHistoricalChartsProps) {
  const isEmpty = history.length === 0

  return (
    <section className="space-y-4" aria-label="Historical Team Performance">
      <div>
        <h3 className="text-sm font-semibold text-white">
          Historical Performance by Season — {teamName}
        </h3>
        <p className="text-xs text-slate-400">
          Season-by-season wins, losses, win percentage (excluding ties &amp; no-results), total runs, average innings score, and run-rate trajectory.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* 1 & 2: Wins and Losses by Season */}
        <ChartCard
          title="Wins & Losses by Season"
          subtitle="Green bars = wins, Red bars = losses"
          badge="Match Results"
          isEmpty={isEmpty}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history} margin={{ top: 10, right: 12, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="season" tick={AXIS_TICK} angle={-35} textAnchor="end" height={48} interval="preserveStartEnd" minTickGap={12} />
                <YAxis tick={AXIS_TICK} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="wins" name="Wins" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="losses" name="Losses" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* 3: Season-wise Win Percentage */}
        <ChartCard
          title="Season-wise Win Percentage"
          subtitle="Wins ÷ (Wins + Losses) × 100 — excludes ties and no-results"
          badge="Win %"
          isEmpty={isEmpty}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history} margin={{ top: 10, right: 16, left: -10, bottom: 20 }}>
                <defs>
                  <linearGradient id="teamWinPctGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="season" tick={AXIS_TICK} angle={-35} textAnchor="end" height={48} interval="preserveStartEnd" minTickGap={12} />
                <YAxis tick={AXIS_TICK} domain={[0, 100]} unit="%" />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, _name, props) => [
                    `${Number(value).toFixed(2)}% (${props.payload.wins}W/${props.payload.decided_matches} decided)`,
                    'Win %',
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Area
                  type="monotone"
                  dataKey="win_percentage"
                  name="Win Percentage (%)"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  fill="url(#teamWinPctGrad)"
                  dot={{ r: 3.5, fill: '#06b6d4' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* 4: Team Total Runs by Season */}
        <ChartCard
          title="Total Runs Scored by Season"
          subtitle="Aggregate regular-innings runs scored per season"
          badge="Volume"
          isEmpty={isEmpty}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history} margin={{ top: 10, right: 12, left: -6, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="season" tick={AXIS_TICK} angle={-35} textAnchor="end" height={48} interval="preserveStartEnd" minTickGap={12} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`${Number(value).toLocaleString()} runs`, 'Total Runs']}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="total_runs" name="Total Regular Runs" fill="#14b8a6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* 5 & 6: Average Innings Score & Run-Rate Trends */}
        <ChartCard
          title="Average Innings Score & Run-Rate Trends"
          subtitle="Dual-axis trend comparing mean innings total and batting run rate (RPO)"
          badge="Scoring & Tempo"
          isEmpty={isEmpty}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history} margin={{ top: 10, right: 8, left: -8, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="season" tick={AXIS_TICK} angle={-35} textAnchor="end" height={48} interval="preserveStartEnd" minTickGap={12} />
                <YAxis yAxisId="left" tick={AXIS_TICK} domain={['auto', 'auto']} />
                <YAxis yAxisId="right" orientation="right" tick={AXIS_TICK} domain={['auto', 'auto']} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="avg_innings_score"
                  name="Avg Innings Score"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#06b6d4' }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="run_rate"
                  name="Run Rate (RPO)"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#f59e0b' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </section>
  )
}
