import { Menu } from 'lucide-react'
import { NAV_ITEMS } from '../../constants/navigation'
import type { HealthStatus, NavPageId } from '../../types/overview'

interface TopNavProps {
  activePage: NavPageId
  health: HealthStatus | null
  healthError: string | null
  onOpenMobileMenu: () => void
}

export function TopNav({
  activePage,
  health,
  healthError,
  onOpenMobileMenu,
}: TopNavProps) {
  const currentNav = NAV_ITEMS.find((item) => item.id === activePage) ?? NAV_ITEMS[0]
  const isHealthy = health?.status === 'ok' && health.model_loaded

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-800/90 bg-[#060b16]/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-md border border-slate-800 bg-[#0b1324] p-1.5 text-slate-300 hover:border-slate-600 hover:text-white lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 items-baseline gap-2.5">
          <h1 className="truncate text-[15px] font-semibold tracking-tight text-slate-50 sm:text-base">
            {currentNav.label}
          </h1>
          <span className="hidden truncate text-xs text-slate-500 md:inline">
            {currentNav.shortDesc}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <span className="hidden text-[11px] font-medium text-slate-400 md:inline">
          IPL 2007/08 – 2026
        </span>
        <span className="hidden h-3.5 w-px bg-slate-800 md:inline" aria-hidden="true" />
        <div
          className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 text-[11px] font-medium ${
            healthError
              ? 'border-red-500/30 bg-red-500/10 text-red-300'
              : isHealthy
                ? 'border-emerald-500/25 bg-emerald-500/8 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
          }`}
          title={
            healthError
              ? `API offline: ${healthError}`
              : health?.model_name ?? 'Checking FastAPI backend'
          }
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              healthError ? 'bg-red-400' : isHealthy ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          <span className="hidden sm:inline">
            {healthError ? 'API Offline' : isHealthy ? 'API & ML Ready' : 'Connecting...'}
          </span>
        </div>
      </div>
    </header>
  )
}
