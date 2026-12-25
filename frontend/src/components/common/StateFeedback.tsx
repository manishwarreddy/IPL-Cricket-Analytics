import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react'

export function OverviewLoadingSkeleton({
  label = 'Loading analytics',
}: {
  label?: string
}) {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label={label}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-32 rounded-xl border border-slate-800 bg-[#0b1324] p-4"
          >
            <div className="h-3 w-28 rounded bg-slate-800" />
            <div className="mt-4 h-7 w-32 rounded bg-slate-800" />
            <div className="mt-3 h-3 w-44 rounded bg-slate-800/70" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-80 rounded-xl border border-slate-800 bg-[#0b1324] p-5"
          >
            <div className="h-4 w-44 rounded bg-slate-800" />
            <div className="mt-4 h-60 rounded-lg bg-slate-900/70" />
          </div>
        ))}
      </div>
    </div>
  )
}

interface ErrorStateProps {
  message: string
  onRetry?: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-red-500/30 bg-red-500/5 px-6 py-12 text-center"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10 text-red-400">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-white">
        Unable to load analytics data
      </h3>
      <p className="mt-1 max-w-md text-xs text-slate-400">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/15 px-3.5 py-2 text-xs font-medium text-red-200 hover:bg-red-500/25"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Request
        </button>
      )}
    </div>
  )
}

interface EmptyStateProps {
  title: string
  description: string
  onReset?: () => void
}

export function EmptyState({ title, description, onReset }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-[#0b1324] px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-white">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-slate-400">{description}</p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
        >
          Clear Filters
        </button>
      )}
    </div>
  )
}
