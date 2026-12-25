import { Award, Flame, MapPin, TrendingUp, Trophy } from 'lucide-react'
import type { OverviewInsights } from '../../types/overview'

interface InsightsSectionProps {
  insights: OverviewInsights
}

export function InsightsSection({ insights }: InsightsSectionProps) {
  const cards = [
    insights.most_successful_team
      ? {
          title: 'Most Successful Team by Wins',
          metricType: 'Total & Win %',
          accent: 'text-cyan-400 border-cyan-500/25 bg-cyan-500/10',
          icon: Trophy,
          headline: insights.most_successful_team.team,
          primary: `${insights.most_successful_team.wins.toLocaleString()} total wins`,
          secondary: `${insights.most_successful_team.win_pct}% win rate across ${insights.most_successful_team.matches_played.toLocaleString()} matches`,
        }
      : null,
    insights.highest_scoring_season
      ? {
          title: 'Highest-Scoring Season',
          metricType: 'Total & Average',
          accent: 'text-teal-400 border-teal-500/25 bg-teal-500/10',
          icon: TrendingUp,
          headline: `Season ${insights.highest_scoring_season.season}`,
          primary: `${insights.highest_scoring_season.total_runs.toLocaleString()} total regular runs`,
          secondary: `${insights.highest_scoring_season.avg_first_innings_score.toFixed(1)} avg 1st-innings score (${insights.highest_scoring_season.matches} matches)`,
        }
      : null,
    insights.highest_scoring_player
      ? {
          title: 'Highest-Scoring Player',
          metricType: 'Total & Strike Rate',
          accent: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/10',
          icon: Award,
          headline: insights.highest_scoring_player.player,
          primary: `${insights.highest_scoring_player.total_runs.toLocaleString()} total bat runs`,
          secondary: `${insights.highest_scoring_player.strike_rate.toFixed(2)} strike rate across ${insights.highest_scoring_player.balls_faced.toLocaleString()} balls faced`,
        }
      : null,
    insights.most_frequent_venue
      ? {
          title: 'Most Frequently Used Venue',
          metricType: 'Total & Share %',
          accent: 'text-amber-400 border-amber-500/25 bg-amber-500/10',
          icon: MapPin,
          headline: insights.most_frequent_venue.venue,
          primary: `${insights.most_frequent_venue.matches.toLocaleString()} total matches hosted`,
          secondary: `${insights.most_frequent_venue.city} • ${insights.most_frequent_venue.share_pct}% of filtered matches`,
        }
      : null,
    insights.highest_run_rate_phase
      ? {
          title: 'Highest Run-Rate Innings Phase',
          metricType: 'Average Rate & Total',
          accent: 'text-cyan-300 border-cyan-500/25 bg-cyan-500/10',
          icon: Flame,
          headline: `${insights.highest_run_rate_phase.phase} (${insights.highest_run_rate_phase.overs_label})`,
          primary: `${insights.highest_run_rate_phase.run_rate.toFixed(2)} avg runs per over`,
          secondary: `${insights.highest_run_rate_phase.total_runs.toLocaleString()} cumulative runs in this phase`,
        }
      : null,
  ].filter((c): c is NonNullable<typeof c> => c !== null)

  if (cards.length === 0) {
    return null
  }

  return (
    <section className="space-y-3" aria-label="Key Data Insights">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">Key Analytical Insights</h3>
          <p className="text-xs text-slate-400">
            Computed dynamically from filtered datasets — aggregate totals, averages, and percentages are labeled separately.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.title}
              className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0b1324] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-400">
                    {card.title}
                  </span>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${card.accent}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-semibold text-white leading-snug">
                  {card.headline}
                </p>
              </div>

              <div className="mt-3 border-t border-slate-800/80 pt-2.5">
                <span className="inline-block rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-medium text-teal-300">
                  {card.metricType}
                </span>
                <p className="mt-1.5 text-xs font-medium text-cyan-300">
                  {card.primary}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400 leading-relaxed">
                  {card.secondary}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
