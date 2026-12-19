import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Button, Input, Field } from '../components/ui'

/**
 * Where invite and reset emails land. Kept to one field and one button for people who have
 * never used the portal. The email link is only used when they tap the button, so a bank's
 * email scanner opening the link first does not use it up.
 */
export function ResetPassword() {
  const { clearRecovery, recovery, emailLink } = useAuth()
  const invite = (emailLink?.type ?? recovery) === 'invite'
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [expired, setExpired] = useState(false)
  const [busy, setBusy] = useState(false)
  const [doneEmail, setDoneEmail] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)
    if (pw.length < 8) return setErr('Use at least 8 characters.')
    setBusy(true)
    if (emailLink) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: emailLink.tokenHash, type: emailLink.type })
      if (error) {
        setBusy(false)
        setExpired(true)
        return
      }
    }
    const { data, error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setErr(error.message)
    setDoneEmail(data.user?.email ?? '')
  }

  const goIn = () => {
    window.location.hash = '#/'
    clearRecovery()
  }
  const toSignIn = () => {
    window.location.hash = '#/login'
    clearRecovery()
  }

  return (
    <div className="grid min-h-full place-items-center bg-app px-4">
      <div className="w-full max-w-sm">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="grid h-12 w-12 place-items-center rounded-xl text-xl font-bold text-white [background-image:var(--grad3)]">
            K
          </div>
          <h1 className="mt-4 text-xl font-semibold text-ink">
            {doneEmail ? 'You are all set' : expired ? 'This link has expired' : invite ? 'Welcome to Kinetic' : 'Set a new password'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {doneEmail
              ? 'Your login is saved.'
              : expired
                ? 'Links in our emails work once and only for a short time.'
                : invite
                  ? 'Choose a password. This is the only step.'
                  : 'Choose a new password for your account.'}
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow)]">
          {doneEmail ? (
            <>
              <div className="rounded-[10px] bg-surface-2 px-4 py-3 text-sm text-ink">
                <div className="text-[13px] text-muted">Next time, sign in with</div>
                <div className="mt-0.5 font-semibold break-all">{doneEmail}</div>
                <div className="text-[13px] text-muted">and the password you just chose.</div>
              </div>
              <p className="text-[13px] leading-relaxed text-muted">
                To get back here, go to kinetic-mgmt.com and tap Login, or use the Kinetic app.
              </p>
              <Button className="w-full" onClick={goIn}>
                Go to my portal
              </Button>
            </>
          ) : expired ? (
            <>
              <p className="text-sm leading-relaxed text-ink">
                No problem. On the sign in page, type your email and tap <b>Forgot password</b>. We will email you a fresh link right away.
              </p>
              <Button className="w-full" onClick={toSignIn}>
                Go to sign in
              </Button>
            </>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <Field label={invite ? 'Choose a password' : 'New password'} hint="At least 8 characters.">
                <div className="relative">
                  <Input
                    type={show ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    className="pr-11"
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink"
                    aria-label={show ? 'Hide password' : 'Show password'}
                  >
                    {show ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </Field>
              {err && <div className="rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? 'Saving…' : invite ? 'Save and open my portal' : 'Save new password'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
