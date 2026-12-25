import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { OverviewCharts, SeasonChampionItem } from '../../types/overview'
import { ChartCard } from '../common/ChartCard'

interface OverviewChartsGridProps {
  charts: OverviewCharts
}

const TOOLTIP_STYLE = {
  backgroundColor: '#070d1a',
  border: '1px solid #1e293b',
  borderRadius: '0.625rem',
  color: '#f8fafc',
  fontSize: '12px',
  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.45)',
}

const AXIS_TICK = { fill: '#94a3b8', fontSize: 11 }
const GRID_STROKE = '#1e293b'

const CHAMPION_COLORS: Record<string, string> = {
  'Mumbai Indians': '#06b6d4',
  'Chennai Super Kings': '#f59e0b',
  'Kolkata Knight Riders': '#8b5cf6',
  'Royal Challengers Bengaluru': '#ef4444',
  'Rajasthan Royals': '#ec4899',
  'Sunrisers Hyderabad': '#f97316',
  'Gujarat Titans': '#14b8a6',
  'Deccan Chargers': '#38bdf8',
}

function getChampionColor(team: string): string {
  return CHAMPION_COLORS[team] ?? '#22d3ee'
}

const PHASE_COLORS = ['#06b6d4', '#14b8a6', '#10b981']

function formatNumber(n: number): string {
  return n.toLocaleString()
}

