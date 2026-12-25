import {
  ArrowLeftRight,
  Award,
  Filter,
  RotateCcw,
  Search,
  User,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  EmptyState,
  ErrorState,
  OverviewLoadingSkeleton,
} from '../components/common/StateFeedback'
import { PlayerComparisonSection } from '../components/players/PlayerComparisonSection'
import { PlayerDirectoryPanel } from '../components/players/PlayerDirectoryPanel'
import { PlayerLeaderboardsSection } from '../components/players/PlayerLeaderboardsSection'
import { PlayerProfileSection } from '../components/players/PlayerProfileSection'
import {
  fetchOverviewFilters,
  fetchPlayerComparison,
  fetchPlayerDirectory,
  fetchPlayerLeaderboards,
  fetchPlayerProfile,
} from '../services/api'
import type { FilterOptions } from '../types/overview'
import type {
  PlayerComparisonResponse,
  PlayerDirectoryResponse,
  PlayerLeaderboardsResponse,
  PlayerProfileResponse,
} from '../types/players'

type PlayerTab = 'profile' | 'leaderboards' | 'compare'

const ROLE_OPTIONS = ['All', 'Batter', 'Bowler', 'All-Rounder', 'Squad Only'] as const

export function PlayerAnalyticsPage() {
  const [activeTab, setActiveTab] = useState<PlayerTab>('profile')
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    seasons: [],
    teams: [],
  })

  // Filters & search
  const [searchInput, setSearchInput] = useState<string>('')
  const [debouncedSearch, setDebouncedSearch] = useState<string>('')
  const [selectedSeason, setSelectedSeason] = useState<string>('')
  const [selectedTeam, setSelectedTeam] = useState<string>('')
  const [selectedRole, setSelectedRole] = useState<string>('All')
  const [dirPage, setDirPage] = useState<number>(1)

  // Player selection & comparison
  const [selectedPlayer, setSelectedPlayer] = useState<string>('V Kohli')
  const [comparePlayerA, setComparePlayerA] = useState<string>('V Kohli')
  const [comparePlayerB, setComparePlayerB] = useState<string>('MS Dhoni')
  const [allPlayerNames, setAllPlayerNames] = useState<string[]>([
    'V Kohli',
    'MS Dhoni',
    'JJ Bumrah',
    'Rashid Khan',
  ])

  // Leaderboard thresholds
  const [minInnings, setMinInnings] = useState<number>(15)
  const [minBalls, setMinBalls] = useState<number>(150)
  const [minOvers, setMinOvers] = useState<number>(20)

  // Data states
  const [directory, setDirectory] = useState<PlayerDirectoryResponse | null>(null)
  const [profile, setProfile] = useState<PlayerProfileResponse | null>(null)
  const [profileLoadedKey, setProfileLoadedKey] = useState<string>('')
  const [profileError, setProfileError] = useState<string | null>(null)

  const [leaderboards, setLeaderboards] = useState<PlayerLeaderboardsResponse | null>(null)
  const [lbLoadedKey, setLbLoadedKey] = useState<string>('')
  const [lbError, setLbError] = useState<string | null>(null)

  const [comparison, setComparison] = useState<PlayerComparisonResponse | null>(null)
  const [cmpLoadedKey, setCmpLoadedKey] = useState<string>('')
  const [reloadTick, setReloadTick] = useState<number>(0)

  const profileKey = `${selectedPlayer}|${selectedSeason}|${selectedTeam}|${reloadTick}`
  const profileLoading = profileLoadedKey !== profileKey && profileError === null

  const lbKey = `${selectedSeason}|${selectedTeam}|${minInnings}|${minBalls}|${minOvers}|${reloadTick}`
  const lbLoading = lbLoadedKey !== lbKey && lbError === null

  const cmpKey = `${comparePlayerA}|${comparePlayerB}|${selectedSeason}|${selectedTeam}|${reloadTick}`
  const cmpLoading = cmpLoadedKey !== cmpKey

  // Debounce search query
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput)
      setDirPage(1)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  // Load filter dropdowns & full player selector list once
  useEffect(() => {
    const controller = new AbortController()
    fetchOverviewFilters(controller.signal)
      .then((opts) => setFilterOptions(opts))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
      })

    // Load full player list (812 players across 5 pages of 200)
    Promise.all([
      fetchPlayerDirectory({ page: 1, pageSize: 200 }, controller.signal),
      fetchPlayerDirectory({ page: 2, pageSize: 200 }, controller.signal),
      fetchPlayerDirectory({ page: 3, pageSize: 200 }, controller.signal),
      fetchPlayerDirectory({ page: 4, pageSize: 200 }, controller.signal),
      fetchPlayerDirectory({ page: 5, pageSize: 200 }, controller.signal),
    ])
      .then((pages) => {
        const names = pages.flatMap((p) => p.items.map((i) => i.name))
        if (names.length > 0) {
          setAllPlayerNames(names.sort((a, b) => a.localeCompare(b)))
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
      })

    return () => controller.abort()
  }, [])

  // Load directory table matching current filters
  useEffect(() => {
    const controller = new AbortController()
    fetchPlayerDirectory(
      {
        search: debouncedSearch || undefined,
        season: selectedSeason || null,
        team: selectedTeam || null,
        role: selectedRole,
        page: dirPage,
        pageSize: 12,
      },
      controller.signal,
    )
      .then((res) => setDirectory(res))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
      })
    return () => controller.abort()
  }, [debouncedSearch, selectedSeason, selectedTeam, selectedRole, dirPage])

  // Load active player profile
  useEffect(() => {
    const controller = new AbortController()
    fetchPlayerProfile(
      {
        player: selectedPlayer,
        season: selectedSeason || null,
        team: selectedTeam || null,
      },
      controller.signal,
    )
      .then((res) => {
        setProfile(res)
        setProfileError(null)
        setProfileLoadedKey(profileKey)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setProfileError(err instanceof Error ? err.message : 'Failed to load player profile')
        setProfileLoadedKey(profileKey)
      })
    return () => controller.abort()
  }, [selectedPlayer, selectedSeason, selectedTeam, reloadTick, profileKey])

  // Load leaderboards when on leaderboards tab (or preload)
  useEffect(() => {
    const controller = new AbortController()
    fetchPlayerLeaderboards(
      {
        season: selectedSeason || null,
        team: selectedTeam || null,
        minInnings,
        minBalls,
        minOvers,
      },
      controller.signal,
    )
      .then((res) => {
        setLeaderboards(res)
        setLbError(null)
        setLbLoadedKey(lbKey)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setLbError(err instanceof Error ? err.message : 'Failed to load leaderboards')
        setLbLoadedKey(lbKey)
      })
    return () => controller.abort()
  }, [selectedSeason, selectedTeam, minInnings, minBalls, minOvers, reloadTick, lbKey])

  // Load comparison when on compare tab
  useEffect(() => {
    if (activeTab !== 'compare') return
    const controller = new AbortController()
    fetchPlayerComparison(
      {
        playerA: comparePlayerA,
        playerB: comparePlayerB,
        season: selectedSeason || null,
        team: selectedTeam || null,
      },
      controller.signal,
    )
      .then((res) => {
        setComparison(res)
        setCmpLoadedKey(cmpKey)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setCmpLoadedKey(cmpKey)
      })
    return () => controller.abort()
  }, [activeTab, comparePlayerA, comparePlayerB, selectedSeason, selectedTeam, reloadTick, cmpKey])

  const handleSelectPlayer = useCallback((name: string) => {
    setProfileError(null)
    setSelectedPlayer(name)
    setActiveTab('profile')
  }, [])

  const handleSelectForCompare = useCallback(
    (name: string) => {
      setComparePlayerA(selectedPlayer)
      setComparePlayerB(name)
      setActiveTab('compare')
    },
    [selectedPlayer],
  )

  const handleClearFilters = useCallback(() => {
    setProfileError(null)
    setLbError(null)
    setSearchInput('')
    setDebouncedSearch('')
    setSelectedSeason('')
    setSelectedTeam('')
    setSelectedRole('All')
    setDirPage(1)
  }, [])

  const hasActiveFilters = Boolean(
    searchInput || selectedSeason || selectedTeam || selectedRole !== 'All',
  )

  return (
    <div className="space-y-6">
      {/* Top Filter & Player Control Panel */}
      <section
        aria-label="Player Analytics Filters"
        className="space-y-3 rounded-xl border border-slate-800/90 bg-[#0b1324] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-cyan-400" />
            <span className="text-xs font-semibold tracking-wide text-cyan-300 uppercase">
              Player Explorer &amp; Filters
            </span>
          </div>

          {/* Quick Reference Players */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400 mr-1">Quick Select:</span>
            {['V Kohli', 'MS Dhoni', 'JJ Bumrah', 'Rashid Khan'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleSelectPlayer(p)}
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                  selectedPlayer === p && activeTab === 'profile'
                    ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                    : 'border-slate-800 bg-[#060b16] text-slate-300 hover:border-teal-500/40 hover:text-teal-300'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {/* Search by Name */}
          <div className="flex flex-col gap-1 lg:col-span-2">
            <label htmlFor="player-search-input" className="text-[11px] font-medium text-slate-400">
              Search Player by Name
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                id="player-search-input"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Type player name (e.g. Kohli, Bumrah)..."
                className="w-full rounded-lg border border-slate-700 bg-[#060b16] py-2 pr-3 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Direct Player Selector */}
          <div className="flex flex-col gap-1">
            <label htmlFor="player-select" className="text-[11px] font-medium text-slate-400">
              Player Selector ({allPlayerNames.length})
            </label>
            <select
              id="player-select"
              value={selectedPlayer}
              onChange={(e) => handleSelectPlayer(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              {allPlayerNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {/* Season Filter */}
          <div className="flex flex-col gap-1">
            <label htmlFor="player-season-filter" className="text-[11px] font-medium text-slate-400">
              Season Filter
            </label>
            <select
              id="player-season-filter"
              value={selectedSeason}
              onChange={(e) => {
                setProfileError(null)
                setLbError(null)
                setSelectedSeason(e.target.value)
                setDirPage(1)
              }}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">All Seasons</option>
              {filterOptions.seasons.map((s) => (
                <option key={s} value={s}>
                  Season {s}
                </option>
              ))}
            </select>
          </div>

          {/* Team Filter */}
          <div className="flex flex-col gap-1">
            <label htmlFor="player-team-filter" className="text-[11px] font-medium text-slate-400">
              Team Filter
            </label>
            <select
              id="player-team-filter"
              value={selectedTeam}
              onChange={(e) => {
                setProfileError(null)
                setLbError(null)
                setSelectedTeam(e.target.value)
                setDirPage(1)
              }}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">All Franchises</option>
              {filterOptions.teams.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Role Filter & Clear */}
          <div className="flex flex-col gap-1">
            <label htmlFor="player-role-filter" className="text-[11px] font-medium text-slate-400">
              Inferred Role Filter
            </label>
            <div className="flex gap-1.5">
              <select
                id="player-role-filter"
                value={selectedRole}
                onChange={(e) => {
                  setSelectedRole(e.target.value)
                  setDirPage(1)
                }}
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#060b16] px-2.5 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  title="Clear filters"
                  aria-label="Clear filters"
                  className="inline-flex shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Player Analytics Views">
            {(
              [
                { id: 'profile', label: 'Player Profile & Phases', icon: User },
                { id: 'leaderboards', label: 'Leaderboards & Advanced', icon: Award },
                { id: 'compare', label: 'Player Comparison', icon: ArrowLeftRight },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                      : 'border-slate-800 bg-[#060b16] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              )
            })}
          </div>

          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <Users className="h-3.5 w-3.5 text-teal-400" />
            Role derived from career balls faced &amp; legal balls bowled
          </span>
        </div>
      </section>

      {/* Paginated Search Directory */}
      <PlayerDirectoryPanel
        directory={directory}
        selectedPlayer={selectedPlayer}
        searchQuery={debouncedSearch}
        onSelectPlayer={handleSelectPlayer}
        onSelectForCompare={handleSelectForCompare}
        onPageChange={setDirPage}
      />

      {/* Active View Body */}
      {activeTab === 'profile' && (
        profileLoading ? (
          <OverviewLoadingSkeleton label="Loading player analytics" />
        ) : profileError ? (
          <ErrorState
            message={profileError}
            onRetry={() => {
              setProfileError(null)
              setReloadTick((t) => t + 1)
            }}
          />
        ) : !profile || profile.batting.matches_played === 0 ? (
          <EmptyState
            title={`No appearances found for ${selectedPlayer}`}
            description="This player did not appear in the selected season/team combination. Clear filters to view full career statistics."
            onReset={hasActiveFilters ? handleClearFilters : undefined}
          />
        ) : (
          <PlayerProfileSection profile={profile} />
        )
      )}

      {activeTab === 'leaderboards' && (
        lbLoading ? (
          <OverviewLoadingSkeleton label="Loading player leaderboards" />
        ) : lbError ? (
          <ErrorState
            message={lbError}
            onRetry={() => {
              setLbError(null)
              setReloadTick((t) => t + 1)
            }}
          />
        ) : !leaderboards ? (
          <EmptyState
            title="No leaderboard records in this filter"
            description="Adjust season, team, or minimum sample thresholds."
            onReset={hasActiveFilters ? handleClearFilters : undefined}
          />
        ) : (
          <PlayerLeaderboardsSection
            leaderboards={leaderboards}
            minInnings={minInnings}
            minBalls={minBalls}
            minOvers={minOvers}
            onChangeMinInnings={setMinInnings}
            onChangeMinBalls={setMinBalls}
            onChangeMinOvers={setMinOvers}
            onSelectPlayer={handleSelectPlayer}
          />
        )
      )}

      {activeTab === 'compare' && (
        <PlayerComparisonSection
          playerAName={comparePlayerA}
          playerBName={comparePlayerB}
          allPlayerNames={allPlayerNames}
          comparison={comparison}
          loading={cmpLoading}
          onChangePlayerA={setComparePlayerA}
          onChangePlayerB={setComparePlayerB}
          onQuickPreset={(a, b) => {
            setComparePlayerA(a)
            setComparePlayerB(b)
          }}
        />
      )}
    </div>
  )
}
