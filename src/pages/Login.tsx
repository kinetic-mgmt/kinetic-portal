import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Button, Input, Field } from '../components/ui'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { Moon, Sun } from 'lucide-react'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { linkError } = useAuth()
  const [err, setErr] = useState<string | null>(linkError)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const { resolved, toggle } = useTheme()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)
    setMsg(null)
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setErr(error.message)
  }

  const forgot = async () => {
    setErr(null)
    setMsg(null)
    if (!email) return setErr('Enter your email above first, then tap “Forgot password.”')
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + import.meta.env.BASE_URL,
    })
    setBusy(false)
    if (error) return setErr(error.message)
    setMsg('Check your email for a link to reset your password.')
  }

  return (
    <div className="grid min-h-full place-items-center bg-app px-4">
      <button
        onClick={toggle}
        className="fixed right-5 top-5 grid h-9 w-9 place-items-center rounded-[10px] text-muted hover:bg-surface-2 hover:text-ink"
      >
        {resolved === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="w-full max-w-sm">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="grid h-12 w-12 place-items-center rounded-xl text-xl font-bold text-white [background-image:var(--grad3)]">
            K
          </div>
          <h1 className="mt-4 text-xl font-semibold text-ink">Kinetic Portal</h1>
          <p className="mt-1 text-sm text-muted">Sign in to your management dashboard</p>
        </div>

        <form
          onSubmit={submit}
          className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow)]"
        >
          <Field label="Email">
            <Input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="craig@kinetic-mgmt.com"
              required
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </Field>
          {err && (
            <div className="rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>
          )}
          {msg && (
            <div className="rounded-[10px] bg-good-soft px-3 py-2 text-[13px] text-good">{msg}</div>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
          <button
            type="button"
            onClick={forgot}
            disabled={busy}
            className="w-full text-center text-[13px] font-medium text-muted hover:text-accent"
          >
            Forgot password?
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">
          Powered by Kinetic Management
        </p>
      </div>
    </div>
  )
}
