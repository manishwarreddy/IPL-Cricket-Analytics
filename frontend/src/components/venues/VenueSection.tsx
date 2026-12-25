import { ArrowDownUp, Info, MapPin, Shield, Trophy, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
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
import type { VenueAnalyticsResponse } from '../../types/venuesToss'
import { ChartCard } from '../common/ChartCard'
import { KpiCard } from '../common/KpiCard'

interface VenueSectionProps {
  data: VenueAnalyticsResponse
  rawVenueCount: number
  normalizedVenueCount: number
  selectedVenue: string
  onSelectVenue: (venue: string) => void
}

type VenueSortKey =
  | 'venue'
  | 'matches'
  | 'avg_first_innings'
  | 'avg_second_innings'
  | 'highest_total'
  | 'batting_first_win_pct'
  | 'chasing_win_pct'
  | 'wins_by_runs'
  | 'wins_by_wickets'

const TOOLTIP_STYLE = {
  backgroundColor: '#070d1a',
  border: '1px solid #1e293b',
  borderRadius: '0.5rem',
  color: '#f8fafc',
  fontSize: '12px',
}

const AXIS_TICK = { fill: '#94a3b8', fontSize: 11 }
const GRID_STROKE = '#1e293b'

function shortVenueLabel(name: string): string {
  return name.split(',')[0].replace('International Cricket Stadium', 'Stadium').replace('Cricket Stadium', 'Stadium').slice(0, 22)
}

export function VenueSection({
  data,
  rawVenueCount,
  normalizedVenueCount,
  selectedVenue,
  onSelectVenue,
}: VenueSectionProps) {
  const { kpis } = data
  const [sortKey, setSortKey] = useState<VenueSortKey>('matches')
  const [sortDesc, setSortDesc] = useState<boolean>(true)
  const [showMappings, setShowMappings] = useState<boolean>(false)

  const sortedVenues = useMemo(() => {
    const copy = [...data.venue_table]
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
  }, [data.venue_table, sortKey, sortDesc])

  const handleSort = (key: VenueSortKey) => {
    if (sortKey === key) {
      setSortDesc((prev) => !prev)
    } else {
      setSortKey(key)
      setSortDesc(key !== 'venue')
    }
  }

  const topScoringChartData = data.top_scoring_venues.map((v) => ({
    ...v,
    shortName: shortVenueLabel(v.venue),
  }))

  const batVsChaseChartData = data.top_scoring_venues.slice(0, 10).map((v) => ({
    shortName: shortVenueLabel(v.venue),
    venue: v.venue,
    batting_first_wins: v.batting_first_wins,
    chasing_wins: v.chasing_wins,
    decided_matches: v.decided_matches,
  }))

  const chasingRankData = data.highest_chasing_venues.map((v) => ({
    ...v,
    shortName: shortVenueLabel(v.venue),
  }))

  const columns: { key: VenueSortKey; label: string; align: 'left' | 'right' }[] = [
    { key: 'venue', label: 'Venue', align: 'left' },
    { key: 'matches', label: 'Matches', align: 'right' },
    { key: 'avg_first_innings', label: 'Avg 1st Inn', align: 'right' },
    { key: 'avg_second_innings', label: 'Avg 2nd Inn', align: 'right' },
    { key: 'highest_total', label: 'Highest', align: 'right' },
    { key: 'wins_by_runs', label: 'Bat-1st (Runs)', align: 'right' },
    { key: 'wins_by_wickets', label: 'Chase (Wkts)', align: 'right' },
    { key: 'batting_first_win_pct', label: 'Bat-1st %', align: 'right' },
    { key: 'chasing_win_pct', label: 'Chase %', align: 'right' },
  ]

  return (
    <div className="space-y-5">
      {/* Venue KPI Row */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          title="Total Matches"
          value={kpis.total_matches.toLocaleString()}
          subtitle={`${kpis.decided_matches} decided · ${kpis.ties} ties · ${kpis.no_results} NR`}
          accent="cyan"
          icon={<MapPin className="h-4 w-4" />}
        />
        <KpiCard
          title="Avg 1st Innings"
          value={kpis.avg_first_innings_score !== null ? kpis.avg_first_innings_score.toFixed(1) : 'N/A'}
          subtitle="Regular innings mean"
          accent="teal"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          title="Avg 2nd Innings"
          value={kpis.avg_second_innings_score !== null ? kpis.avg_second_innings_score.toFixed(1) : 'N/A'}
          subtitle="Chasing innings mean"
          accent="cyan"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          title="Highest Total"
          value={kpis.highest_innings_total !== null ? kpis.highest_innings_total.toString() : 'N/A'}
          subtitle={kpis.highest_total_detail ?? 'No innings recorded'}
          accent="amber"
          icon={<Trophy className="h-4 w-4" />}
        />
        <KpiCard
          title="Batting-First Wins"
          value={kpis.batting_first_win_pct !== null ? `${kpis.batting_first_win_pct.toFixed(1)}%` : 'N/A'}
          subtitle={`${kpis.batting_first_wins} wins by runs (n=${kpis.decided_matches})`}
          accent="teal"
          icon={<Shield className="h-4 w-4" />}
        />
        <KpiCard
          title="Chasing Wins"
          value={kpis.chasing_win_pct !== null ? `${kpis.chasing_win_pct.toFixed(1)}%` : 'N/A'}
          subtitle={`${kpis.chasing_wins} wins by wickets (n=${kpis.decided_matches})`}
          accent="green"
          icon={<Shield className="h-4 w-4" />}
        />
      </div>

      {/* Primary Charts Grid (2x2) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Average First-Innings Score by Venue"
          subtitle={`Top scoring grounds (min ${data.min_matches_applied} matches in current scope)`}
          badge="Scoring"
          isEmpty={topScoringChartData.length === 0}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topScoringChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} domain={['auto', 'auto']} />
                <YAxis type="category" dataKey="shortName" width={145} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, _name, props) => [
                    `${Number(value).toFixed(1)} avg (2nd: ${props.payload.avg_second_innings ?? '—'}, High: ${props.payload.highest_total ?? '—'}, n=${props.payload.matches})`,
                    props.payload.venue,
                  ]}
                />
                <Bar dataKey="avg_first_innings" name="Avg 1st Innings" fill="#06b6d4" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Batting-First vs Chasing Wins by Venue"
          subtitle="Decided matches only (wins by runs vs wins by wickets)"
          badge="Outcomes"
          isEmpty={batVsChaseChartData.length === 0}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={batVsChaseChartData} margin={{ top: 8, right: 12, left: -12, bottom: 38 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  angle={-30}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={AXIS_TICK} allowDecimals={false} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  labelFormatter={(_label, payload) => payload?.[0]?.payload?.venue ?? ''}
                />
                <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="batting_first_wins" name="Batting First (Runs)" stackId="a" fill="#06b6d4" />
                <Bar dataKey="chasing_wins" name="Chasing (Wickets)" stackId="a" fill="#10b981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Season-wise Venue Scoring Trends"
          subtitle={
            selectedVenue
              ? `1st vs 2nd innings average at ${selectedVenue}`
              : 'Average 1st vs 2nd innings scores across IPL seasons'
          }
          badge="Trend"
          isEmpty={data.season_trends.length === 0}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.season_trends} margin={{ top: 8, right: 14, left: -10, bottom: 20 }}>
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
                <YAxis tick={AXIS_TICK} domain={['auto', 'auto']} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Line type="monotone" dataKey="avg_first_innings" name="Avg 1st Innings" stroke="#06b6d4" strokeWidth={2} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="avg_second_innings" name="Avg 2nd Innings" stroke="#14b8a6" strokeWidth={2} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Innings Score Distribution"
          subtitle="Count of 1st and 2nd regular innings totals per score band"
          badge="Distribution"
          isEmpty={data.score_distribution.length === 0}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.score_distribution} margin={{ top: 8, right: 12, left: -10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="bucket" tick={AXIS_TICK} />
                <YAxis tick={AXIS_TICK} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="first_innings" name="1st Innings" fill="#06b6d4" radius={[3, 3, 0, 0]} />
                <Bar dataKey="second_innings" name="2nd Innings" fill="#14b8a6" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Highest Chasing Success Venues */}
      <ChartCard
        title="Venues with Highest Chasing Success Rate"
        subtitle={`Decided matches won chasing (min ${data.min_matches_applied} matches)`}
        badge="Chasing %"
        isEmpty={chasingRankData.length === 0}
      >
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chasingRankData} margin={{ top: 8, right: 14, left: 6, bottom: 52 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis
                dataKey="shortName"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                angle={-25}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={AXIS_TICK} domain={[0, 100]} unit="%" />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value, _name, props) => [
                  `${Number(value).toFixed(1)}% (${props.payload.chasing_wins}/${props.payload.decided_matches} decided)`,
                  props.payload.venue,
                ]}
              />
              <Bar dataKey="chasing_win_pct" name="Chasing Win %" fill="#10b981" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Venue Normalization Disclosure & Sortable Table */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Venue Performance Table ({sortedVenues.length} venues)
            </h3>
            <p className="text-xs text-slate-400">
              {rawVenueCount} source venue names normalized to {normalizedVenueCount} distinct grounds. Click a venue to filter.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMappings((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#060b16] px-2.5 py-1.5 text-xs text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300"
          >
            <Info className="h-3.5 w-3.5" />
            {showMappings ? 'Hide' : 'View'} Normalization Map ({data.normalization_mappings.length})
          </button>
        </div>

        {showMappings && (
          <div className="rounded-lg border border-slate-800 bg-[#070d1a] p-3 text-xs">
            <p className="mb-2 font-medium text-cyan-300">
              Documented Venue Name Mappings (original source CSV names preserved unchanged)
            </p>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {data.normalization_mappings.map((m) => (
                <div key={m.original_name} className="rounded border border-slate-800/80 bg-[#0b1324] px-2.5 py-2">
                  <p className="text-slate-300">
                    <span className="text-amber-300">{m.original_name}</span>
                    {' → '}
                    <span className="text-teal-300">{m.normalized_name}</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{m.reason}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
              <tr>
                {columns.map((col) => (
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
              {sortedVenues.map((row) => {
                const isActive = row.venue === selectedVenue
                return (
                  <tr
                    key={row.venue}
                    className={isActive ? 'bg-cyan-500/10 text-white' : 'hover:bg-slate-800/35'}
                  >
                    <td className="px-2.5 py-2 font-medium">
                      <button
                        type="button"
                        onClick={() => onSelectVenue(row.venue)}
                        className="text-left text-cyan-300 hover:underline"
                      >
                        {row.venue}
                      </button>
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums">{row.matches}</td>
                    <td className="px-2.5 py-2 text-right tabular-nums">
                      {row.avg_first_innings !== null ? row.avg_first_innings.toFixed(1) : '—'}
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums">
                      {row.avg_second_innings !== null ? row.avg_second_innings.toFixed(1) : '—'}
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums text-amber-300">
                      {row.highest_total ?? '—'}
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums">{row.wins_by_runs}</td>
                    <td className="px-2.5 py-2 text-right tabular-nums">{row.wins_by_wickets}</td>
                    <td className="px-2.5 py-2 text-right tabular-nums">
                      {row.batting_first_win_pct !== null ? `${row.batting_first_win_pct.toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-2.5 py-2 text-right tabular-nums text-emerald-400">
                      {row.chasing_win_pct !== null ? `${row.chasing_win_pct.toFixed(1)}%` : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
