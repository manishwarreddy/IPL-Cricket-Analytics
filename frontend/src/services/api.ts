import type {
  ModelPerformanceResponse,
  ModelPredictionsResponse,
} from '../types/modelPerformance'
import type { FilterOptions, HealthStatus, OverviewResponse } from '../types/overview'
import type {
  PlayerComparisonResponse,
  PlayerDirectoryResponse,
  PlayerLeaderboardsResponse,
  PlayerProfileResponse,
} from '../types/players'
import type {
  PredictionMetaResponse,
  PredictionRequest,
  PredictionResponse,
} from '../types/predictions'
import type { TeamAnalyticsResponse, TeamsMetaResponse } from '../types/teams'
import type {
  TossAnalyticsResponse,
  VenueAnalyticsResponse,
  VenuesMetaResponse,
} from '../types/venuesToss'

const DEFAULT_PROD_API_BASE = 'https://ipl-cricket-analytics-1.onrender.com'

function resolveApiBase(): string {
  const raw = String(import.meta.env.VITE_API_BASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '')

  if (raw) {
    return raw
  }

  // Keep empty in local dev so Vite's /api proxy forwards to http://127.0.0.1:8000
  return import.meta.env.DEV ? '' : DEFAULT_PROD_API_BASE
}

const API_BASE = resolveApiBase()

const DEFAULT_GET_TIMEOUT_MS = 30_000
const DEFAULT_POST_TIMEOUT_MS = 45_000
const MAX_GET_RETRIES = 2
const RETRY_DELAYS_MS = [1200, 2500]
const RETRYABLE_STATUSES = new Set([502, 503, 504])

