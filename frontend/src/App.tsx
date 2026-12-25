import { Suspense, lazy, useEffect, useState } from 'react'
import { OverviewLoadingSkeleton } from './components/common/StateFeedback'
import { Sidebar } from './components/layout/Sidebar'
import { TopNav } from './components/layout/TopNav'
import { fetchHealth } from './services/api'
import type { HealthStatus, NavPageId } from './types/overview'

const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage })),
)
const TeamAnalyticsPage = lazy(() =>
  import('./pages/TeamAnalyticsPage').then((m) => ({ default: m.TeamAnalyticsPage })),
)
const PlayerAnalyticsPage = lazy(() =>
  import('./pages/PlayerAnalyticsPage').then((m) => ({ default: m.PlayerAnalyticsPage })),
)
const VenueTossAnalyticsPage = lazy(() =>
  import('./pages/VenueTossAnalyticsPage').then((m) => ({ default: m.VenueTossAnalyticsPage })),
)
const MatchPredictionsPage = lazy(() =>
  import('./pages/MatchPredictionsPage').then((m) => ({ default: m.MatchPredictionsPage })),
)
const ModelPerformancePage = lazy(() =>
  import('./pages/ModelPerformancePage').then((m) => ({ default: m.ModelPerformancePage })),
)

function App() {
  const [activePage, setActivePage] = useState<NavPageId>('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false)
  const [health, setHealth] = useState<HealthStatus | null>(null)
  const [healthError, setHealthError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchHealth(controller.signal)
      .then((res) => {
        setHealth(res)
        setHealthError(null)
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setHealthError(err instanceof Error ? err.message : 'Backend unreachable')
      })
    return () => controller.abort()
  }, [])

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return <OverviewPage />
      case 'teams':
        return <TeamAnalyticsPage />
      case 'players':
        return <PlayerAnalyticsPage />
      case 'venue-toss':
        return <VenueTossAnalyticsPage />
      case 'predictions':
        return <MatchPredictionsPage />
      case 'model-performance':
        return <ModelPerformancePage />
    }
  }

  return (
    <div className="flex min-h-screen bg-[#060b16] text-slate-100">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav
          activePage={activePage}
          health={health}
          healthError={healthError}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-5 lg:p-6">
          <div className="mx-auto max-w-[1440px]">
            <Suspense fallback={<OverviewLoadingSkeleton label={`Loading ${activePage}`} />}>
              {renderPage()}
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  )
}

export default App
