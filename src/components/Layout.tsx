import { useEffect, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Target,
  Database,
  TrendingUp,
  Users,
  Handshake,
  HandCoins,
  CheckSquare,
  Clapperboard,
  CheckCircle2,
  Radio,
  Film,
  Newspaper,
  Video,
  BookOpen,
  ListChecks,
  FileText,
  Receipt,
  Wallet,
  Moon,
  Sun as SunIcon,
  Rocket,
  Sparkles,
  MessageSquareQuote,
  Coins,
  HeartHandshake,
  Sun,
  LogOut,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { Avatar } from './ui'
import { NotificationBell } from './NotificationBell'
import { useBootcamp } from '../lib/bootcamp'
import { setPracticeAvailable, setPracticeOn, usePractice, seedSandbox, recordVisit } from '../lib/practice'
import { FlaskConical, Mic } from 'lucide-react'

const VISIT_PAGES: Record<string, string> = {
  '/my-day': 'my-day', '/lead-bank': 'lead-bank', '/sales': 'sales', '/my-clients': 'my-clients',
  '/commissions': 'commissions', '/scripts': 'scripts',
}

/** Uncertified reps work the sales screens on private practice data. */
function usePracticeMode(isRep: boolean) {
  const { status } = useBootcamp(isRep ? undefined : null)
  const practice = usePractice()
  const loc = useLocation()
  useEffect(() => {
    if (!isRep || !status) return
    // Seed first, so the screens open on a full sandbox.
    if (status.certified) setPracticeAvailable(false)
    else seedSandbox().catch(() => {}).finally(() => setPracticeAvailable(true))
  }, [isRep, status?.certified])
  useEffect(() => {
    const page = VISIT_PAGES[loc.pathname]
    if (page && practice.available) recordVisit(page)
  }, [loc.pathname, practice.available])
  return practice
}

function PracticeBanner({ on }: { on: boolean }) {
  return on ? (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-warn/40 bg-warn-soft px-6 py-2 text-[13px] text-warn">
      <FlaskConical size={15} />
      <b>Practice mode.</b>
      <span>Made up businesses in your private sandbox. Nothing here is real and Craig is not notified.</span>
      <button onClick={() => setPracticeOn(false)} className="ml-auto font-semibold underline underline-offset-2">
        View the real Lead Bank (read only)
      </button>
    </div>
  ) : (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-surface-2 px-6 py-2 text-[13px] text-muted">
      <span>You are looking at real data, read only, until you are certified.</span>
      <button onClick={() => setPracticeOn(true)} className="ml-auto font-semibold text-accent underline underline-offset-2">
        Back to practice
      </button>
    </div>
  )
}

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }

const SALES_NAV: NavItem[] = [
  { to: '/my-day', label: 'My Day', icon: SunIcon },
  { to: '/my-clients', label: 'My Clients', icon: HeartHandshake },
  { to: '/lead-bank', label: 'Lead Bank', icon: Database },
  { to: '/sales', label: 'Pipeline', icon: TrendingUp },
  { to: '/commissions', label: 'Commissions', icon: Coins },
  { to: '/scripts', label: 'Scripts', icon: MessageSquareQuote },
  { to: '/ask', label: 'Ask Kinetic', icon: Sparkles },
  { to: '/academy', label: 'Ignition', icon: Rocket },
]

const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/pipeline', label: 'Client Pipeline', icon: Target },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/production', label: 'Content Production', icon: Clapperboard },
  { to: '/approvals', label: 'Content Approvals', icon: CheckCircle2 },
  { to: '/episodes', label: 'Shows & Episodes', icon: Radio },
  { to: '/offscript', label: 'Off Script portal', icon: Mic },
  { to: '/reels', label: 'Promo Reels', icon: Film },
  { to: '/media-pitches', label: 'Media Pitches', icon: Newspaper },
  { to: '/broll', label: 'B-Roll Library', icon: Video },
  { to: '/deals', label: 'Brand Deals', icon: Handshake },
  { to: '/sponsors', label: 'Sponsors', icon: HandCoins },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/playbook', label: 'Workflow Playbook', icon: BookOpen },
  { to: '/trackers', label: 'Trackers', icon: ListChecks },
]
const SOON = [
  { label: 'Invoices', icon: Receipt },
  { label: 'Contracts', icon: FileText },
  { label: 'Money', icon: Wallet },
]

export function Layout({ children }: { children: ReactNode }) {
  const { resolved, toggle } = useTheme()
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const isRep = profile?.team === 'sales'
  const practice = usePracticeMode(isRep)
  const link = (n: NavItem) => (
    <NavLink
      key={n.to}
      to={n.to}
      end={n.end}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-medium transition-colors ${
          isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink'
        }`
      }
    >
      <n.icon size={18} />
      {n.label}
    </NavLink>
  )

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-surface">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="grid h-8 w-8 place-items-center rounded-lg font-bold text-white [background-image:var(--grad3)]">K</div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-ink">Kinetic Portal</div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">{isRep ? 'Sales Team' : 'Talent · Ventures'}</div>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-2">
          {!isRep && <div className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-faint">Sales</div>}
          {SALES_NAV.map(link)}

          {!isRep && (
            <>
              <div className="mt-4 mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-faint">Operations</div>
              {NAV.map(link)}

              <div className="mt-5 mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-faint">
                Coming soon
              </div>
              {SOON.map((s) => (
                <div
                  key={s.label}
                  className="flex cursor-not-allowed items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-medium text-faint/70"
                >
                  <s.icon size={18} />
                  {s.label}
                </div>
              ))}
            </>
          )}
        </nav>

        <div className="border-t border-border p-3 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">
          Powered by Kinetic Management
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-end gap-2 border-b border-border bg-surface px-6">
          <NotificationBell />
          <button
            onClick={toggle}
            className="grid h-9 w-9 place-items-center rounded-[10px] text-muted hover:bg-surface-2 hover:text-ink"
            title={resolved === 'dark' ? 'Switch to light' : 'Switch to dark'}
          >
            {resolved === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="mx-1 h-6 w-px bg-border" />
          <div className="flex items-center gap-2.5">
            <Avatar name={profile?.name || profile?.email || 'Craig'} size={32} />
            <div className="leading-tight">
              <div className="text-[13px] font-semibold text-ink">{profile?.name || 'Craig Rogers'}</div>
              <div className="text-[11px] capitalize text-faint">{isRep ? 'Velocity Partner' : profile?.role || 'admin'}</div>
            </div>
          </div>
          <button
            onClick={async () => {
              await signOut()
              navigate('/login')
            }}
            className="ml-1 grid h-9 w-9 place-items-center rounded-[10px] text-muted hover:bg-surface-2 hover:text-ink"
            title="Sign out"
          >
            <LogOut size={18} />
          </button>
        </header>

        {practice.available && <PracticeBanner on={practice.on} />}
        <main key={practice.on ? 'practice' : 'real'} className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
          {children}
        </main>
      </div>
    </div>
  )
}
