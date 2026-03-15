import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { useAlerts } from './hooks/useAlerts'
import { useInsights } from './hooks/useInsights'
import { useCompetitors } from './hooks/useCompetitors'
import Sidebar from './components/ui/Sidebar'
import AuthPage from './pages/AuthPage'
import Overview from './pages/Overview'
import CompetitorsPage from './pages/CompetitorsPage'
import DiscoveryPage from './pages/DiscoveryPage'
import BrandDiscoveryPage from './pages/BrandDiscoveryPage'
import SentimentPage from './pages/SentimentPage'
import PredictivePage from './pages/PredictivePage'
import SimulatorPage from './pages/SimulatorPage'
import AlertsPage from './pages/AlertsPage'
import { Spinner } from './components/ui/Common'
import { useEffect } from 'react'

function AppShell({ user, signOut }) {
  const { alerts, dismissAlert } = useAlerts(user.id)
  const { insights, fetchInsights } = useInsights(user.id)
  const { competitors } = useCompetitors(user.id)

  useEffect(() => { fetchInsights() }, [fetchInsights])

  return (
    <div className="flex min-h-screen">
      <Sidebar user={user} onSignOut={signOut} alertCount={alerts.length} />
      <main className="flex-1 p-6 overflow-y-auto max-w-5xl">
        <Routes>
          <Route path="/" element={<Overview competitors={competitors} alerts={alerts} insights={insights} />} />
          <Route path="/discovery" element={<DiscoveryPage userId={user.id} />} />
          <Route path="/brand-discovery" element={<BrandDiscoveryPage userId={user.id} />} />
          <Route path="/competitors" element={<CompetitorsPage userId={user.id} />} />
          <Route path="/sentiment" element={<SentimentPage userId={user.id} />} />
          <Route path="/predictive" element={<PredictivePage userId={user.id} />} />
          <Route path="/simulator" element={<SimulatorPage />} />
          <Route path="/alerts" element={<AlertsPage alerts={alerts} onDismiss={dismissAlert} userId={user.id} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  const { user, loading, signOut } = useAuth()

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner />
    </div>
  )

  if (!user) return <AuthPage />

  return <AppShell user={user} signOut={signOut} />
}
