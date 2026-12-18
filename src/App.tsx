import { HashRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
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
import { MyDay } from './pages/MyDay'
import { MyClients } from './pages/MyClients'
import { Commissions } from './pages/Commissions'
import { Academy, Lesson, RolePlay } from './pages/Academy'
import { Scripts } from './pages/Scripts'
import { AskKinetic } from './pages/AskKinetic'
import { Spinner } from './components/ui'
import { OffScript, OffScriptAdmin } from './pages/OffScript'
import { ClientLayout } from './components/ClientLayout'
import { ClientHome, useClientAccounts } from './pages/ClientHome'
import { isShowBrowser, OffScriptLogin, OffScriptSetPassword } from './pages/OffScriptAuth'
import { supabase } from './lib/supabase'
import { useEffect, useState } from 'react'

// Sales reps only see the sales side of the portal.
const SALES_PATHS = ['/my-day', '/my-clients', '/lead-bank', '/sales', '/commissions', '/academy', '/scripts', '/ask']

function Protected({ children, path }: { children: React.ReactNode; path?: string }) {
  const { session, loading, profile } = useAuth()
  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )
  if (!session) return <Navigate to="/login" replace />
  if (!profile)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )
  // Clients never see the staff side.
  if (profile.role === 'client') return <Navigate to="/home" replace />
  if (profile?.team === 'sales' && path && !SALES_PATHS.some((p) => path.startsWith(p))) return <Navigate to="/my-day" replace />
  return <Layout>{children}</Layout>
}

/** Client logins: only their own accounts, in the client shell. */
function ClientRoute({ page }: { page: 'home' | 'show' }) {
  const { session, loading, profile, signOut } = useAuth()
  const accounts = useClientAccounts()
  if (loading || (session && !profile))
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )
  if (!session) return <Navigate to={page === 'show' ? '/login?show=offscript' : '/login'} replace />
  if (profile?.role !== 'client') return <Navigate to={page === 'show' ? '/offscript' : '/'} replace />
  // The show page carries its own Off Script header, with sign out.
  if (page === 'show') return <OffScript onSignOut={signOut} />
  const tabs = (accounts ?? []).filter((a) => a.ready).map((a) => ({ to: a.to, label: a.label }))
  return <ClientLayout accounts={tabs}><ClientHome accounts={accounts} /></ClientLayout>
}

/** Local only: the client screens on exported real data, for screenshots. Not in production builds. */
function DevShow() {
  const as = (useParams().as === 'robin' ? 'robin' : 'brooke') as 'brooke' | 'robin'
  return <OffScript key={as} fixture={as} onSignOut={() => {}} />
}

function LoginRoute() {
  const { session, loading, linkError } = useAuth()
  if (loading) return null
  if (session) return <Navigate to="/" replace />
  return isShowBrowser() ? <OffScriptLogin linkError={linkError} /> : <Login />
}

/** Invite and reset links: Off Script hosts get the show's own screen, everyone else the Kinetic one. */
function RecoveryScreen() {
  const { recovery, clearRecovery } = useAuth()
  const [show, setShow] = useState<boolean | null>(isShowBrowser() ? true : null)
  useEffect(() => {
    if (show !== null) return
    supabase.rpc('osr_load_me').then(({ error }) => setShow(!error || /not open yet/i.test(error.message)))
  }, [show])
  if (show === null)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )
  return show ? <OffScriptSetPassword invite={recovery === 'invite'} onDone={clearRecovery} /> : <ResetPassword />
}

function AppInner() {
  const { recovery } = useAuth()
  // Arriving from a password-reset email puts us in recovery mode — force the
  // set-new-password screen regardless of route.
  if (recovery) return <RecoveryScreen />
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/" element={<Protected path="/"><Dashboard /></Protected>} />
        <Route path="/pipeline" element={<Protected path="/pipeline"><Leads /></Protected>} />
        <Route path="/lead-bank" element={<Protected path="/lead-bank"><LeadBank /></Protected>} />
        <Route path="/sales" element={<Protected path="/sales"><SalesPipeline /></Protected>} />
        <Route path="/production" element={<Protected path="/production"><ContentProduction /></Protected>} />
        <Route path="/approvals" element={<Protected path="/approvals"><ContentApprovals /></Protected>} />
        <Route path="/episodes" element={<Protected path="/episodes"><Episodes /></Protected>} />
        <Route path="/reels" element={<Protected path="/reels"><PromoReels /></Protected>} />
        <Route path="/media-pitches" element={<Protected path="/media-pitches"><MediaPitches /></Protected>} />
        <Route path="/broll" element={<Protected path="/broll"><Broll /></Protected>} />
        <Route path="/playbook" element={<Protected path="/playbook"><Playbook /></Protected>} />
        <Route path="/trackers" element={<Protected path="/trackers"><Trackers /></Protected>} />
        <Route path="/clients" element={<Protected path="/clients"><Clients /></Protected>} />
        <Route path="/deals" element={<Protected path="/deals"><Deals /></Protected>} />
        <Route path="/sponsors" element={<Protected path="/sponsors"><Sponsors /></Protected>} />
        <Route path="/tasks" element={<Protected path="/tasks"><Tasks /></Protected>} />
        <Route path="/my-day" element={<Protected path="/my-day"><MyDay /></Protected>} />
        <Route path="/my-clients" element={<Protected path="/my-clients"><MyClients /></Protected>} />
        <Route path="/commissions" element={<Protected path="/commissions"><Commissions /></Protected>} />
        <Route path="/academy" element={<Protected path="/academy"><Academy /></Protected>} />
        <Route path="/academy/:id" element={<Protected path="/academy"><Lesson /></Protected>} />
        <Route path="/academy/rp/:id" element={<Protected path="/academy"><RolePlay /></Protected>} />
        <Route path="/scripts" element={<Protected path="/scripts"><Scripts /></Protected>} />
        <Route path="/ask" element={<Protected path="/ask"><AskKinetic /></Protected>} />
        <Route path="/offscript" element={<Protected path="/offscript"><OffScriptAdmin /></Protected>} />
        <Route path="/home" element={<ClientRoute page="home" />} />
        <Route path="/show" element={<ClientRoute page="show" />} />
        {import.meta.env.DEV && <Route path="/dev/show/:as" element={<DevShow />} />}
        {import.meta.env.DEV && <Route path="/dev/welcome" element={<OffScriptSetPassword invite onDone={() => {}} />} />}
        {import.meta.env.DEV && <Route path="/dev/signin" element={<OffScriptLogin linkError={null} />} />}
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
