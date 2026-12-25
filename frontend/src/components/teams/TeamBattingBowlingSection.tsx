import { Crosshair, Flame } from 'lucide-react'
import type { TeamBattingStats, TeamBowlingStats } from '../../types/teams'

interface TeamBattingBowlingSectionProps {
  teamName: string
  batting: TeamBattingStats
  bowling: TeamBowlingStats
}

interface StatRowProps {
  label: string
  value: string
  hint?: string
}

function StatRow({ label, value, hint }: StatRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-800/70 py-2.5 last:border-b-0">
      <div>
        <span className="text-xs text-slate-300">{label}</span>
        {hint && <p className="text-[11px] text-slate-500">{hint}</p>}
      </div>
      <span className="text-sm font-semibold text-white tabular-nums">{value}</span>
    </div>
  )
}

export function TeamBattingBowlingSection({
  teamName,
  batting,
  bowling,
}: TeamBattingBowlingSectionProps) {
  return (
    <section className="space-y-4" aria-label="Batting and Bowling Analysis">
      <div>
        <h3 className="text-sm font-semibold text-white">
          Batting &amp; Bowling Analysis — {teamName}
        </h3>
        <p className="text-xs text-slate-400">
          Cricket-specific aggregations from regular-innings deliveries (excludes Super Overs).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Batting Panel */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-5">
          <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/25 bg-cyan-500/10 text-cyan-400">
                <Flame className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Batting Profile</h4>
                <p className="text-[11px] text-slate-400">
                  {batting.innings_count.toLocaleString()} innings · {batting.overs_faced.toLocaleString()} overs faced
                </p>
              </div>
            </div>
            <span className="rounded border border-cyan-500/25 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-300">
              {batting.run_rate.toFixed(2)} RPO
            </span>
          </div>

          <div className="divide-y divide-slate-800/50">
            <StatRow
              label="Total Runs"
              value={batting.total_runs.toLocaleString()}
              hint={`${batting.runs_off_bat.toLocaleString()} bat runs + ${batting.extras.toLocaleString()} extras`}
            />
            <StatRow
              label="Average Runs per Innings"
              value={batting.avg_runs_per_innings.toFixed(2)}
              hint={`Across ${batting.innings_count.toLocaleString()} regular innings`}
            />
            <StatRow
              label="Fours & Sixes"
              value={`${batting.fours.toLocaleString()} × 4s · ${batting.sixes.toLocaleString()} × 6s`}
              hint={`${batting.total_boundaries.toLocaleString()} total boundary shots`}
            />
            <StatRow
              label="Boundary Percentage"
              value={`${batting.boundary_percentage.toFixed(2)}%`}
              hint="Share of total runs scored via 4s and 6s"
            />
            <StatRow
              label="Powerplay Scoring (Overs 1–6)"
              value={`${batting.powerplay_runs.toLocaleString()} runs`}
              hint={`Avg ${batting.avg_powerplay_score.toFixed(1)} / innings · ${batting.powerplay_run_rate.toFixed(2)} RPO · ${batting.powerplay_boundaries.toLocaleString()} boundaries`}
            />
            <StatRow
              label="Death-Over Scoring (Overs 16–20)"
              value={`${batting.death_runs.toLocaleString()} runs`}
              hint={`Death run rate: ${batting.death_run_rate.toFixed(2)} RPO`}
            />
          </div>
        </div>

        {/* Bowling Panel */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-5">
          <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-500/25 bg-teal-500/10 text-teal-400">
                <Crosshair className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Bowling Profile</h4>
                <p className="text-[11px] text-slate-400">
                  {bowling.overs_bowled.toLocaleString()} overs bowled ({bowling.legal_balls_bowled.toLocaleString()} legal balls)
                </p>
              </div>
            </div>
            <span className="rounded border border-teal-500/25 bg-teal-500/10 px-2 py-0.5 text-[11px] font-medium text-teal-300">
              {bowling.economy_rate.toFixed(2)} Econ
            </span>
          </div>

          <div className="divide-y divide-slate-800/50">
            <StatRow
              label="Wickets (Bowler-Credited)"
              value={bowling.wickets.toLocaleString()}
              hint={`${bowling.total_dismissals.toLocaleString()} total opposition dismissals incl. run-outs`}
            />
            <StatRow
              label="Runs Conceded"
              value={bowling.runs_conceded.toLocaleString()}
              hint="Uses bowler_runs_conceded (excludes byes & leg-byes)"
            />
            <StatRow
              label="Economy Rate"
              value={`${bowling.economy_rate.toFixed(2)} RPO`}
              hint="Runs conceded per legal 6-ball over"
            />
            <StatRow
              label="Bowling Average"
              value={bowling.bowling_average.toFixed(2)}
              hint="Runs conceded per bowler-credited wicket"
            />
            <StatRow
              label="Bowling Strike Rate"
              value={bowling.bowling_strike_rate.toFixed(2)}
              hint="Legal balls bowled per bowler-credited wicket"
            />
            <StatRow
              label="Phase Wickets (PP / Middle / Death)"
              value={`${bowling.powerplay_wickets.toLocaleString()} / ${bowling.middle_wickets.toLocaleString()} / ${bowling.death_wickets.toLocaleString()}`}
              hint="Bowler-credited wickets across Overs 1–6, 7–15, and 16–20"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
