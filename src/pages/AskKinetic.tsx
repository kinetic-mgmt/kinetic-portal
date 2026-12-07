import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, Send, Rocket } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useBootcamp, askKinetic, askLog, type AskTurn, type AskLogRow } from '../lib/bootcamp'
import { loadTeam, type TeamMember } from '../lib/sales'
import { Card, Button, Spinner, Textarea } from '../components/ui'
import { shortDate } from '../lib/format'

const STARTERS = [
  'They want a discount if they sign today. What do I say?',
  'What does Growth include, and when do I recommend Pro?',
  'They said "send me some info". How do I keep it moving?',
  'Which READY checks have to pass before I hand off to Craig?',
]

export function AskKinetic() {
  const { profile } = useAuth()
  const isAdmin = profile?.role === 'admin'
  const { status } = useBootcamp()
  const open = isAdmin || !!status?.certified

  return (
    <div className="anim-in mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-ink">
          <Sparkles size={24} className="text-accent" /> Ask Kinetic
        </h1>
        <p className="mt-1 text-sm text-muted">
          Quick answers between calls, straight from Ignition and the Scripts page. Anything custom, like a discount or special terms, is still Craig's call.
        </p>
      </div>
      {!profile || (!isAdmin && !status) ? (
        <Spinner className="h-6 w-6" />
      ) : !open ? (
        <Card>
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Rocket size={17} className="text-accent" /> Opens when you finish Ignition
          </div>
          <p className="mt-2 text-[13px] text-muted">During Ignition you learn it yourself. Once you are certified, Ask Kinetic is here whenever you need a quick answer.</p>
          <Link to="/academy" className="mt-3 inline-block text-[13px] font-semibold text-accent hover:underline">
            Go to Ignition
          </Link>
        </Card>
      ) : (
        <>
          <Chat />
          {isAdmin && <AdminLog />}
        </>
      )}
    </div>
  )
}

function Chat() {
  const [turns, setTurns] = useState<AskTurn[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [turns, busy])

  async function send(q: string) {
    const question = q.trim()
    if (!question || busy) return
    setErr(null)
    setBusy(true)
    setText('')
    const history = turns
    setTurns([...history, { role: 'user', text: question }])
    try {
      const answer = await askKinetic(question, history)
      setTurns((t) => [...t, { role: 'assistant', text: answer }])
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong.')
      setTurns(history)
      setText(question)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      {turns.length === 0 ? (
        <div>
          <div className="text-[13px] text-muted">Try one of these, or ask your own:</div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {STARTERS.map((s) => (
              <button key={s} onClick={() => send(s)} className="rounded-lg border border-line px-3 py-2 text-left text-[13px] text-ink hover:border-accent">
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {turns.map((t, i) => (
            <div key={i} className={t.role === 'user' ? 'flex justify-end' : ''}>
              <div
                className={
                  t.role === 'user'
                    ? 'max-w-[85%] rounded-2xl bg-accent px-4 py-2 text-[14px] text-white'
                    : 'max-w-[95%] whitespace-pre-wrap rounded-2xl bg-surface-2 px-4 py-3 text-[14px] leading-relaxed text-ink'
                }
              >
                {t.text}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-2 text-[13px] text-muted">
              <Spinner className="h-4 w-4" /> Thinking
            </div>
          )}
          <div ref={end} />
        </div>
      )}
      {err && <div className="mt-3 text-[13px] text-danger">{err}</div>}
      <form
        className="mt-4 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          send(text)
        }}
      >
        <Textarea
          rows={2}
          value={text}
          placeholder="Ask anything about selling Kinetic"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send(text)
            }
          }}
        />
        <Button type="submit" disabled={busy || !text.trim()}>
          <Send size={15} /> Ask
        </Button>
      </form>
      {turns.length > 0 && (
        <button onClick={() => setTurns([])} className="mt-2 text-[12px] text-faint hover:text-ink">
          Start over
        </button>
      )}
    </Card>
  )
}

function AdminLog() {
  const [rows, setRows] = useState<AskLogRow[] | null>(null)
  const [team, setTeam] = useState<TeamMember[]>([])
  useEffect(() => {
    askLog(50).then(setRows).catch(() => setRows([]))
    loadTeam().then(setTeam).catch(() => setTeam([]))
  }, [])
  const name = (id: string) => team.find((m) => m.id === id)?.name ?? 'A rep'
  return (
    <Card>
      <div className="text-sm font-semibold text-ink">What reps are asking</div>
      <p className="mt-1 text-[12px] text-muted">Only you see this. Repeated questions show what to teach better.</p>
      {!rows ? (
        <Spinner className="mt-3 h-5 w-5" />
      ) : rows.length === 0 ? (
        <div className="mt-3 text-[13px] text-faint">No questions yet.</div>
      ) : (
        <div className="mt-3 divide-y divide-line">
          {rows.map((r) => (
            <details key={r.id} className="py-2">
              <summary className="cursor-pointer text-[13px] text-ink">
                <span className="font-semibold">{name(r.user_id)}</span> · {shortDate(r.created_at)} · {r.question}
              </summary>
              <div className="mt-2 whitespace-pre-wrap text-[13px] text-muted">{r.answer}</div>
            </details>
          ))}
        </div>
      )}
    </Card>
  )
}
