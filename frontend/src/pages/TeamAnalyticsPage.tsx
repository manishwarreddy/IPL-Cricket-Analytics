import {
  Activity,
  Award,
  Crosshair,
  Filter,
  Flame,
  Gauge,
  MinusCircle,
  Percent,
  RotateCcw,
  Shield,
  Slash,
  Trophy,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { KpiCard } from '../components/common/KpiCard'
import {
  EmptyState,
  ErrorState,
  OverviewLoadingSkeleton,
} from '../components/common/StateFeedback'
import { TeamBattingBowlingSection } from '../components/teams/TeamBattingBowlingSection'
import { TeamComparisonSection } from '../components/teams/TeamComparisonSection'
import { TeamHistoricalCharts } from '../components/teams/TeamHistoricalCharts'
import { TeamInsightsSection } from '../components/teams/TeamInsightsSection'
import { TeamPowerplayInningsSection } from '../components/teams/TeamPowerplayInningsSection'
import { fetchTeamAnalytics, fetchTeamsMeta } from '../services/api'
import type { TeamAnalyticsResponse, TeamsMetaResponse } from '../types/teams'

type FranchiseScope = 'all' | 'active2026' | 'historical'

export function TeamAnalyticsPage() {
  const [meta, setMeta] = useState<TeamsMetaResponse | null>(null)
  const [franchiseScope, setFranchiseScope] = useState<FranchiseScope>('all')
  const [selectedTeam, setSelectedTeam] = useState<string>('Mumbai Indians')
  const [selectedSeason, setSelectedSeason] = useState<string>('')
  const [compareTeam, setCompareTeam] = useState<string>('')

  const [data, setData] = useState<TeamAnalyticsResponse | null>(null)
  const [loadedKey, setLoadedKey] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const currentKey = `${selectedTeam}|${selectedSeason}|${compareTeam}|${reloadTick}`
  const loading = loadedKey !== currentKey && error === null

  useEffect(() => {
    const controller = new AbortController()
    fetchTeamsMeta(controller.signal)
      .then((res) => setMeta(res))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchTeamAnalytics(
      {
        team: selectedTeam,
        season: selectedSeason || null,
        compareTeam: compareTeam || null,
      },
      controller.signal,
    )
      .then((res) => {
        setData(res)
        setError(null)
        setLoadedKey(currentKey)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Failed to load team analytics')
        setLoadedKey(currentKey)
      })

    return () => controller.abort()
  }, [selectedTeam, selectedSeason, compareTeam, reloadTick, currentKey])

  const scopedTeams = useMemo(() => {
    const all = meta?.teams ?? []
    if (franchiseScope === 'active2026') return all.filter((t) => t.is_active_2026)
    if (franchiseScope === 'historical') return all.filter((t) => !t.is_active_2026)
    return all
  }, [meta, franchiseScope])

  const active2026Teams = useMemo(
    () => scopedTeams.filter((t) => t.is_active_2026),
    [scopedTeams],
  )
  const historicalTeams = useMemo(
    () => scopedTeams.filter((t) => !t.is_active_2026),
    [scopedTeams],
  )

  const allActive2026 = useMemo(
    () => (meta?.teams ?? []).filter((t) => t.is_active_2026 && t.name !== selectedTeam),
    [meta, selectedTeam],
  )
  const allHistorical = useMemo(
    () => (meta?.teams ?? []).filter((t) => !t.is_active_2026 && t.name !== selectedTeam),
    [meta, selectedTeam],
  )

  const handleScopeChange = useCallback(
    (scope: FranchiseScope) => {
      setError(null)
      setFranchiseScope(scope)
      if (!meta) return
      const candidates =
        scope === 'active2026'
          ? meta.teams.filter((t) => t.is_active_2026)
          : scope === 'historical'
            ? meta.teams.filter((t) => !t.is_active_2026)
            : meta.teams
      if (candidates.length > 0 && !candidates.some((t) => t.name === selectedTeam)) {
        setSelectedTeam(candidates[0].name)
        if (compareTeam === candidates[0].name) {
          setCompareTeam('')
        }
      }
    },
    [meta, selectedTeam, compareTeam],
  )

  const handleTeamChange = useCallback(
    (team: string) => {
      setError(null)
      setSelectedTeam(team)
      if (compareTeam === team) {
        setCompareTeam('')
      }
    },
    [compareTeam],
  )

  const handleClearFilters = useCallback(() => {
    setError(null)
    setFranchiseScope('all')
    setSelectedSeason('')
    setCompareTeam('')
  }, [])

  const hasFilters = Boolean(selectedSeason || compareTeam || franchiseScope !== 'all')
  const kpis = data?.kpis

  return (
    <div className="space-y-6">
      {/* Filter & Selector Bar */}
      <section
        aria-label="Team Analytics Controls"
        className="space-y-3 rounded-xl border border-slate-800/90 bg-[#0b1324] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-cyan-400" />
            <span className="text-xs font-semibold tracking-wide text-cyan-300 uppercase">
              Franchise &amp; Season Controls
            </span>
          </div>

          {/* 2026 Active vs Historical Toggle */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Franchise era filter">
            {(
              [
                { id: 'all', label: `All Franchises (${meta?.teams.length ?? 15})` },
                { id: 'active2026', label: `2026 Active (${meta?.active_2026_count ?? 10})` },
                { id: 'historical', label: `Historical (${meta?.historical_count ?? 5})` },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleScopeChange(btn.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  franchiseScope === btn.id
                    ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                    : 'border-slate-800 bg-[#060b16] text-slate-400 hover:text-slate-200'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {/* Primary Team Selector */}
          <div className="flex flex-col gap-1">
            <label htmlFor="primary-team-select" className="text-[11px] font-medium text-slate-400">
              Primary Franchise
            </label>
            <select
              id="primary-team-select"
              value={selectedTeam}
              onChange={(e) => handleTeamChange(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              {active2026Teams.length > 0 && (
                <optgroup label="2026 Participating Franchises (10)">
                  {active2026Teams.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} ({t.total_matches} matches)
                    </option>
                  ))}
                </optgroup>
              )}
              {historicalTeams.length > 0 && (
                <optgroup label="Historical IPL Franchises (5)">
                  {historicalTeams.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} ({t.first_season}–{t.last_season})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {/* Season Filter */}
          <div className="flex flex-col gap-1">
            <label htmlFor="team-season-filter" className="text-[11px] font-medium text-slate-400">
              Season Filter
            </label>
            <select
              id="team-season-filter"
              value={selectedSeason}
              onChange={(e) => {
                setError(null)
                setSelectedSeason(e.target.value)
              }}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">All Seasons (2007/08 – 2026)</option>
              {(meta?.seasons ?? []).map((season) => (
                <option key={season} value={season}>
                  Season {season}
                </option>
              ))}
            </select>
          </div>

          {/* Comparison Team Selector */}
          <div className="flex flex-col gap-1">
            <label htmlFor="compare-team-select" className="text-[11px] font-medium text-slate-400">
              Compare With Franchise
            </label>
            <select
              id="compare-team-select"
              value={compareTeam}
              onChange={(e) => {
                setError(null)
                setCompareTeam(e.target.value)
              }}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">None (Single Team View)</option>
              {allActive2026.length > 0 && (
                <optgroup label="2026 Participating Franchises">
                  {allActive2026.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {allHistorical.length > 0 && (
                <optgroup label="Historical Franchises">
                  {allHistorical.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {/* Clear Filters & Status */}
          <div className="flex items-end justify-between gap-2">
            {hasFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear Filters
              </button>
            ) : (
              <div className="w-full rounded-lg border border-slate-800 bg-[#060b16] px-3 py-2 text-center text-xs text-slate-400">
                All Seasons · Full History
              </div>
            )}
          </div>
        </div>
      </section>

      {loading ? (
        <OverviewLoadingSkeleton label="Loading team analytics" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setError(null)
            setReloadTick((t) => t + 1)
          }}
        />
      ) : !data || !kpis || kpis.matches_played === 0 ? (
        <EmptyState
          title={`${selectedTeam} has no matches in ${selectedSeason ? `Season ${selectedSeason}` : 'this filter'}`}
          description="Select another season or reset filters to inspect full franchise performance across the IPL dataset."
          onReset={hasFilters ? handleClearFilters : undefined}
        />
      ) : (
        <>
          {/* Selected Franchise Banner + 10 Performance KPIs */}
          <section aria-label="Team Performance KPIs" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold tracking-tight text-white">
                  {kpis.team}
                </h2>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    kpis.is_active_2026
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  {kpis.is_active_2026 ? '2026 Participating Franchise' : 'Historical Franchise'}
                </span>
              </div>
              <span className="text-xs text-slate-400">
                Scope: {selectedSeason ? `Season ${selectedSeason}` : 'All IPL Seasons'} · Regular Innings
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
              <KpiCard
                title="Matches Played"
                value={kpis.matches_played.toLocaleString()}
                subtitle={`${kpis.decided_matches.toLocaleString()} decided fixtures`}
                accent="cyan"
                icon={<Shield className="h-4 w-4" />}
              />
              <KpiCard
                title="Matches Won"
                value={kpis.wins.toLocaleString()}
                subtitle="Regular-time match wins"
                accent="green"
                icon={<Trophy className="h-4 w-4" />}
              />
              <KpiCard
                title="Matches Lost"
                value={kpis.losses.toLocaleString()}
                subtitle="Decided defeats"
                accent="red"
                icon={<XCircle className="h-4 w-4" />}
              />
              <KpiCard
                title="Ties"
                value={kpis.ties.toLocaleString()}
                subtitle="Super Over / tied games"
                accent="amber"
                icon={<Slash className="h-4 w-4" />}
              />
              <KpiCard
                title="No Results"
                value={kpis.no_results.toLocaleString()}
                subtitle="Abandoned / rain-affected"
                accent="amber"
                icon={<MinusCircle className="h-4 w-4" />}
              />
              <KpiCard
                title="Win Percentage"
                value={`${kpis.win_percentage.toFixed(2)}%`}
                subtitle={`Excludes ${kpis.ties} ties & ${kpis.no_results} NR`}
                badge="Decided Only"
                accent="cyan"
                icon={<Percent className="h-4 w-4" />}
              />
              <KpiCard
                title="Total Runs Scored"
                value={kpis.total_runs_scored.toLocaleString()}
                subtitle={`${data.batting.innings_count.toLocaleString()} regular innings`}
                accent="teal"
                icon={<Flame className="h-4 w-4" />}
              />
              <KpiCard
                title="Total Wickets Taken"
                value={kpis.total_wickets_taken.toLocaleString()}
                subtitle={`${kpis.bowling_wickets.toLocaleString()} bowler-credited`}
                accent="teal"
                icon={<Crosshair className="h-4 w-4" />}
              />
              <KpiCard
                title="Avg Innings Score"
                value={kpis.avg_innings_score.toFixed(2)}
                subtitle="Mean regular-innings total"
                accent="cyan"
                icon={<Award className="h-4 w-4" />}
              />
              <KpiCard
                title="Batting Run Rate"
                value={`${kpis.run_rate.toFixed(2)} RPO`}
                subtitle={`${data.batting.overs_faced.toLocaleString()} overs faced`}
                accent="green"
                icon={<Gauge className="h-4 w-4" />}
              />
            </div>
          </section>

          {/* Team Comparison Section */}
          {data.comparison ? (
            <TeamComparisonSection comparison={data.comparison} />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-700/80 bg-[#0b1324]/70 px-5 py-4">
              <div className="flex items-center gap-3">
                <Activity className="h-4 w-4 text-cyan-400" />
                <p className="text-xs text-slate-300">
                  Select a second team in <strong className="text-white">Compare With Franchise</strong> above to view side-by-side KPIs, Head-to-Head record, and Recharts comparison graphs.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setCompareTeam(
                    selectedTeam === 'Chennai Super Kings'
                      ? 'Mumbai Indians'
                      : 'Chennai Super Kings',
                  )
                }
                className="rounded-lg border border-cyan-500/30 bg-cyan-500/12 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
              >
                Quick Compare vs{' '}
                {selectedTeam === 'Chennai Super Kings'
                  ? 'Mumbai Indians'
                  : 'Chennai Super Kings'}
              </button>
            </div>
          )}

          {/* Team Insights */}
          <TeamInsightsSection
            insights={data.insights}
            seasonFilter={data.season_filter}
          />

          {/* Team Historical Performance */}
          <TeamHistoricalCharts
            teamName={kpis.team}
            history={data.historical_by_season}
          />

          {/* Batting & Bowling Analysis */}
          <TeamBattingBowlingSection
            teamName={kpis.team}
            batting={data.batting}
            bowling={data.bowling}
          />

          {/* Team Powerplay & Innings Analysis + Sortable Table */}
          <TeamPowerplayInningsSection
            selectedTeam={kpis.team}
            phaseBreakdown={data.phase_breakdown}
            leagueTeams={data.league_powerplay_and_teams}
          />
        </>
      )}
    </div>
  )
}