function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE}${normalizedPath}`
}

function createTimeoutController(
  timeoutMs: number,
  externalSignal?: AbortSignal,
): { controller: AbortController; timedOut: () => boolean; cleanup: () => void } {
  const controller = new AbortController()
  let didTimeout = false

  const onExternalAbort = () => controller.abort()
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort()
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  const timer = window.setTimeout(() => {
    didTimeout = true
    controller.abort()
  }, timeoutMs)

  return {
    controller,
    timedOut: () => didTimeout,
    cleanup: () => {
      window.clearTimeout(timer)
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort)
      }
    },
  }
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }
    const timer = window.setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      window.clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true })
    }
  })
}

async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let lastError: unknown

  for (let attempt = 0; attempt <= MAX_GET_RETRIES; attempt += 1) {
    const { controller, timedOut, cleanup } = createTimeoutController(
      DEFAULT_GET_TIMEOUT_MS,
      signal,
    )

    try {
      const response = await fetch(apiUrl(url), { signal: controller.signal })
      if (!response.ok) {
        let detail = `HTTP ${response.status}`
        try {
          const body = await response.json()
          if (body?.detail) {
            detail = String(body.detail)
          }
        } catch {
          // Ignore non-JSON error body
        }

        const retryable = RETRYABLE_STATUSES.has(response.status)
        if (retryable && attempt < MAX_GET_RETRIES) {
          cleanup()
          await sleep(RETRY_DELAYS_MS[attempt] ?? 2500, signal)
          continue
        }
        throw new Error(detail)
      }
      return (await response.json()) as T
    } catch (err) {
      // Propagate caller-initiated aborts immediately without retrying
      if (signal?.aborted) {
        throw err
      }

      const isTransient = timedOut() || err instanceof TypeError
      lastError = timedOut()
        ? new Error('Request timed out while contacting the analytics API.')
        : err

      if (isTransient && attempt < MAX_GET_RETRIES) {
        cleanup()
        await sleep(RETRY_DELAYS_MS[attempt] ?? 2500, signal)
        continue
      }
      throw lastError
    } finally {
      cleanup()
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to reach the analytics API.')
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthStatus> {
  return requestJson<HealthStatus>('/api/health', signal)
}

export function fetchOverviewFilters(signal?: AbortSignal): Promise<FilterOptions> {
  return requestJson<FilterOptions>('/api/overview/filters', signal)
}

export function fetchOverview(
  params: { season?: string | null; team?: string | null },
  signal?: AbortSignal,
): Promise<OverviewResponse> {
  const search = new URLSearchParams()
  if (params.season) {
    search.set('season', params.season)
  }
  if (params.team) {
    search.set('team', params.team)
  }
  const qs = search.toString()
  return requestJson<OverviewResponse>(`/api/overview${qs ? `?${qs}` : ''}`, signal)
}

export function fetchTeamsMeta(signal?: AbortSignal): Promise<TeamsMetaResponse> {
  return requestJson<TeamsMetaResponse>('/api/teams/meta', signal)
}

export function fetchTeamAnalytics(
  params: {
    team: string
    season?: string | null
    compareTeam?: string | null
  },
  signal?: AbortSignal,
): Promise<TeamAnalyticsResponse> {
  const search = new URLSearchParams()
  search.set('team', params.team)
  if (params.season) {
    search.set('season', params.season)
  }
  if (params.compareTeam) {
    search.set('compare_team', params.compareTeam)
  }
  return requestJson<TeamAnalyticsResponse>(`/api/teams/analytics?${search.toString()}`, signal)
}

export function fetchPlayerDirectory(
  params: {
    search?: string
    season?: string | null
    team?: string | null
    role?: string | null
    page?: number
    pageSize?: number
  },
  signal?: AbortSignal,
): Promise<PlayerDirectoryResponse> {
  const search = new URLSearchParams()
  if (params.search) search.set('search', params.search)
  if (params.season) search.set('season', params.season)
  if (params.team) search.set('team', params.team)
  if (params.role && params.role !== 'All') search.set('role', params.role)
  if (params.page) search.set('page', String(params.page))
  if (params.pageSize) search.set('page_size', String(params.pageSize))
  const qs = search.toString()
  return requestJson<PlayerDirectoryResponse>(
    `/api/players/directory${qs ? `?${qs}` : ''}`,
    signal,
  )
}

export function fetchPlayerProfile(
  params: { player: string; season?: string | null; team?: string | null },
  signal?: AbortSignal,
): Promise<PlayerProfileResponse> {
  const search = new URLSearchParams()
  search.set('player', params.player)
  if (params.season) search.set('season', params.season)
  if (params.team) search.set('team', params.team)
  return requestJson<PlayerProfileResponse>(
    `/api/players/profile?${search.toString()}`,
    signal,
  )
}

export function fetchPlayerComparison(
  params: {
    playerA: string
    playerB: string
    season?: string | null
    team?: string | null
  },
  signal?: AbortSignal,
): Promise<PlayerComparisonResponse> {
  const search = new URLSearchParams()
  search.set('player_a', params.playerA)
  search.set('player_b', params.playerB)
  if (params.season) search.set('season', params.season)
  if (params.team) search.set('team', params.team)
  return requestJson<PlayerComparisonResponse>(
    `/api/players/compare?${search.toString()}`,
    signal,
  )
}

export function fetchPlayerLeaderboards(
  params: {
    season?: string | null
    team?: string | null
    minInnings?: number
    minBalls?: number
    minOvers?: number
  },
  signal?: AbortSignal,
): Promise<PlayerLeaderboardsResponse> {
  const search = new URLSearchParams()
  if (params.season) search.set('season', params.season)
  if (params.team) search.set('team', params.team)
  if (params.minInnings !== undefined) search.set('min_innings', String(params.minInnings))
  if (params.minBalls !== undefined) search.set('min_balls', String(params.minBalls))
  if (params.minOvers !== undefined) search.set('min_overs', String(params.minOvers))
  const qs = search.toString()
  return requestJson<PlayerLeaderboardsResponse>(
    `/api/players/leaderboards${qs ? `?${qs}` : ''}`,
    signal,
  )
}

export function fetchVenuesMeta(signal?: AbortSignal): Promise<VenuesMetaResponse> {
  return requestJson<VenuesMetaResponse>('/api/venues/meta', signal)
}

export function fetchVenueAnalytics(
  params: {
    season?: string | null
    venue?: string | null
    team?: string | null
    minMatches?: number
  },
  signal?: AbortSignal,
): Promise<VenueAnalyticsResponse> {
  const search = new URLSearchParams()
  if (params.season) search.set('season', params.season)
  if (params.venue) search.set('venue', params.venue)
  if (params.team) search.set('team', params.team)
  if (params.minMatches !== undefined) search.set('min_matches', String(params.minMatches))
  const qs = search.toString()
  return requestJson<VenueAnalyticsResponse>(
    `/api/venues/analytics${qs ? `?${qs}` : ''}`,
    signal,
  )
}

export function fetchTossAnalytics(
  params: {
    season?: string | null
    venue?: string | null
    team?: string | null
    minMatches?: number
  },
  signal?: AbortSignal,
): Promise<TossAnalyticsResponse> {
  const search = new URLSearchParams()
  if (params.season) search.set('season', params.season)
  if (params.venue) search.set('venue', params.venue)
  if (params.team) search.set('team', params.team)
  if (params.minMatches !== undefined) search.set('min_matches', String(params.minMatches))
  const qs = search.toString()
  return requestJson<TossAnalyticsResponse>(
    `/api/toss/analytics${qs ? `?${qs}` : ''}`,
    signal,
  )
}

export function fetchPredictionMeta(signal?: AbortSignal): Promise<PredictionMetaResponse> {
  return requestJson<PredictionMetaResponse>('/api/predictions/meta', signal)
}

export async function postMatchPrediction(
  payload: PredictionRequest,
): Promise<PredictionResponse> {
  const { controller, timedOut, cleanup } = createTimeoutController(
    DEFAULT_POST_TIMEOUT_MS,
  )
  try {
    const response = await fetch(apiUrl('/api/predictions/predict'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    if (!response.ok) {
      let detail = `HTTP ${response.status}`
      try {
        const body = await response.json()
        if (body?.detail) {
          detail = Array.isArray(body.detail)
            ? body.detail.map((d: { msg?: string }) => d.msg ?? JSON.stringify(d)).join('; ')
            : String(body.detail)
        }
      } catch {
        // Ignore non-JSON body
      }
      throw new Error(detail)
    }
    return (await response.json()) as PredictionResponse
  } catch (err) {
    if (timedOut()) {
      throw new Error('Prediction request timed out. Please try again.')
    }
    throw err
  } finally {
    cleanup()
  }
}

export function fetchModelPerformance(
  signal?: AbortSignal,
): Promise<ModelPerformanceResponse> {
  return requestJson<ModelPerformanceResponse>('/api/model/performance', signal)
}

export function fetchModelPredictions(
  params: { status?: 'all' | 'correct' | 'incorrect'; page?: number; pageSize?: number },
  signal?: AbortSignal,
): Promise<ModelPredictionsResponse> {
  const search = new URLSearchParams()
  if (params.status) search.set('status', params.status)
  if (params.page) search.set('page', String(params.page))
  if (params.pageSize) search.set('page_size', String(params.pageSize))
  const qs = search.toString()
  return requestJson<ModelPredictionsResponse>(
    `/api/model/predictions${qs ? `?${qs}` : ''}`,
    signal,
  )
}
