import type { ReactNode } from 'react'

type AccentVariant = 'cyan' | 'teal' | 'green' | 'amber' | 'red'

interface KpiCardProps {
  title: string
  value: string
  subtitle: string
  icon: ReactNode
  badge?: string
  accent?: AccentVariant
}

const ACCENT_STYLES: Record<AccentVariant, { bar: string; icon: string; badge: string }> = {
  cyan: {
    bar: 'bg-cyan-500',
    icon: 'text-cyan-400/90',
    badge: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/8',
  },
  teal: {
    bar: 'bg-teal-500',
    icon: 'text-teal-400/90',
    badge: 'text-teal-300 border-teal-500/30 bg-teal-500/8',
  },
  green: {
    bar: 'bg-emerald-500',
    icon: 'text-emerald-400/90',
    badge: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/8',
  },
  amber: {
    bar: 'bg-amber-500',
    icon: 'text-amber-400/90',
    badge: 'text-amber-300 border-amber-500/30 bg-amber-500/8',
  },
  red: {
    bar: 'bg-red-500',
    icon: 'text-red-400/90',
    badge: 'text-red-300 border-red-500/30 bg-red-500/8',
  },
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon,
  badge,
  accent = 'cyan',
}: KpiCardProps) {
  const styles = ACCENT_STYLES[accent]

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-lg border border-slate-800/90 bg-[#0b1324] px-4 py-3.5 hover:border-slate-700/90">
      <span className={`absolute inset-y-0 left-0 w-[2px] ${styles.bar}`} aria-hidden="true" />
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-medium tracking-wider text-slate-400 uppercase">
          {title}
        </span>
        <span className={`shrink-0 ${styles.icon}`} aria-hidden="true">
          {icon}
        </span>
      </div>

      <div className="mt-2">
        <div className="text-[22px] leading-tight font-semibold tracking-tight text-slate-50 tabular-nums">
          {value}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {badge && (
            <span
              className={`rounded-sm border px-1.5 py-px text-[10px] font-medium tracking-wide uppercase ${styles.badge}`}
            >
              {badge}
            </span>
          )}
          <span className="text-[11px] leading-snug text-slate-400">{subtitle}</span>
        </div>
      </div>
    </div>
  )
}
