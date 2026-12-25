import {
  Activity,
  AlertCircle,
  Award,
  Crosshair,
  Flame,
  Gauge,
  Hash,
  Percent,
  Shield,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react'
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
import type { PlayerProfileResponse } from '../../types/players'
import { ChartCard } from '../common/ChartCard'
import { KpiCard } from '../common/KpiCard'

interface PlayerProfileSectionProps {
  profile: PlayerProfileResponse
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

export function PlayerProfileSection({ profile }: PlayerProfileSectionProps) {
  const { batting: bat, bowling: bowl, consistency } = profile

  return (
    <div className="space-y-6">
      {/* Player Identity Header */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#0b1324] p-5 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-white">
              {profile.player}
            </h2>
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/12 px-2.5 py-0.5 text-xs font-medium text-cyan-300">
              {profile.role}
            </span>
            {profile.player_of_match_awards > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                <Trophy className="h-3 w-3" />
                {profile.player_of_match_awards} POTM Award{profile.player_of_match_awards > 1 ? 's' : ''}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Franchises: {profile.teams_played.length > 0 ? profile.teams_played.join(' · ') : 'None in scope'}
            {' · '}
            Seasons: {profile.seasons_played.length} ({profile.seasons_played[0] ?? '—'} to {profile.seasons_played[profile.seasons_played.length - 1] ?? '—'})
          </p>
        </div>

        <div className="text-xs text-slate-400">
          Scope:{' '}
          <strong className="text-slate-200">
            {profile.season_filter ? `Season ${profile.season_filter}` : 'All Seasons'}
          </strong>
          {' · '}
          <strong className="text-cyan-300">
            {profile.team_filter ?? 'All Franchises'}
          </strong>
        </div>
      </div>

      {/* 12 Player Overview KPI Cards */}
      <section aria-label="Player Overview KPIs" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Player Batting &amp; Appearance KPIs</h3>
          <span className="text-[11px] text-slate-400">
            Official cricket rules: Batting Avg excludes Not Outs &amp; Retired Hurt · Balls Faced excludes Wides, includes No-Balls
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          <KpiCard
            title="Matches Played"
            value={bat.matches_played.toLocaleString()}
            subtitle="Appearances in playing XI"
            accent="cyan"
            icon={<Shield className="h-4 w-4" />}
          />
          <KpiCard
            title="Innings Played"
            value={bat.innings_played.toLocaleString()}
            subtitle={`${bat.not_outs} not out · ${bat.dismissals} outs`}
            accent="teal"
            icon={<Activity className="h-4 w-4" />}
          />
          <KpiCard
            title="Total Runs"
            value={bat.total_runs.toLocaleString()}
            subtitle={`${bat.boundary_percentage.toFixed(1)}% via boundaries`}
            accent="cyan"
            icon={<Flame className="h-4 w-4" />}
          />
          <KpiCard
            title="Highest Score"
            value={`${bat.highest_score}${bat.highest_score_not_out ? '*' : ''}`}
            subtitle={bat.highest_score_not_out ? 'Unbeaten innings' : 'Dismissed innings'}
            accent="green"
            icon={<Award className="h-4 w-4" />}
          />
          <KpiCard
            title="Batting Average"
            value={bat.batting_average !== null ? bat.batting_average.toFixed(2) : 'N/A'}
            subtitle={bat.dismissals > 0 ? `${bat.total_runs} / ${bat.dismissals} outs` : 'No dismissals recorded'}
            accent="teal"
            icon={<TrendingUp className="h-4 w-4" />}
          />
          <KpiCard
            title="Strike Rate"
            value={bat.strike_rate.toFixed(2)}
            subtitle="Runs per 100 balls faced"
            accent="green"
            icon={<Gauge className="h-4 w-4" />}
          />
          <KpiCard
            title="Fours (4s)"
            value={bat.fours.toLocaleString()}
            subtitle={`${(bat.fours * 4).toLocaleString()} runs`}
            accent="cyan"
            icon={<Zap className="h-4 w-4" />}
          />
          <KpiCard
            title="Sixes (6s)"
            value={bat.sixes.toLocaleString()}
            subtitle={`${(bat.sixes * 6).toLocaleString()} runs`}
            accent="teal"
            icon={<Flame className="h-4 w-4" />}
          />
          <KpiCard
            title="Half-Centuries"
            value={bat.half_centuries.toLocaleString()}
            subtitle="Innings scores 50–99"
            accent="green"
            icon={<Target className="h-4 w-4" />}
          />
          <KpiCard
            title="Centuries"
            value={bat.centuries.toLocaleString()}
            subtitle="Innings scores 100+"
            accent="amber"
            icon={<Trophy className="h-4 w-4" />}
          />
          <KpiCard
            title="Ducks"
            value={bat.ducks.toLocaleString()}
            subtitle="Dismissed for 0 runs"
            accent="red"
            icon={<AlertCircle className="h-4 w-4" />}
          />
          <KpiCard
            title="Balls Faced"
            value={bat.balls_faced.toLocaleString()}
            subtitle="Excl. wides, incl. no-balls"
            accent="cyan"
            icon={<Hash className="h-4 w-4" />}
          />
        </div>
      </section>

      {/* Consistency & Innings Distribution + Phase Batting */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Batting Consistency & Innings Score Distribution"
          subtitle={`Mean ${consistency.mean_innings_score.toFixed(1)} · Median ${consistency.median_innings_score.toFixed(1)} · Std Dev ${consistency.std_dev_score.toFixed(1)} · 30+ in ${consistency.thirty_plus_pct}% of innings · Dot Balls ${consistency.dot_ball_pct}%`}
          badge="Distribution"
          isEmpty={profile.innings_distribution.length === 0}
          emptyMessage="No batting innings recorded in this scope."
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={profile.innings_distribution}
                margin={{ top: 10, right: 12, left: -12, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="bucket" tick={{ fill: '#94a3b8', fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={40} />
                <YAxis tick={AXIS_TICK} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(6, 182, 212, 0.08)' }} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="count" name="Innings Count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Batting by Innings Phase"
          subtitle="Runs and Strike Rate across Powerplay (1–6), Middle (7–15), and Death (16–20)"
          badge="Phase Splits"
          isEmpty={profile.phase_batting.every((p) => p.balls_faced === 0)}
          emptyMessage="No batting deliveries in this scope."
        >
          <div className="space-y-4">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={profile.phase_batting} margin={{ top: 10, right: 12, left: -8, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                  <XAxis dataKey="phase" tick={AXIS_TICK} />
                  <YAxis yAxisId="left" tick={AXIS_TICK} />
                  <YAxis yAxisId="right" orientation="right" tick={AXIS_TICK} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                  <Bar yAxisId="left" dataKey="runs" name="Runs" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                  <Bar yAxisId="right" dataKey="strike_rate" name="Strike Rate" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {profile.phase_batting.map((p) => (
                <div key={p.phase} className="rounded-lg border border-slate-800/80 bg-[#070d1a] p-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold text-white">{p.phase}</span>
                    <span className="text-[11px] text-slate-400">{p.overs_label}</span>
                  </div>
                  <p className="mt-1 text-cyan-300 font-medium">
                    {p.runs.toLocaleString()} runs · SR {p.strike_rate.toFixed(1)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {p.balls_faced} balls · {p.fours}×4s · {p.sixes}×6s · {p.dismissals} outs
                  </p>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Season-wise Batting Runs & Strike Rate */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Player Runs by Season"
          subtitle="Aggregate bat runs per IPL edition"
          badge="Season Runs"
          isEmpty={profile.season_batting.length === 0}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profile.season_batting} margin={{ top: 10, right: 12, left: -10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="season" tick={AXIS_TICK} angle={-35} textAnchor="end" height={48} interval="preserveStartEnd" minTickGap={12} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(val, _name, props) => [
                    `${Number(val).toLocaleString()} runs (${props.payload.innings} inn, HS ${props.payload.highest_score})`,
                    'Runs',
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Bar dataKey="runs" name="Runs Scored" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Player Strike Rate by Season"
          subtitle="Scoring tempo per 100 balls faced across seasons"
          badge="Strike Rate Trend"
          isEmpty={profile.season_batting.length === 0}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={profile.season_batting} margin={{ top: 10, right: 16, left: -10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="season" tick={AXIS_TICK} angle={-35} textAnchor="end" height={48} interval="preserveStartEnd" minTickGap={12} />
                <YAxis tick={AXIS_TICK} domain={['auto', 'auto']} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                <Line
                  type="monotone"
                  dataKey="strike_rate"
                  name="Strike Rate"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#10b981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Bowling Profile & Trends */}
      <section aria-label="Player Bowling Analytics" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Bowling Profile &amp; Trends</h3>
          <span className="text-[11px] text-slate-400">
            Bowler-credited wickets only (caught, bowled, lbw, c&amp;b, stumped, hit wicket) · Legal balls used for Economy &amp; Strike Rate
          </span>
        </div>

        {!bowl.has_bowling_records ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-[#0b1324] px-6 py-8 text-center">
            <p className="text-sm font-medium text-slate-200">
              No recorded bowling deliveries for {profile.player}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              This player has 0 overs bowled in the selected dataset scope; bowling averages, economy rates, and wicket charts are intentionally omitted rather than fabricated.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
              <KpiCard
                title="Wickets"
                value={bowl.wickets.toLocaleString()}
                subtitle={`${bowl.innings_bowled} bowling innings`}
                accent="teal"
                icon={<Crosshair className="h-4 w-4" />}
              />
              <KpiCard
                title="Runs Conceded"
                value={bowl.runs_conceded.toLocaleString()}
                subtitle={`${bowl.legal_balls_bowled.toLocaleString()} legal balls (${bowl.overs_bowled} ov)`}
                accent="cyan"
                icon={<Hash className="h-4 w-4" />}
              />
              <KpiCard
                title="Economy Rate"
                value={bowl.economy_rate !== null ? bowl.economy_rate.toFixed(2) : 'N/A'}
                subtitle="Runs conceded per legal over"
                accent="green"
                icon={<Gauge className="h-4 w-4" />}
              />
              <KpiCard
                title="Bowling Average"
                value={bowl.bowling_average !== null ? bowl.bowling_average.toFixed(2) : 'N/A'}
                subtitle={bowl.wickets > 0 ? 'Runs per wicket' : '0 wickets taken'}
                accent="cyan"
                icon={<Percent className="h-4 w-4" />}
              />
              <KpiCard
                title="Bowling Strike Rate"
                value={bowl.bowling_strike_rate !== null ? bowl.bowling_strike_rate.toFixed(2) : 'N/A'}
                subtitle={`Best: ${bowl.best_bowling_figures ?? '—'} · 4W: ${bowl.four_wicket_hauls} · 5W: ${bowl.five_wicket_hauls}`}
                accent="amber"
                icon={<Award className="h-4 w-4" />}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
              <ChartCard
                title="Season-wise Wickets"
                subtitle="Bowler-credited wickets per edition"
                badge="Wickets"
                isEmpty={profile.season_bowling.length === 0}
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={profile.season_bowling} margin={{ top: 10, right: 8, left: -16, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                      <XAxis dataKey="season" tick={AXIS_TICK} angle={-35} textAnchor="end" height={46} interval="preserveStartEnd" minTickGap={12} />
                      <YAxis tick={AXIS_TICK} allowDecimals={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="wickets" name="Wickets" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard
                title="Economy Rate Trend"
                subtitle="Runs conceded per legal over across seasons"
                badge="Economy"
                isEmpty={profile.season_bowling.length === 0}
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={profile.season_bowling} margin={{ top: 10, right: 10, left: -14, bottom: 20 }}>
                      <defs>
                        <linearGradient id="playerEconGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                      <XAxis dataKey="season" tick={AXIS_TICK} angle={-35} textAnchor="end" height={46} interval="preserveStartEnd" minTickGap={12} />
                      <YAxis tick={AXIS_TICK} domain={['auto', 'auto']} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Area
                        type="monotone"
                        dataKey="economy_rate"
                        name="Economy Rate"
                        stroke="#06b6d4"
                        strokeWidth={2.5}
                        fill="url(#playerEconGrad)"
                        dot={{ r: 3, fill: '#06b6d4' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard
                title="Bowling by Innings Phase"
                subtitle="Wickets & economy across Powerplay, Middle, Death"
                badge="Phase Bowling"
                isEmpty={profile.phase_bowling.every((p) => p.legal_balls === 0)}
              >
                <div className="space-y-3">
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={profile.phase_bowling} margin={{ top: 8, right: 8, left: -14, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                        <XAxis dataKey="phase" tick={AXIS_TICK} />
                        <YAxis tick={AXIS_TICK} allowDecimals={false} />
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                        <Bar dataKey="wickets" name="Wickets" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {profile.phase_bowling.map((pb) => (
                      <div key={pb.phase} className="flex items-center justify-between rounded border border-slate-800/80 bg-[#070d1a] px-2.5 py-1.5">
                        <span className="text-slate-300">{pb.phase}</span>
                        <span className="text-cyan-300 tabular-nums">
                          {pb.wickets} wkts · Econ {pb.economy_rate !== null ? pb.economy_rate.toFixed(2) : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </ChartCard>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
