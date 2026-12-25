import {
  CalendarRange,
  Filter,
  Flame,
  RotateCcw,
  Shield,
  Trophy,
  UserCheck,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { KpiCard } from '../components/common/KpiCard'
import {
  EmptyState,
  ErrorState,
  OverviewLoadingSkeleton,
} from '../components/common/StateFeedback'
import { InsightsSection } from '../components/overview/InsightsSection'
import { OverviewChartsGrid } from '../components/overview/OverviewChartsGrid'
import { fetchOverview, fetchOverviewFilters } from '../services/api'
import type { FilterOptions, OverviewResponse } from '../types/overview'

export function OverviewPage() {
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    seasons: [],
    teams: [],
  })
  const [selectedSeason, setSelectedSeason] = useState<string>('')
  const [selectedTeam, setSelectedTeam] = useState<string>('')

  const [data, setData] = useState<OverviewResponse | null>(null)
  const [loadedKey, setLoadedKey] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const currentKey = `${selectedSeason}|${selectedTeam}|${reloadTick}`
  const loading = loadedKey !== currentKey && error === null

  useEffect(() => {
    const controller = new AbortController()
    fetchOverviewFilters(controller.signal)
      .then((opts) => setFilterOptions(opts))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    fetchOverview(
      {
        season: selectedSeason || null,
        team: selectedTeam || null,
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
        setError(err instanceof Error ? err.message : 'Failed to load overview data')
        setLoadedKey(currentKey)
      })

    return () => controller.abort()
  }, [selectedSeason, selectedTeam, reloadTick, currentKey])

  const hasActiveFilters = Boolean(selectedSeason || selectedTeam)

  const handleSeasonChange = useCallback((value: string) => {
    setError(null)
    setSelectedSeason(value)
  }, [])

  const handleTeamChange = useCallback((value: string) => {
    setError(null)
    setSelectedTeam(value)
  }, [])

  const handleClearFilters = useCallback(() => {
    setError(null)
    setSelectedSeason('')
    setSelectedTeam('')
  }, [])

  const kpis = data?.kpis

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <section
        aria-label="Overview Filters"
        className="flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-[#0b1324] p-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-cyan-300 uppercase">
            <Filter className="h-4 w-4" />
            <span>Filters</span>
          </div>

          <div className="flex flex-col gap-1 sm:flex-row sm:items-center">
            <label htmlFor="season-filter" className="sr-only">
              Season
            </label>
            <select
              id="season-filter"
              value={selectedSeason}
              onChange={(e) => handleSeasonChange(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">All Seasons (2007/08 – 2026)</option>
              {filterOptions.seasons.map((season) => (
                <option key={season} value={season}>
                  Season {season}
                </option>
              ))}
            </select>

            <label htmlFor="team-filter" className="sr-only">
              Team
            </label>
            <select
              id="team-filter"
              value={selectedTeam}
              onChange={(e) => handleTeamChange(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">All Franchises (15 Teams)</option>
              {filterOptions.teams.map((team) => (
                <option key={team} value={team}>
                  {team}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Filters
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="rounded-md border border-slate-800 bg-[#060b16] px-2.5 py-1">
            Scope:{' '}
            <strong className="font-medium text-slate-200">
              {selectedSeason || 'All Seasons'}
            </strong>
            {' · '}
            <strong className="font-medium text-cyan-300">
              {selectedTeam || 'All Teams'}
            </strong>
          </span>
        </div>
      </section>

      {/* Main Content */}
      {loading ? (
        <OverviewLoadingSkeleton />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setError(null)
            setReloadTick((prev) => prev + 1)
          }}
        />
      ) : !data || kpis?.total_matches === 0 ? (
        <EmptyState
          title="No matches found for the selected filter combination"
          description="This franchise did not compete in the selected IPL season. Reset filters to view full league telemetry."
          onReset={hasActiveFilters ? handleClearFilters : undefined}
        />
      ) : (
        <>
          {/* 6 KPI Cards */}
          <section aria-label="Overview KPIs">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <KpiCard
                title="Total IPL Matches"
                value={kpis!.total_matches.toLocaleString()}
                subtitle={
                  selectedTeam
                    ? `Fixtures involving ${selectedTeam}`
                    : 'All matches in ipl_matches.csv'
                }
                badge="Matches"
                accent="cyan"
                icon={<Trophy className="h-4 w-4" />}
              />

              <KpiCard
                title="Total Deliveries"
                value={kpis!.regular_deliveries.toLocaleString()}
                subtitle={`Regular innings (+ ${kpis!.super_over_deliveries.toLocaleString()} Super Over = ${kpis!.total_deliveries_all.toLocaleString()} total)`}
                badge="Excl. Super Overs"
                accent="teal"
                icon={<Zap className="h-4 w-4" />}
              />

              <KpiCard
                title="Number of Seasons"
                value={kpis!.seasons_count.toLocaleString()}
                subtitle={
                  selectedSeason
                    ? `Filtered to ${selectedSeason}`
                    : 'IPL editions from 2007/08 to 2026'
                }
                badge="Editions"
                accent="cyan"
                icon={<CalendarRange className="h-4 w-4" />}
              />

              <KpiCard
                title="Number of Franchises"
                value={kpis!.franchises_count.toLocaleString()}
                subtitle={
                  selectedTeam
                    ? selectedTeam
                    : 'Standardized IPL franchises across dataset'
                }
                badge="Teams"
                accent="teal"
                icon={<Shield className="h-4 w-4" />}
              />

              <KpiCard
                title="Registered Players"
                value={
                  hasActiveFilters
                    ? kpis!.active_ipl_players_count.toLocaleString()
                    : kpis!.registered_players_count.toLocaleString()
                }
                subtitle={
                  hasActiveFilters
                    ? `Active IPL squad players in scope (${kpis!.registered_players_count.toLocaleString()} in global register)`
                    : `${kpis!.active_ipl_players_count.toLocaleString()} active IPL squad players in ipl_match_players.csv`
                }
                badge={hasActiveFilters ? 'Filtered Squads' : 'Global Register'}
                accent="green"
                icon={<UserCheck className="h-4 w-4" />}
              />

              <KpiCard
                title="Total Recorded IPL Runs"
                value={kpis!.regular_runs.toLocaleString()}
                subtitle={`Regular innings only (Excl. Super Overs) · + ${kpis!.super_over_runs.toLocaleString()} Super Over = ${kpis!.total_runs_all.toLocaleString()} all`}
                badge="Super Overs Excluded"
                accent="amber"
                icon={<Flame className="h-4 w-4" />}
              />
            </div>
          </section>

          {/* Key Insights */}
          <InsightsSection insights={data.insights} />

          {/* 6 Recharts Visualizations */}
          <OverviewChartsGrid charts={data.charts} />
        </>
      )}
    </div>
  )
}
