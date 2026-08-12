import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { Layout } from './components/Layout'
import { Login } from './pages/Login'
import { ResetPassword } from './pages/ResetPassword'
import { Dashboard } from './pages/Dashboard'
import { Clients } from './pages/Clients'
import { Leads } from './pages/Leads'
import { LeadBank } from './pages/LeadBank'
import { SalesPipeline } from './pages/SalesPipeline'
import { ContentProduction } from './pages/ContentProduction'
import { ContentApprovals } from './pages/ContentApprovals'
import { Episodes } from './pages/Episodes'
import { PromoReels } from './pages/PromoReels'
import { MediaPitches } from './pages/MediaPitches'
import { Broll } from './pages/Broll'
import { Playbook } from './pages/Playbook'
import { Trackers } from './pages/Trackers'
import { Deals } from './pages/Deals'
import { Sponsors } from './pages/Sponsors'
import { Tasks } from './pages/Tasks'
import { Spinner } from './components/ui'

function Protected({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )
  if (!session) return <Navigate to="/login" replace />
  return <Layout>{children}</Layout>
}

function LoginRoute() {
  const { session, loading } = useAuth()
  if (loading) return null
  if (session) return <Navigate to="/" replace />
  return <Login />
}

function AppInner() {
  const { recovery } = useAuth()
  // Arriving from a password-reset email puts us in recovery mode — force the
  // set-new-password screen regardless of route.
  if (recovery) return <ResetPassword />
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/" element={<Protected><Dashboard /></Protected>} />
        <Route path="/pipeline" element={<Protected><Leads /></Protected>} />
        <Route path="/lead-bank" element={<Protected><LeadBank /></Protected>} />
        <Route path="/sales" element={<Protected><SalesPipeline /></Protected>} />
        <Route path="/production" element={<Protected><ContentProduction /></Protected>} />
        <Route path="/approvals" element={<Protected><ContentApprovals /></Protected>} />
        <Route path="/episodes" element={<Protected><Episodes /></Protected>} />
        <Route path="/reels" element={<Protected><PromoReels /></Protected>} />
        <Route path="/media-pitches" element={<Protected><MediaPitches /></Protected>} />
        <Route path="/broll" element={<Protected><Broll /></Protected>} />
        <Route path="/playbook" element={<Protected><Playbook /></Protected>} />
        <Route path="/trackers" element={<Protected><Trackers /></Protected>} />
        <Route path="/clients" element={<Protected><Clients /></Protected>} />
        <Route path="/deals" element={<Protected><Deals /></Protected>} />
        <Route path="/sponsors" element={<Protected><Sponsors /></Protected>} />
        <Route path="/tasks" element={<Protected><Tasks /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppInner />
      </AuthProvider>
    </ThemeProvider>
  )
}
