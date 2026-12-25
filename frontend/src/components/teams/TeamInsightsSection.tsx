import { Award, Flame, Gauge, Percent, TrendingUp, Trophy, Zap } from 'lucide-react'
import type { TeamInsightItem } from '../../types/teams'

interface TeamInsightsSectionProps {
  insights: TeamInsightItem[]
  seasonFilter: string | null
}

const ICON_BY_KEY: Record<string, typeof Trophy> = {
  most_successful_team: Trophy,
  best_win_percentage: Percent,
  highest_scoring_team: TrendingUp,
  best_avg_innings_score: Award,
  highest_run_rate: Gauge,
  most_powerplay_runs: Zap,
  most_death_runs: Flame,
}

export function TeamInsightsSection({
  insights,
  seasonFilter,
}: TeamInsightsSectionProps) {
  if (insights.length === 0) {
    return null
  }

  return (
    <section className="space-y-3" aria-label="Team Analytical Insights">
      <div>
        <h3 className="text-sm font-semibold text-white">
          Franchise Leaderboard Insights ({seasonFilter ? `Season ${seasonFilter}` : 'All-Time IPL'})
        </h3>
        <p className="text-xs text-slate-400">
          Comparative leaders computed dynamically across all participating franchises with explicit sample sizes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {insights.map((item) => {
          const Icon = ICON_BY_KEY[item.key] ?? Trophy
          return (
            <div
              key={item.key}
              className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0b1324] p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-400">
                    {item.title}
                  </span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-500/25 bg-cyan-500/10 text-cyan-400">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold text-white leading-snug">
                  {item.team}
                </p>
                <span
                  className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    item.is_active_2026
                      ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/25'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {item.is_active_2026 ? '2026 Active' : 'Historical'}
                </span>
              </div>

              <div className="mt-3 border-t border-slate-800/80 pt-2.5">
                <span className="inline-block rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-medium text-teal-300">
                  {item.metric_type}
                </span>
                <p className="mt-1.5 text-sm font-bold text-cyan-300 tabular-nums">
                  {item.primary_value}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400 leading-relaxed">
                  {item.sample_detail}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
