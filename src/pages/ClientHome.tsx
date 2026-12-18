import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { Spinner } from '../components/ui'

export type ClientAccount = { to: string; label: string; ready: boolean }

/** Which accounts this client login can open. Off Script comes only from the show link, never from client_id. */
export function useClientAccounts() {
  const { profile } = useAuth()
  const [accounts, setAccounts] = useState<ClientAccount[] | null>(null)
  useEffect(() => {
    if (!profile) return
    let alive = true
    ;(async () => {
      const list: ClientAccount[] = []
      const show = await supabase.rpc('osr_load_me')
      const linked = !show.error || /not open yet/i.test(show.error.message)
      if (linked) list.push({ to: '/show', label: 'Off Script', ready: !show.error })
      if (profile.client_id) {
        const { data } = await supabase.from('clients').select('name, company').eq('id', profile.client_id).maybeSingle()
        list.push({ to: '/account', label: data?.company || data?.name || 'Your account', ready: false })
      }
      if (alive) setAccounts(list)
    })()
    return () => {
      alive = false
    }
  }, [profile?.id, profile?.client_id])
  return accounts
}

export function ClientHome({ accounts }: { accounts: ClientAccount[] | null }) {
  if (!accounts)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )
  if (accounts.length === 1 && accounts[0].to === '/show') return <Navigate to="/show" replace />
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-[24px] font-semibold text-ink">Welcome</h1>
      {accounts.length === 0 ? (
        <p className="mt-3 text-[15px] text-muted">Your account is being set up. Kinetic will let you know when it is ready.</p>
      ) : (
        <div className="mt-6 grid gap-3">
          {accounts.map((a) => (
            <a
              key={a.to}
              href={a.ready ? `#${a.to}` : undefined}
              className={`rounded-[var(--radius-xl)] border border-border bg-surface p-5 ${a.ready ? 'hover:shadow-sm' : 'opacity-70'}`}
            >
              <div className="text-[16px] font-semibold text-ink">{a.label}</div>
              <div className="mt-1 text-[13px] text-muted">{a.ready ? 'Open' : 'Coming soon'}</div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
