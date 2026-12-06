import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { GraduationCap, CheckCircle2, Circle, Clock, ArrowLeft, ArrowRight, Award, Target, Lightbulb } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { MODULES, ALL_LESSONS, ROLE_PLAYS, PASS_SCORE, findLesson } from '../lib/training'
import { loadTeam, type TeamMember } from '../lib/sales'
import { Card, Button, Badge, Spinner, Avatar } from '../components/ui'

type Progress = { user_id: string; lesson_id: string; completed_at: string; quiz_score: number | null; signed_off_by: string | null }

function useProgress(userId: string | null) {
  const [rows, setRows] = useState<Progress[] | null>(null)
  const load = () => {
    if (!userId) return
    supabase
      .from('training_progress')
      .select('*')
      .eq('user_id', userId)
      .then(({ data }) => setRows((data as Progress[]) ?? []))
  }
  useEffect(load, [userId])
  return { rows, reload: load }
}

function Bar({ pct }: { pct: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-surface-2">
      <div className="h-full rounded-full [background-image:var(--grad)]" style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  )
}

export function Academy() {
  const { session, profile } = useAuth()
  const me = session?.user.id ?? null
  const isAdmin = profile?.role === 'admin'
  const { rows } = useProgress(me)

  if (!rows)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const done = new Set(rows.map((r) => r.lesson_id))
  const lessonsDone = ALL_LESSONS.filter((l) => done.has(l.id)).length
  const rpDone = ROLE_PLAYS.filter((r) => done.has(r.id)).length
  const pct = Math.round((lessonsDone / ALL_LESSONS.length) * 100)
  const certified = lessonsDone === ALL_LESSONS.length && rpDone === ROLE_PLAYS.length
  const next = ALL_LESSONS.find((l) => !done.has(l.id))
  const totalMin = ALL_LESSONS.reduce((s, l) => s + l.minutes, 0)

  return (
    <div className="anim-in mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-ink">
            <GraduationCap size={26} className="text-accent" /> Kinetic Sales Academy
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Never sold before? Perfect. Work through these {MODULES.length} modules in order (about {Math.round(totalMin / 60)} hours total). Each lesson ends
            with a quiz; score {PASS_SCORE}% to complete it. Finish every lesson plus four live role plays with Craig to get certified.
          </p>
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-6">
          <div className="min-w-[240px] flex-1">
            <div className="mb-2 flex items-center justify-between text-[13px]">
              <span className="font-semibold text-ink">Your progress</span>
              <span className="text-muted">
                {lessonsDone} of {ALL_LESSONS.length} lessons · {rpDone} of {ROLE_PLAYS.length} role plays
              </span>
            </div>
            <Bar pct={pct} />
          </div>
          {certified ? (
            <Badge tone="good" dot>
              <Award size={13} /> Certified Velocity Partner
            </Badge>
          ) : next ? (
            <Link to={`/academy/${next.id}`}>
              <Button>
                {lessonsDone ? 'Continue' : 'Start'}: {next.title} <ArrowRight size={15} />
              </Button>
            </Link>
          ) : (
            <Badge tone="warn" dot>Lessons done. Book your role plays with Craig.</Badge>
          )}
        </div>
      </Card>

      <div className="space-y-4">
        {MODULES.map((m, mi) => {
          const mDone = m.lessons.filter((l) => done.has(l.id)).length
          return (
            <Card key={m.id} pad={false}>
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-faint">Module {mi + 1}</div>
                  <div className="text-base font-semibold text-ink">{m.title}</div>
                  <div className="text-[13px] text-muted">{m.blurb}</div>
                </div>
                <Badge tone={mDone === m.lessons.length ? 'good' : mDone ? 'warn' : 'neutral'}>
                  {mDone}/{m.lessons.length}
                </Badge>
              </div>
              <div className="divide-y divide-border">
                {m.lessons.map((l) => {
                  const r = rows.find((x) => x.lesson_id === l.id)
                  return (
                    <Link key={l.id} to={`/academy/${l.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/60">
                      {r ? <CheckCircle2 size={18} className="shrink-0 text-good" /> : <Circle size={18} className="shrink-0 text-faint" />}
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-ink">{l.title}</div>
                        <div className="truncate text-[12px] text-muted">{l.summary}</div>
                      </div>
                      {r?.quiz_score != null && <span className="text-[12px] font-semibold text-good">{r.quiz_score}%</span>}
                      <span className="flex shrink-0 items-center gap-1 text-[12px] text-faint">
                        <Clock size={12} /> {l.minutes}m
                      </span>
                    </Link>
                  )
                })}
              </div>
            </Card>
          )
        })}

        <Card>
          <div className="mb-1 text-base font-semibold text-ink">Certification role plays</div>
          <p className="mb-3 text-[13px] text-muted">
            Book these with Craig once your lessons are done. Craig signs each one off here after you pass it live.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {ROLE_PLAYS.map((r) => (
              <div key={r.id} className="flex gap-3 rounded-[12px] border border-border bg-surface-2/50 p-3">
                {done.has(r.id) ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-good" /> : <Circle size={18} className="mt-0.5 shrink-0 text-faint" />}
                <div>
                  <div className="text-sm font-semibold text-ink">{r.title}</div>
                  <div className="text-[12px] text-muted">{r.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {isAdmin && <TeamTraining />}
    </div>
  )
}

/** Admin: see each rep's progress and sign off live role plays. */
function TeamTraining() {
  const { session } = useAuth()
  const [team, setTeam] = useState<TeamMember[]>([])
  const [rows, setRows] = useState<Progress[]>([])
  const load = () => {
    loadTeam().then((t) => setTeam(t.filter((m) => m.team === 'sales')))
    supabase.from('training_progress').select('*').then(({ data }) => setRows((data as Progress[]) ?? []))
  }
  useEffect(load, [])

  const toggle = async (userId: string, rpId: string, has: boolean) => {
    if (has) await supabase.from('training_progress').delete().eq('user_id', userId).eq('lesson_id', rpId)
    else await supabase.from('training_progress').insert({ user_id: userId, lesson_id: rpId, signed_off_by: session?.user.id })
    load()
  }

  return (
    <Card>
      <div className="mb-1 text-base font-semibold text-ink">Team training (admin)</div>
      <p className="mb-4 text-[13px] text-muted">Only you see this. Click a role play to sign it off after the rep passes it live.</p>
      {team.length === 0 ? (
        <div className="text-[13px] text-muted">
          No sales reps yet. Invite them in Supabase, then set their profile to role "staff" and team "sales".
        </div>
      ) : (
        <div className="space-y-4">
          {team.map((t) => {
            const mine = rows.filter((r) => r.user_id === t.id)
            const lessons = ALL_LESSONS.filter((l) => mine.some((r) => r.lesson_id === l.id)).length
            const scores = mine.filter((r) => r.quiz_score != null).map((r) => r.quiz_score as number)
            const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null
            return (
              <div key={t.id} className="rounded-[12px] border border-border p-4">
                <div className="mb-2 flex items-center gap-3">
                  <Avatar name={t.name || t.email} size={30} />
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-ink">{t.name || t.email}</div>
                    <div className="text-[12px] text-muted">
                      {lessons}/{ALL_LESSONS.length} lessons{avg != null ? ` · avg quiz ${avg}%` : ''}
                    </div>
                  </div>
                </div>
                <Bar pct={(lessons / ALL_LESSONS.length) * 100} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {ROLE_PLAYS.map((rp) => {
                    const has = mine.some((r) => r.lesson_id === rp.id)
                    return (
                      <button
                        key={rp.id}
                        onClick={() => toggle(t.id, rp.id, has)}
                        className={`rounded-full border px-3 py-1 text-[12px] font-medium ${
                          has ? 'border-good bg-good-soft text-good' : 'border-border text-muted hover:text-ink'
                        }`}
                      >
                        {has ? 'Signed off: ' : ''}
                        {rp.title}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

export function Lesson() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const me = session?.user.id ?? null
  const lesson = findLesson(id)
  const { rows, reload } = useProgress(me)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setAnswers({})
    setSubmitted(false)
    document.querySelector('main')?.scrollTo({ top: 0 })
  }, [id])

  if (!lesson) return <div className="text-sm text-muted">Lesson not found. <Link to="/academy" className="text-accent">Back to Academy</Link></div>

  const idx = ALL_LESSONS.findIndex((l) => l.id === id)
  const prev = ALL_LESSONS[idx - 1]
  const next = ALL_LESSONS[idx + 1]
  const already = rows?.find((r) => r.lesson_id === id)
  const correct = lesson.quiz.filter((q, i) => answers[i] === q.answer).length
  const score = Math.round((correct / lesson.quiz.length) * 100)
  const passed = submitted && score >= PASS_SCORE
  const allAnswered = lesson.quiz.every((_, i) => answers[i] != null)

  const submit = async () => {
    setSubmitted(true)
    const s = Math.round((lesson.quiz.filter((q, i) => answers[i] === q.answer).length / lesson.quiz.length) * 100)
    if (s >= PASS_SCORE && me) {
      setSaving(true)
      await supabase
        .from('training_progress')
        .upsert({ user_id: me, lesson_id: lesson.id, quiz_score: Math.max(s, already?.quiz_score ?? 0), completed_at: new Date().toISOString() })
      setSaving(false)
      reload()
    }
  }

  return (
    <div className="anim-in mx-auto max-w-3xl space-y-6 pb-10">
      <Link to="/academy" className="inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-ink">
        <ArrowLeft size={15} /> Academy
      </Link>

      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-faint">
          {lesson.moduleTitle} · Lesson {idx + 1} of {ALL_LESSONS.length} · {lesson.minutes} min
        </div>
        <h1 className="mt-1 text-2xl font-semibold text-ink">{lesson.title}</h1>
        <p className="mt-2 text-[15px] text-muted">{lesson.summary}</p>
        {already && (
          <div className="mt-2">
            <Badge tone="good" dot>Completed · best score {already.quiz_score}%</Badge>
          </div>
        )}
      </div>

      {lesson.sections.map((s) => (
        <Card key={s.heading}>
          <h2 className="mb-2 text-base font-semibold text-ink">{s.heading}</h2>
          {s.body?.map((p, i) => (
            <p key={i} className="mb-2 text-[14px] leading-relaxed text-ink/90">{p}</p>
          ))}
          {s.bullets && (
            <ul className="mb-2 space-y-1.5">
              {s.bullets.map((b) => (
                <li key={b} className="flex gap-2 text-[14px] leading-relaxed text-ink/90">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
          {s.example && (
            <div className="mt-3 rounded-[12px] border-l-4 border-accent bg-accent-soft/50 px-4 py-3">
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-accent">{s.example.label}</div>
              <div className="whitespace-pre-wrap text-[14px] leading-relaxed text-ink">{s.example.text}</div>
            </div>
          )}
        </Card>
      ))}

      <Card className="border-good/40">
        <h2 className="mb-2 flex items-center gap-2 text-base font-semibold text-ink">
          <Lightbulb size={18} className="text-good" /> Key takeaways
        </h2>
        <ul className="space-y-1.5">
          {lesson.takeaways.map((t) => (
            <li key={t} className="flex gap-2 text-[14px] text-ink">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-good" /> {t}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-2 rounded-[10px] bg-warn-soft px-3 py-2.5 text-[13px] text-ink">
          <Target size={16} className="mt-0.5 shrink-0 text-warn" />
          <span>
            <b>Do this now:</b> {lesson.action}
          </span>
        </div>
      </Card>

      <Card>
        <h2 className="mb-1 text-base font-semibold text-ink">Quiz</h2>
        <p className="mb-4 text-[13px] text-muted">Score {PASS_SCORE}% or better to complete this lesson. You can retake it as often as you like.</p>
        <div className="space-y-5">
          {lesson.quiz.map((q, i) => (
            <div key={i}>
              <div className="mb-2 text-[14px] font-semibold text-ink">
                {i + 1}. {q.q}
              </div>
              <div className="space-y-1.5">
                {q.options.map((o, oi) => {
                  const picked = answers[i] === oi
                  const right = submitted && oi === q.answer
                  const wrong = submitted && picked && oi !== q.answer
                  return (
                    <button
                      key={oi}
                      disabled={submitted}
                      onClick={() => setAnswers((a) => ({ ...a, [i]: oi }))}
                      className={`block w-full rounded-[10px] border px-3 py-2 text-left text-[13px] transition-colors ${
                        right
                          ? 'border-good bg-good-soft text-good'
                          : wrong
                            ? 'border-danger bg-danger-soft text-danger'
                            : picked
                              ? 'border-accent bg-accent-soft text-ink'
                              : 'border-border bg-surface-2/40 text-ink hover:border-accent/50'
                      }`}
                    >
                      {o}
                    </button>
                  )
                })}
              </div>
              {submitted && <div className="mt-1.5 text-[12px] text-muted">{q.why}</div>}
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          {submitted ? (
            <div className={`text-sm font-semibold ${passed ? 'text-good' : 'text-danger'}`}>
              {score}% · {passed ? (saving ? 'Saving…' : 'Passed. Lesson complete.') : `Not quite. Review the lesson and try again.`}
            </div>
          ) : (
            <div className="text-[13px] text-faint">{allAnswered ? 'Ready when you are.' : 'Answer every question.'}</div>
          )}
          {submitted && !passed ? (
            <Button
              variant="outline"
              onClick={() => {
                setAnswers({})
                setSubmitted(false)
              }}
            >
              Retake quiz
            </Button>
          ) : !submitted ? (
            <Button onClick={submit} disabled={!allAnswered}>Submit answers</Button>
          ) : next ? (
            <Button onClick={() => navigate(`/academy/${next.id}`)}>
              Next lesson <ArrowRight size={15} />
            </Button>
          ) : (
            <Button onClick={() => navigate('/academy')}>Back to Academy</Button>
          )}
        </div>
      </Card>

      <div className="flex justify-between">
        {prev ? (
          <Link to={`/academy/${prev.id}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-ink">
            <ArrowLeft size={14} /> {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to={`/academy/${next.id}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-ink">
            {next.title} <ArrowRight size={14} />
          </Link>
        )}
      </div>
    </div>
  )
}
