import { type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

/** The client side of the portal: no staff navigation, only the client's own accounts. */
export function ClientLayout({ children, accounts }: { children: ReactNode; accounts: { to: string; label: string }[] }) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="flex h-full flex-col bg-app">
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border bg-surface px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-lg font-bold text-white [background-image:var(--grad3)]">K</div>
          <div className="text-sm font-semibold text-ink">Kinetic</div>
        </div>
        {accounts.length > 1 && (
          <nav className="flex gap-1">
            {accounts.map((a) => (
              <NavLink
                key={a.to}
                to={a.to}
                className={({ isActive }) =>
                  `rounded-[10px] px-3 py-1.5 text-[13px] font-medium ${isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-2'}`
                }
              >
                {a.label}
              </NavLink>
            ))}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-[13px] text-muted sm:inline">{profile?.name}</span>
          <button
            onClick={async () => {
              await signOut()
              navigate('/login')
            }}
            className="grid h-9 w-9 place-items-center rounded-[10px] text-muted hover:bg-surface-2 hover:text-ink"
            title="Sign out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  )
}
