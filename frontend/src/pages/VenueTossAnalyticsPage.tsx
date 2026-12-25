import { Coins, Filter, MapPin, RotateCcw, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  EmptyState,
  ErrorState,
  OverviewLoadingSkeleton,
} from '../components/common/StateFeedback'
import { TossSection } from '../components/venues/TossSection'
import { VenueSection } from '../components/venues/VenueSection'
import {
  fetchTossAnalytics,
  fetchVenueAnalytics,
  fetchVenuesMeta,
} from '../services/api'
import type {
  TossAnalyticsResponse,
  VenueAnalyticsResponse,
  VenuesMetaResponse,
} from '../types/venuesToss'

type ActiveTab = 'venues' | 'toss'

export function VenueTossAnalyticsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('venues')
  const [meta, setMeta] = useState<VenuesMetaResponse | null>(null)

  const [selectedSeason, setSelectedSeason] = useState<string>('')
  const [selectedVenue, setSelectedVenue] = useState<string>('')
  const [selectedTeam, setSelectedTeam] = useState<string>('')
  const [venueSearch, setVenueSearch] = useState<string>('')
  const [minMatches, setMinMatches] = useState<number>(10)

  const [venueData, setVenueData] = useState<VenueAnalyticsResponse | null>(null)
  const [tossData, setTossData] = useState<TossAnalyticsResponse | null>(null)
  const [loadedKey, setLoadedKey] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState<number>(0)

  const currentKey = `${selectedSeason}|${selectedVenue}|${selectedTeam}|${minMatches}|${reloadTick}`
  const loading = loadedKey !== currentKey && error === null

  useEffect(() => {
    const controller = new AbortController()
    fetchVenuesMeta(controller.signal)
      .then((res) => setMeta(res))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const params = {
      season: selectedSeason || null,
      venue: selectedVenue || null,
      team: selectedTeam || null,
      minMatches,
    }

    Promise.all([
      fetchVenueAnalytics(params, controller.signal),
      fetchTossAnalytics(params, controller.signal),
    ])
      .then(([vRes, tRes]) => {
        setVenueData(vRes)
        setTossData(tRes)
        setError(null)
        setLoadedKey(currentKey)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Failed to load venue & toss analytics')
        setLoadedKey(currentKey)
      })

    return () => controller.abort()
  }, [selectedSeason, selectedVenue, selectedTeam, minMatches, reloadTick, currentKey])

  const filteredVenueOptions = useMemo(() => {
    const all = meta?.venues ?? []
    const q = venueSearch.trim().toLowerCase()
    if (!q) return all
    return all.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.original_names.some((orig) => orig.toLowerCase().includes(q)),
    )
  }, [meta, venueSearch])

  const hasFilters = Boolean(selectedSeason || selectedVenue || selectedTeam || venueSearch)

  const handleClearFilters = useCallback(() => {
    setError(null)
    setSelectedSeason('')
    setSelectedVenue('')
    setSelectedTeam('')
    setVenueSearch('')
    setMinMatches(10)
  }, [])

  return (
    <div className="space-y-5">
      {/* Shared Filter Bar */}
      <section
        aria-label="Venue and Toss Filters"
        className="space-y-3 rounded-xl border border-slate-800/90 bg-[#0b1324] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-cyan-400" />
            <span className="text-xs font-semibold tracking-wide text-cyan-300 uppercase">
              Shared Venue &amp; Toss Filters
            </span>
          </div>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="Venue and Toss Views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'venues'}
              onClick={() => setActiveTab('venues')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'venues'
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-800 bg-[#060b16] text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              Venue Analytics
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'toss'}
              onClick={() => setActiveTab('toss')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'toss'
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-800 bg-[#060b16] text-slate-400 hover:text-slate-200'
              }`}
            >
              <Coins className="h-3.5 w-3.5" />
              Toss Analytics
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Venue Search */}
          <div className="flex flex-col gap-1">
            <label htmlFor="venue-search" className="text-[11px] font-medium text-slate-400">
              Search Venue / City
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                id="venue-search"
                type="text"
                value={venueSearch}
                onChange={(e) => setVenueSearch(e.target.value)}
                placeholder="e.g. Wankhede, Delhi..."
                className="w-full rounded-lg border border-slate-700 bg-[#060b16] py-2 pr-3 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Venue Selector */}
          <div className="flex flex-col gap-1">
            <label htmlFor="venue-select" className="text-[11px] font-medium text-slate-400">
              Venue ({filteredVenueOptions.length})
            </label>
            <select
              id="venue-select"
              value={selectedVenue}
              onChange={(e) => {
                setError(null)
                setSelectedVenue(e.target.value)
              }}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">All Normalized Venues ({meta?.normalized_venue_count ?? 36})</option>
              {filteredVenueOptions.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.matches})
                </option>
              ))}
            </select>
          </div>

          {/* Season Filter */}
          <div className="flex flex-col gap-1">
            <label htmlFor="vt-season-filter" className="text-[11px] font-medium text-slate-400">
              Season
            </label>
            <select
              id="vt-season-filter"
              value={selectedSeason}
              onChange={(e) => {
                setError(null)
                setSelectedSeason(e.target.value)
              }}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">All Seasons</option>
              {(meta?.seasons ?? []).map((s) => (
                <option key={s} value={s}>
                  Season {s}
                </option>
              ))}
            </select>
          </div>

          {/* Team Filter */}
          <div className="flex flex-col gap-1">
            <label htmlFor="vt-team-filter" className="text-[11px] font-medium text-slate-400">
              Team
            </label>
            <select
              id="vt-team-filter"
              value={selectedTeam}
              onChange={(e) => {
                setError(null)
                setSelectedTeam(e.target.value)
              }}
              className="rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">All Franchises</option>
              {(meta?.teams ?? []).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Min Matches & Clear */}
          <div className="flex flex-col gap-1">
            <label htmlFor="vt-min-matches" className="text-[11px] font-medium text-slate-400">
              Min Matches (Rankings)
            </label>
            <div className="flex gap-1.5">
              <select
                id="vt-min-matches"
                value={minMatches}
                onChange={(e) => {
                  setError(null)
                  setMinMatches(Number(e.target.value))
                }}
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#060b16] px-2.5 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                {[5, 10, 15, 25, 40].map((v) => (
                  <option key={v} value={v}>
                    {v}+ matches
                  </option>
                ))}
              </select>
              {hasFilters && (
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
      </section>

      {loading ? (
        <OverviewLoadingSkeleton label="Loading venue and toss analytics" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setError(null)
            setReloadTick((t) => t + 1)
          }}
        />
      ) : !venueData || !tossData || venueData.kpis.total_matches === 0 ? (
        <EmptyState
          title="No matches found for the selected venue, season, and team"
          description="Try clearing one or more filters to view venue scoring and toss outcome distributions."
          onReset={hasFilters ? handleClearFilters : undefined}
        />
      ) : activeTab === 'venues' ? (
        <VenueSection
          data={venueData}
          rawVenueCount={meta?.raw_venue_count ?? 41}
          normalizedVenueCount={meta?.normalized_venue_count ?? 36}
          selectedVenue={selectedVenue}
          onSelectVenue={(v) => {
            setError(null)
            setSelectedVenue(v)
          }}
        />
      ) : (
        <TossSection data={tossData} />
      )}
    </div>
  )
}