export function OverviewChartsGrid({ charts }: OverviewChartsGridProps) {
  const championTimelineData = charts.champions_by_season.map((item) => ({
    ...item,
    titleBar: 1,
  }))

  const uniqueChampions = Array.from(
    new Set(charts.champions_by_season.map((c) => c.champion)),
  )

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {/* 1. Matches Played by Season */}
      <ChartCard
        title="Matches Played by Season"
        subtitle="Regular-season & playoff fixtures per IPL edition"
        badge="Count"
        isEmpty={charts.matches_by_season.length === 0}
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={charts.matches_by_season}
              margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis
                dataKey="season"
                tick={AXIS_TICK}
                angle={-35}
                textAnchor="end"
                height={48}
                interval={0}
              />
              <YAxis tick={AXIS_TICK} allowDecimals={false} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: 'rgba(6, 182, 212, 0.08)' }}
                formatter={(value) => [formatNumber(Number(value)), 'Matches']}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
              <Bar
                dataKey="matches"
                name="Matches Played"
                fill="#06b6d4"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* 2. Average First-Innings Score by Season */}
      <ChartCard
        title="Average First-Innings Score by Season"
        subtitle="Mean 1st-innings regular total (excludes Super Overs)"
        badge="Average"
        isEmpty={charts.avg_first_innings_by_season.length === 0}
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={charts.avg_first_innings_by_season}
              margin={{ top: 10, right: 16, left: -8, bottom: 20 }}
            >
              <defs>
                <linearGradient id="firstInningsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis
                dataKey="season"
                tick={AXIS_TICK}
                angle={-35}
                textAnchor="end"
                height={48}
                interval={0}
              />
              <YAxis tick={AXIS_TICK} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value, _name, props) => [
                  `${Number(value).toFixed(1)} runs (${props.payload.innings_count} innings)`,
                  'Avg 1st Innings',
                ]}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
              <Area
                type="monotone"
                dataKey="avg_score"
                name="Avg 1st-Innings Score"
                stroke="#14b8a6"
                strokeWidth={2.5}
                fill="url(#firstInningsGrad)"
                dot={{ r: 3, fill: '#14b8a6', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#2dd4bf' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* 3. Top 10 Teams by Total Runs */}
      <ChartCard
        title="Top 10 Teams by Total Runs"
        subtitle="Cumulative regular-innings runs scored (bat + extras)"
        badge="Aggregate Total"
        isEmpty={charts.top_teams_by_runs.length === 0}
      >
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={charts.top_teams_by_runs}
              layout="vertical"
              margin={{ top: 6, right: 24, left: 10, bottom: 6 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
              <XAxis
                type="number"
                tick={AXIS_TICK}
                tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
              />
              <YAxis
                type="category"
                dataKey="team"
                width={150}
                tick={{ fill: '#cbd5e1', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: 'rgba(6, 182, 212, 0.08)' }}
                formatter={(value, _name, props) => [
                  `${formatNumber(Number(value))} runs (${formatNumber(props.payload.runs_off_bat)} bat, ${formatNumber(props.payload.extras)} extras, ${props.payload.matches} matches)`,
                  'Total Runs',
                ]}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
              <Bar
                dataKey="total_runs"
                name="Total Regular Runs"
                fill="#06b6d4"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* 4. Top 10 Players by Total Runs */}
      <ChartCard
        title="Top 10 Players by Total Runs"
        subtitle="Highest run-scorers off the bat in regular innings"
        badge="Aggregate Total"
        isEmpty={charts.top_players_by_runs.length === 0}
      >
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={charts.top_players_by_runs}
              layout="vertical"
              margin={{ top: 6, right: 24, left: 10, bottom: 6 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
              <XAxis type="number" tick={AXIS_TICK} tickFormatter={formatNumber} />
              <YAxis
                type="category"
                dataKey="player"
                width={120}
                tick={{ fill: '#cbd5e1', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: 'rgba(20, 184, 166, 0.08)' }}
                formatter={(value, _name, props) => [
                  `${formatNumber(Number(value))} runs • SR ${props.payload.strike_rate} • ${props.payload.fours}×4s, ${props.payload.sixes}×6s`,
                  'Bat Runs',
                ]}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
              <Bar
                dataKey="runs"
                name="Runs Scored (Off Bat)"
                fill="#10b981"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* 5. IPL Champions by Season */}
      <ChartCard
        title="IPL Champions by Season"
        subtitle="Season winners determined from each edition's final match"
        badge={`${charts.champions_by_season.length} Titles`}
        isEmpty={charts.champions_by_season.length === 0}
        emptyMessage="No IPL championship titles match the selected season and team filter."
      >
        <div className="space-y-4">
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={championTimelineData}
                margin={{ top: 10, right: 12, left: -24, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="season"
                  tick={AXIS_TICK}
                  angle={-35}
                  textAnchor="end"
                  height={48}
                  interval={0}
                />
                <YAxis tick={false} domain={[0, 1.2]} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const item = payload[0].payload as SeasonChampionItem
                    return (
                      <div style={TOOLTIP_STYLE} className="p-2.5 space-y-1">
                        <p className="font-semibold text-cyan-300">
                          {item.season} Champion: {item.champion}
                        </p>
                        <p className="text-slate-300">Runner-up: {item.runner_up}</p>
                        <p className="text-slate-400">
                          Margin: {item.margin} • {item.final_date}
                        </p>
                        <p className="text-slate-500">{item.venue}</p>
                      </div>
                    )
                  }}
                />
                <Bar dataKey="titleBar" name="Season Champion" radius={[4, 4, 0, 0]}>
                  {championTimelineData.map((entry) => (
                    <Cell
                      key={entry.season}
                      fill={getChampionColor(entry.champion)}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Franchise Color Legend */}
          <div className="flex flex-wrap gap-2 border-t border-slate-800/80 pt-3">
            {uniqueChampions.map((teamName) => (
              <span
                key={teamName}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#070d1a] px-2 py-1 text-[11px] text-slate-300"
              >
                <span
                  className="h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: getChampionColor(teamName) }}
                />
                {teamName}
              </span>
            ))}
          </div>

          {/* Compact Season Ledger */}
          <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#0b1324] text-[11px] text-slate-400">
                <tr>
                  <th className="px-3 py-1.5 font-medium">Season</th>
                  <th className="px-3 py-1.5 font-medium">Champion</th>
                  <th className="px-3 py-1.5 font-medium hidden sm:table-cell">Runner-Up</th>
                  <th className="px-3 py-1.5 font-medium">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {charts.champions_by_season.map((c) => (
                  <tr key={c.season} className="hover:bg-slate-800/30">
                    <td className="px-3 py-1.5 font-medium text-slate-200">{c.season}</td>
                    <td className="px-3 py-1.5 text-cyan-300">{c.champion}</td>
                    <td className="px-3 py-1.5 text-slate-400 hidden sm:table-cell">
                      {c.runner_up}
                    </td>
                    <td className="px-3 py-1.5 text-emerald-400">{c.margin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ChartCard>

      {/* 6. Overall Innings-Phase Run-Rate Comparison */}
      <ChartCard
        title="Overall Innings-Phase Run-Rate Comparison"
        subtitle="Runs per legal over across Powerplay (1–6), Middle (7–15), and Death (16–20)"
        badge="Average Rate"
        isEmpty={charts.phase_run_rates.every((p) => p.legal_balls === 0)}
      >
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={charts.phase_run_rates}
              margin={{ top: 24, right: 20, left: -8, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="phase" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
              <YAxis tick={AXIS_TICK} domain={[0, 'auto']} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: 'rgba(20, 184, 166, 0.08)' }}
                formatter={(value, _name, props) => [
                  `${Number(value).toFixed(2)} RPO (${formatNumber(props.payload.runs)} runs in ${formatNumber(props.payload.overs)} overs • ${props.payload.overs_label})`,
                  'Run Rate',
                ]}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
              <Bar
                dataKey="run_rate"
                name="Run Rate (Runs / Over)"
                fill="#14b8a6"
                radius={[6, 6, 0, 0]}
                maxBarSize={84}
              >
                {charts.phase_run_rates.map((entry, idx) => (
                  <Cell
                    key={entry.phase}
                    fill={PHASE_COLORS[idx % PHASE_COLORS.length]}
                  />
                ))}
                <LabelList
                  dataKey="run_rate"
                  position="top"
                  formatter={(v) => Number(v).toFixed(2)}
                  style={{ fill: '#e2e8f0', fontSize: 12, fontWeight: 600 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  )
}
