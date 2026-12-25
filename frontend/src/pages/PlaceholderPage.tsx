import { Layers } from 'lucide-react'
import { NAV_ITEMS } from '../constants/navigation'
import type { NavPageId } from '../types/overview'

interface PlaceholderPageProps {
  pageId: NavPageId
  onBackToOverview: () => void
}

const PLANNED_DETAILS: Record<Exclude<NavPageId, 'overview'>, string[]> = {
  teams: [
    'Head-to-head matrix and win/loss differentials across franchises',
    'Season-wise net scoring trends, chase vs defend splits, and titles',
    'Phase-wise team batting and bowling economy comparisons',
  ],
  players: [
    'Career batting & bowling profiles across 809 IPL squad players',
    'Phase specialist breakdown (Powerplay, Middle, Death overs)',
    'Season consistency, boundary percentages, and strike-rate vs volume',
  ],
  'venue-toss': [
    'Stadium scoring baselines, chase vs bat-first win probabilities',
    'Toss decision distributions (field vs bat) across eras and venues',
    'Venue match volume and high-scoring ground profiles',
  ],
  predictions: [
    'After-toss, before-match outcome predictor powered by Gradient Boosting',
    '14 metadata-aligned categorical and historical form/H2H features',
    'Probability gauge with transparent model limitation disclaimer',
  ],
  'model-performance': [
    'Model comparison across Logistic Regression, Random Forest, and Gradient Boosting',
    'Test-set evaluation (244 matches, 2023-05-01 to 2026-05-31)',
    'Confusion matrix, accuracy, precision, recall, and F1 score breakdowns',
  ],
}

export function PlaceholderPage({ pageId, onBackToOverview }: PlaceholderPageProps) {
  const item = NAV_ITEMS.find((n) => n.id === pageId)
  const details =
    pageId === 'overview' ? [] : PLANNED_DETAILS[pageId]

  return (
    <div className="mx-auto max-w-3xl py-8">
      <div className="rounded-xl border border-slate-800 bg-[#0b1324] p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <span className="rounded bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300 border border-amber-500/25">
              Scheduled for Next Phase
            </span>
            <h2 className="mt-1 text-lg font-semibold text-white">
              {item?.label ?? 'Module'}
            </h2>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-300 leading-relaxed">
          Phase 1 delivers the core dashboard shell and the complete{' '}
          <span className="font-medium text-cyan-300">Overview</span> module.
          This section is queued for implementation in upcoming phases.
        </p>

        {details.length > 0 && (
          <ul className="mt-5 space-y-2 rounded-lg border border-slate-800/80 bg-[#070d1a] p-4 text-xs text-slate-300">
            {details.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={onBackToOverview}
          className="mt-6 rounded-lg border border-cyan-500/30 bg-cyan-500/12 px-4 py-2 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
        >
          Return to Overview
        </button>
      </div>
    </div>
  )
}
