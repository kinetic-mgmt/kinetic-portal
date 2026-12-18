import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useShowStyle } from './OffScript'

// Off Script hosts never see the Kinetic staff sign in. These screens carry the show's look.

const BRAND_KEY = 'kp-brand'

/** True when this browser belongs to an Off Script host: a ?show=offscript link, or she has signed in here before. */
export function isShowBrowser() {
  const inUrl = (s: string) => new URLSearchParams(s).get('show') === 'offscript'
  const hashSearch = window.location.hash.includes('?') ? window.location.hash.slice(window.location.hash.indexOf('?')) : ''
  if (inUrl(window.location.search) || inUrl(hashSearch)) {
    localStorage.setItem(BRAND_KEY, 'offscript')
    return true
  }
  return localStorage.getItem(BRAND_KEY) === 'offscript'
}
export function rememberShowBrowser() {
  localStorage.setItem(BRAND_KEY, 'offscript')
}

function useTitle() {
  useEffect(() => {
    const prev = document.title
    document.title = 'Off Script'
    return () => {
      document.title = prev
    }
  }, [])
}

function Brand({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="authbrand">
      <div className="mark">Off Script</div>
      <div className="with">
        with Brooke <b>+</b> Robin
      </div>
      <h1>{title}</h1>
      <p>{sub}</p>
    </div>
  )
}

export function OffScriptLogin({ linkError }: { linkError: string | null }) {
  useShowStyle()
  useTitle()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(linkError)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)
    setMsg(null)
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setErr(error.message === 'Invalid login credentials' ? 'That email and password do not match. Try again, or reset your password below.' : error.message)
  }

  const forgot = async () => {
    setErr(null)
    setMsg(null)
    if (!email) return setErr('Type your email above first, then tap Forgot password.')
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + import.meta.env.BASE_URL + '?show=offscript',
    })
    setBusy(false)
    if (error) return setErr(error.message)
    setMsg('Check your email for a link to set a new password.')
  }

  return (
    <div className="osr auth">
      <div className="authtop" />
      <div className="authwrap">
        <div className="authcard">
          <Brand title="Welcome back" sub="Sign in to review, approve and follow your show." />
          <form className="authform" onSubmit={submit}>
            {err && <div className="bad">{err}</div>}
            {msg && <div className="good">{msg}</div>}
            <label htmlFor="os-email">Email</label>
            <input id="os-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label htmlFor="os-pw">Password</label>
            <input id="os-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button className="go" type="submit" disabled={busy}>
              {busy ? 'Signing in' : 'Sign in'}
            </button>
            <button className="link2" type="button" onClick={forgot} disabled={busy}>
              Forgot password?
            </button>
          </form>
          <div className="authfoot">Produced by Kinetic</div>
        </div>
      </div>
    </div>
  )
}

/** First visit from the invite email, or a password reset. */
export function OffScriptSetPassword({ invite, onDone }: { invite: boolean; onDone: () => void }) {
  useShowStyle()
  useTitle()
  const [name, setName] = useState<string | null>(null)
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.rpc('osr_load_me').then(({ data }) => {
      const n = (data as { me?: { name?: string } } | null)?.me?.name
      if (n) setName(n)
    })
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)
    if (pw.length < 8) return setErr('Use at least 8 characters.')
    if (pw !== pw2) return setErr('Those two passwords do not match.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setErr(error.message)
    rememberShowBrowser()
    onDone()
  }

  return (
    <div className="osr auth">
      <div className="authtop" />
      <div className="authwrap">
        <div className="authcard">
          <Brand
            title={invite ? `Welcome${name ? `, ${name}` : ''}` : 'Set a new password'}
            sub={
              invite
                ? 'This is your home for the show: everything to review, your episodes, files and schedule. Choose a password to get started.'
                : 'Choose a new password for your Off Script account.'
            }
          />
          <form className="authform" onSubmit={submit}>
            {err && <div className="bad">{err}</div>}
            <label htmlFor="os-new">Password</label>
            <input id="os-new" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
            <label htmlFor="os-new2">Type it again</label>
            <input id="os-new2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
            <button className="go" type="submit" disabled={busy}>
              {busy ? 'Saving' : invite ? 'Open my show' : 'Save password'}
            </button>
          </form>
          <div className="authfoot">Produced by Kinetic</div>
        </div>
      </div>
    </div>
  )
}
