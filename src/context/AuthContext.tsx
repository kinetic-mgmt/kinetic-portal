import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'

type Ctx = {
  session: Session | null
  profile: Profile | null
  loading: boolean
  recovery: false | 'invite' | 'recovery'
  linkError: string | null
  clearRecovery: () => void
  signOut: () => Promise<void>
}
const AuthCtx = createContext<Ctx>(null as unknown as Ctx)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [recovery, setRecovery] = useState<false | 'invite' | 'recovery'>(false)
  const [linkError, setLinkError] = useState<string | null>(null)

  useEffect(() => {
    // Invite and reset emails link here as ?token_hash=...&type=invite|recovery.
    const qs = new URLSearchParams(window.location.search)
    const tokenHash = qs.get('token_hash')
    const type = qs.get('type')
    const fromEmail = tokenHash && (type === 'invite' || type === 'recovery')
    const start = fromEmail
      ? supabase.auth.verifyOtp({ token_hash: tokenHash, type }).then(({ error }) => {
          window.history.replaceState(null, '', window.location.pathname + window.location.hash)
          if (error) setLinkError('That link has expired or was already used. Ask Craig to send a new one.')
          else setRecovery(type)
        })
      : Promise.resolve()
    start.then(() =>
      supabase.auth.getSession().then(({ data }) => {
        setSession(data.session)
        setLoading(false)
      }),
    )
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setRecovery('recovery')
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session?.user) {
      setProfile(null)
      return
    }
    supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => setProfile(data as Profile | null))
  }, [session])

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  return (
    <AuthCtx.Provider
      value={{ session, profile, loading, recovery, linkError, clearRecovery: () => setRecovery(false), signOut }}
    >
      {children}
    </AuthCtx.Provider>
  )
}
