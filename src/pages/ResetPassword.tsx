import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Button, Input, Field } from '../components/ui'

export function ResetPassword() {
  const { clearRecovery, recovery } = useAuth()
  const invite = recovery === 'invite'
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)
    if (pw.length < 8) return setErr('Use at least 8 characters.')
    if (pw !== pw2) return setErr("Passwords don't match.")
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setErr(error.message)
    clearRecovery() // now fully signed in → app shows the dashboard
  }

  return (
    <div className="grid min-h-full place-items-center bg-app px-4">
      <div className="w-full max-w-sm">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="grid h-12 w-12 place-items-center rounded-xl text-xl font-bold text-white [background-image:var(--grad3)]">
            K
          </div>
          <h1 className="mt-4 text-xl font-semibold text-ink">{invite ? 'Welcome to Kinetic' : 'Set a new password'}</h1>
          <p className="mt-1 text-sm text-muted">
            {invite ? 'Choose a password to finish setting up your account.' : 'Choose a new password for your account.'}
          </p>
        </div>
        <form
          onSubmit={submit}
          className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow)]"
        >
          <Field label={invite ? 'Password' : 'New password'}>
            <Input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" required />
          </Field>
          <Field label={invite ? 'Confirm password' : 'Confirm new password'}>
            <Input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="••••••••" required />
          </Field>
          {err && <div className="rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Saving…' : invite ? 'Set password and go to the portal' : 'Save new password'}
          </Button>
        </form>
      </div>
    </div>
  )
}
