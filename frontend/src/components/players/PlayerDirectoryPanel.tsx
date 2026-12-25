import { ChevronLeft, ChevronRight, Search, UserCheck } from 'lucide-react'
import type { PlayerDirectoryResponse } from '../../types/players'

interface PlayerDirectoryPanelProps {
  directory: PlayerDirectoryResponse | null
  selectedPlayer: string
  searchQuery: string
  onSelectPlayer: (name: string) => void
  onSelectForCompare: (name: string) => void
  onPageChange: (page: number) => void
}

export function PlayerDirectoryPanel({
  directory,
  selectedPlayer,
  searchQuery,
  onSelectPlayer,
  onSelectForCompare,
  onPageChange,
}: PlayerDirectoryPanelProps) {
  if (!directory) return null

  return (
    <section
      aria-label="Player Search Directory"
      className="rounded-xl border border-slate-800/90 bg-[#0b1324] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white">
            IPL Player Directory ({directory.total_count.toLocaleString()} matching players)
          </h3>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>
            Page {directory.page} of {directory.total_pages}
          </span>
          <button
            type="button"
            disabled={directory.page <= 1}
            onClick={() => onPageChange(directory.page - 1)}
            className="rounded-md border border-slate-800 bg-[#060b16] p-1 text-slate-300 hover:border-cyan-500/40 disabled:opacity-40"
            aria-label="Previous directory page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={directory.page >= directory.total_pages}
            onClick={() => onPageChange(directory.page + 1)}
            className="rounded-md border border-slate-800 bg-[#060b16] p-1 text-slate-300 hover:border-cyan-500/40 disabled:opacity-40"
            aria-label="Next directory page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {directory.items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-800 bg-[#070d1a] px-4 py-8 text-center text-xs text-slate-400">
          No players matched &ldquo;{searchQuery}&rdquo; in the selected filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#070d1a]">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#0b1324] text-[11px] text-slate-400">
              <tr>
                <th className="px-3 py-2 font-medium">Player</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 text-right font-medium">Matches</th>
                <th className="px-3 py-2 text-right font-medium">Runs</th>
                <th className="px-3 py-2 text-right font-medium">Wickets</th>
                <th className="px-3 py-2 text-right font-medium">POTM</th>
                <th className="px-3 py-2 font-medium">Franchises</th>
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {directory.items.map((item) => {
                const isSelected = item.name === selectedPlayer
                return (
                  <tr
                    key={item.name}
                    className={
                      isSelected ? 'bg-cyan-500/12 text-white' : 'hover:bg-slate-800/35'
                    }
                  >
                    <td className="px-3 py-2 font-medium">
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(item.name)}
                        className="inline-flex items-center gap-1.5 text-left hover:text-cyan-300"
                      >
                        {isSelected && <UserCheck className="h-3.5 w-3.5 text-cyan-400" />}
                        <span className={isSelected ? 'text-cyan-300' : 'text-slate-100'}>
                          {item.name}
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-block whitespace-nowrap rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-teal-300">
                        {item.role}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{item.matches_played}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-cyan-300">
                      {item.total_runs.toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-emerald-400">
                      {item.wickets}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{item.potm_awards}</td>
                    <td className="px-3 py-2 text-[11px] text-slate-400">
                      {item.teams.slice(0, 2).join(', ')}
                      {item.teams.length > 2 ? ` +${item.teams.length - 2}` : ''}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectPlayer(item.name)}
                          className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-300 hover:bg-cyan-500/20"
                        >
                          Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectForCompare(item.name)}
                          className="rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-300 hover:border-teal-500/40 hover:text-teal-300"
                        >
                          Compare
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
