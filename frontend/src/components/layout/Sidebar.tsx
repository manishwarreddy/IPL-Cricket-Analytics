import { Activity, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { NAV_ITEMS } from '../../constants/navigation'
import type { NavPageId } from '../../types/overview'

interface SidebarProps {
  activePage: NavPageId
  onSelectPage: (page: NavPageId) => void
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function Sidebar({
  activePage,
  onSelectPage,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: NavPageId) => {
    onSelectPage(id)
    onCloseMobile()
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-800/90 bg-[#080f1e] transition-all duration-150 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-[68px]' : 'w-60'}`}
      >
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-slate-800/90 px-3.5">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <Activity className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold tracking-tight text-slate-50">
                  IPL Analytics
                </p>
                <p className="truncate text-[10px] font-medium tracking-wider text-teal-400 uppercase">
                  Cricket BI Suite
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-md border border-slate-800 bg-[#0b1324] p-1 text-slate-400 hover:border-slate-600 hover:text-slate-100 lg:flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
          {!collapsed && (
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              Modules
            </p>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activePage === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={collapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] ${
                  isActive
                    ? 'bg-slate-800/75 font-medium text-white'
                    : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-cyan-400"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-cyan-400' : 'text-slate-500'
                  }`}
                />
                {!collapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-800/90 px-3 py-2.5">
          {collapsed ? (
            <div className="flex justify-center">
              <span className="h-2 w-2 rounded-full bg-teal-400" title="All 6 modules active" />
            </div>
          ) : (
            <div className="text-[11px] leading-snug text-slate-500">
              <p className="font-medium text-slate-300">2007/08 – 2026 Dataset</p>
              <p>1,243 matches · 15 franchises</p>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
