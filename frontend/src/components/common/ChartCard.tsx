import type { ReactNode } from 'react'

interface ChartCardProps {
  title: string
  subtitle?: string
  badge?: string
  isEmpty?: boolean
  emptyMessage?: string
  children: ReactNode
}

export function ChartCard({
  title,
  subtitle,
  badge,
  isEmpty = false,
  emptyMessage = 'No records match the selected filters.',
  children,
}: ChartCardProps) {
  return (
    <section className="flex flex-col rounded-lg border border-slate-800/90 bg-[#0b1324] p-4 sm:p-5">
      <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2 border-b border-slate-800/70 pb-2.5">
        <div className="min-w-0">
          <h3 className="text-[13px] font-semibold tracking-tight text-slate-100">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>
          )}
        </div>
        {badge && (
          <span className="shrink-0 rounded-sm border border-slate-700/80 bg-[#070d1a] px-2 py-0.5 text-[10px] font-medium tracking-wider text-cyan-300 uppercase">
            {badge}
          </span>
        )}
      </div>

      {isEmpty ? (
        <div className="flex h-60 items-center justify-center rounded-md border border-dashed border-slate-800 bg-[#070d1a]/60 px-4 text-center text-xs text-slate-400">
          {emptyMessage}
        </div>
      ) : (
        <div className="w-full min-w-0">{children}</div>
      )}
    </section>
  )
}
