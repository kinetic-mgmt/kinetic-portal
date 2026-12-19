import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'

type Ctx = {
  session: Session | null
  profile: Profile | null
  loading: boolean
  recovery: false | 'invite' | 'recovery'
  /** An invite or reset link that has not been used yet. It is only used when the person taps the button,
   *  so a bank's email scanner opening the link cannot use it up first. */
  emailLink: { tokenHash: string; type: 'invite' | 'recovery'; welcome: boolean } | null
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
  const [linkError] = useState<string | null>(null)
  const [emailLink, setEmailLink] = useState<Ctx['emailLink']>(null)

  useEffect(() => {
    // Invite and reset emails link here as ?token_hash=...&type=invite|recovery.
    const qs = new URLSearchParams(window.location.search)
    const tokenHash = qs.get('token_hash')
    const type = qs.get('type')
    if (tokenHash && (type === 'invite' || type === 'recovery')) {
      // welcome=1 shows the first sign in wording on a reset link, for people whose login was made ahead of time.
      setEmailLink({ tokenHash, type, welcome: type === 'invite' || qs.get('welcome') === '1' })
      window.history.replaceState(null, '', window.location.pathname + '#/')
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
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
      value={{
        session, profile, loading, recovery, emailLink, linkError,
        clearRecovery: () => { setRecovery(false); setEmailLink(null) },
        signOut,
      }}
    >
      {children}
    </AuthCtx.Provider>
  )
}
