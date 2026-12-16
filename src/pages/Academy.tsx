import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  GraduationCap, Rocket, CheckCircle2, Clock, ArrowLeft, ArrowRight, Award, Target, Lightbulb, Lock,
  PenLine, Mic, FileCheck2, Timer, AlertTriangle, XCircle, Swords, PlayCircle, MousePointerClick,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { findLesson } from '../lib/training'
import { loadTeam, type TeamMember } from '../lib/sales'
import {
  DAYS, ROLE_PLAYS, BOOTCAMP, useBootcamp, loadStatus, getQuiz, submitQuiz, startExam, submitAssignment,
  reviewAssignment, gradeRoleplay, startVideo, completeVideo, completePractice, findStep, rpStart, rpSay, rpFinish, rpExampleTurn, rpExampleGrade, rpSessions, itemTitle, fmtRetry, currentDay, progress, findAssignment, findRolePlay,
  type BootItem, type BootStatus, type QuizQuestion, type QuizResult, type RpTurn, type RpFeedback, type RpResult, type RpSession,
} from '../lib/bootcamp'
import { Card, Button, Badge, Spinner, Avatar, Modal, Textarea } from '../components/ui'

function Bar({ pct }: { pct: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-surface-2">
      <div className="h-full rounded-full [background-image:var(--grad)]" style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  )
}

const RP_TRIES_PER_DAY = 2
const KIND_ICON = { video: PlayCircle, lesson: GraduationCap, drill: Target, assignment: PenLine, exam: FileCheck2, roleplay: Mic, practice: MousePointerClick }

function Loading() {
  return (
    <div className="grid h-full place-items-center">
      <Spinner className="h-7 w-7" />
    </div>
  )
}

/** One line of status on the right of an item row. */
function ItemState({ it }: { it: BootItem }) {
  if (it.kind === 'roleplay') {
    if (it.done) return <Badge tone="good">Passed {it.score != null ? `${(it.score / 20).toFixed(1)} of 5` : ''}</Badge>
    if (!it.unlocked) return <Lock size={14} className="text-faint" />
    return <Badge tone={it.attempts ? 'warn' : 'accent'}>{it.attempts ? 'Try again' : 'Practice with AI'}</Badge>
  }
  if (it.kind === 'assignment') {
    if (it.sub_status === 'approved') return <Badge tone="good">Approved</Badge>
    if (it.sub_status === 'redo') return <Badge tone="danger">Redo</Badge>
    if (it.sub_status === 'submitted') return <Badge tone="info">With Craig</Badge>
  }
  if (it.done) return <span className="text-[12px] font-semibold text-good">{it.score != null ? `${it.score}%` : 'Done'}</span>
  if (it.retry_at) return <Badge tone="danger">Retry {fmtRetry(it.retry_at)}</Badge>
  if (!it.unlocked) return <Lock size={14} className="text-faint" />
  return <Badge tone="accent">Up next</Badge>
}

function dayState(s: BootStatus, day: number) {
  const items = s.items.filter((i) => i.day === day)
  const complete = items.length > 0 && items.every((i) => i.done)
  const open = items.some((i) => i.unlocked)
  return { complete, open }
}

// =====================================================================
// Ignition home
// =====================================================================
export function Academy() {
  const { profile } = useAuth()
  const isAdmin = profile?.role === 'admin'
  const { status, error } = useBootcamp()

  if (error) return <div className="text-sm text-danger">{error}</div>
  if (!status) return <Loading />

  const prog = progress(status)
  const today = currentDay(status)
  const next = status.items.find((i) => i.unlocked && !i.done && !i.retry_at)
  const blocked = status.items.find((i) => !i.done && (i.retry_at || !i.unlocked))
  const waiting = status.items.filter((i) => i.kind === 'assignment' && i.sub_status === 'submitted').length
  const s = status.settings

  return (
    <div className="anim-in mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-ink">
          <Rocket size={26} className="text-accent" /> Kinetic Ignition
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Ten days. Every lesson, drill and the final exam needs {s.pass_score}% to pass. Craig reads every written assignment. Role plays
          are with an AI business owner that grades you on the same scorecard Craig uses, and every day ends with one. The Lead Bank unlocks the moment you are certified, not before.
        </p>
      </div>

      {isAdmin && <TeamBootcamp />}
      {isAdmin && <div className="pt-2 text-[12px] font-semibold uppercase tracking-wider text-faint">What your reps see (everything is open for you)</div>}

      <Card>
        <div className="flex flex-wrap items-center gap-6">
          <div className="min-w-[240px] flex-1">
            <div className="mb-2 flex items-center justify-between text-[13px]">
              <span className="font-semibold text-ink">{status.certified ? 'Certified' : `Day ${today} of ${DAYS.length}`}</span>
              <span className="text-muted">
                {prog.done} of {prog.total} steps · {prog.pct}%
              </span>
            </div>
            <Bar pct={prog.pct} />
            {waiting > 0 && <div className="mt-2 text-[12px] text-info">{waiting} assignment{waiting > 1 ? 's' : ''} waiting on Craig's review.</div>}
          </div>
          {status.certified ? (
            <Badge tone="good" dot>
              <Award size={13} /> Certified Velocity Partner
            </Badge>
          ) : next ? (
            <Link to={`/academy/${next.kind === 'roleplay' ? 'rp/' : ''}${next.item_id}`}>
              <Button>
                {prog.done ? 'Continue' : 'Start Day 1'}: {itemTitle(next)} <ArrowRight size={15} />
              </Button>
            </Link>
          ) : blocked?.retry_at ? (
            <Badge tone="danger" dot>Locked until {fmtRetry(blocked.retry_at)}. Review, then try again.</Badge>
          ) : (
            <Badge tone="warn" dot>Today is done. The next day opens tomorrow morning.</Badge>
          )}
        </div>
      </Card>

      <Card>
        <div className="mb-2 flex items-center gap-2 text-base font-semibold text-ink">
          <Swords size={18} className="text-accent" /> The rules
        </div>
        <ul className="grid gap-x-6 gap-y-1.5 text-[13px] text-ink/90 sm:grid-cols-2">
          <li>Everything runs in order. You cannot skip ahead.</li>
          <li>Pass mark is {s.pass_score}% on every quiz, drill and the exam.</li>
          <li>Fail a quiz and it locks until tomorrow. Use the time to reread.</li>
          <li>A new day opens the morning after you finish the one before.</li>
          <li>When you fail, you see which answers were wrong, not the right ones.</li>
          <li>Final exam: 50 questions, {s.exam_minutes} minutes, one sitting.</li>
          <li>Every day ends with an AI role play. Pass it (average {s.roleplay_pass_avg} out of 5, nothing below {s.roleplay_min}) to finish the day.</li>
          <li>Craig can send any assignment back. A redo blocks the next day until it is fixed.</li>
        </ul>
      </Card>

      <div className="space-y-4">
        {DAYS.map((d) => {
          const items = status.items.filter((i) => i.day === d.day)
          const st = dayState(status, d.day)
          const isToday = !status.certified && d.day === today
          return (
            <Card key={d.day} pad={false} className={isToday ? 'border-accent/60' : !st.open && !st.complete ? 'opacity-70' : ''}>
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-faint">Day {d.day}</div>
                  <div className="text-base font-semibold text-ink">{d.title}</div>
                  <div className="text-[13px] text-muted">{d.goal}</div>
                </div>
                {st.complete ? (
                  <Badge tone="good">Done</Badge>
                ) : isToday && st.open ? (
                  <Badge tone="accent" dot>Today</Badge>
                ) : (
                  <Badge tone="neutral">
                    <Lock size={12} /> Locked
                  </Badge>
                )}
              </div>
              <div className="divide-y divide-border">
                {items.map((it) => {
                  const Icon = KIND_ICON[it.kind]
                  const clickable = it.unlocked || it.done
                  const href = it.kind === 'roleplay' ? `/academy/rp/${it.item_id}` : `/academy/${it.item_id}`
                  const sub =
                    it.kind === 'video'
                      ? 'Watch to the end to unlock the next step.'
                      : it.kind === 'practice'
                      ? findStep(it.item_id)?.detail
                      : it.kind === 'lesson'
                      ? findLesson(it.item_id)?.summary
                      : it.kind === 'drill'
                        ? 'Scenario questions on today\'s lessons.'
                        : it.kind === 'assignment'
                          ? 'Written. Craig reads it and approves it or sends it back.'
                          : it.kind === 'exam'
                            ? `50 scenario questions across everything. ${s.exam_minutes} minutes.`
                            : findRolePlay(it.item_id)?.detail
                  const inner = (
                    <>
                      {it.done && (it.kind !== 'assignment' || it.sub_status === 'approved') ? (
                        <CheckCircle2 size={18} className="shrink-0 text-good" />
                      ) : (
                        <Icon size={18} className={`shrink-0 ${it.unlocked ? 'text-accent' : 'text-faint'}`} />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-ink">{itemTitle(it)}</div>
                        <div className="truncate text-[12px] text-muted">{sub}</div>
                      </div>
                      {it.kind === 'lesson' && (
                        <span className="hidden shrink-0 items-center gap-1 text-[12px] text-faint sm:flex">
                          <Clock size={12} /> {findLesson(it.item_id)?.minutes}m
                        </span>
                      )}
                      <ItemState it={it} />
                    </>
                  )
                  return clickable ? (
                    <Link key={it.item_id} to={href} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/60">
                      {inner}
                    </Link>
                  ) : (
                    <div key={it.item_id} className="flex items-center gap-3 px-5 py-3">
                      {inner}
                    </div>
                  )
                })}
              </div>
            </Card>
          )
        })}
      </div>

    </div>
  )
}

// =====================================================================
// One Ignition item: lesson, drill, assignment or exam
// =====================================================================
/** Keyed by item so each step (video, quiz, assignment) starts fresh when you move to the next. */
export function Lesson() {
  const { id = '' } = useParams()
  return <LessonPage key={id} id={id} />
}

function LessonPage({ id }: { id: string }) {
  const navigate = useNavigate()
  const { status, error, reload } = useBootcamp()

  useEffect(() => {
    document.querySelector('main')?.scrollTo({ top: 0 })
  }, [id])

  if (error) return <div className="text-sm text-danger">{error}</div>
  if (!status) return <Loading />
  const it = status.items.find((i) => i.item_id === id)
  if (!it || it.kind === 'roleplay')
    return (
      <div className="text-sm text-muted">
        Not found. <Link to="/academy" className="text-accent">Back to Ignition</Link>
      </div>
    )

  const order = status.items
  const pos = order.findIndex((i) => i.item_id === id)
  const nextItem = order[pos + 1]
  const goNext = () => navigate(nextItem ? `/academy/${nextItem.kind === 'roleplay' ? 'rp/' : ''}${nextItem.item_id}` : '/academy')
  const lesson = it.kind === 'lesson' ? findLesson(id) : null
  const day = DAYS.find((d) => d.day === it.day)

  return (
    <div className="anim-in mx-auto max-w-3xl space-y-6 pb-10">
      <Link to="/academy" className="inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-ink">
        <ArrowLeft size={15} /> Ignition
      </Link>

      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-faint">
          Day {it.day} · {day?.title}
          {lesson ? ` · ${lesson.minutes} min read` : ''}
        </div>
        <h1 className="mt-1 text-2xl font-semibold text-ink">{itemTitle(it)}</h1>
        {lesson && <p className="mt-2 text-[15px] text-muted">{lesson.summary}</p>}
      </div>

      {!it.unlocked && !it.done ? (
        <Card>
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Lock size={16} /> Locked
          </div>
          <p className="mt-1 text-[13px] text-muted">Finish everything before this, in order. A new day opens the morning after you finish the one before.</p>
        </Card>
      ) : (
        <>
          {it.kind === 'video' && <VideoBlock it={it} onDone={reload} onNext={goNext} />}
          {lesson && <LessonBody id={id} />}
          {(it.kind === 'lesson' || it.kind === 'drill') && <QuizBlock it={it} settings={status.settings} onDone={reload} onNext={goNext} />}
          {it.kind === 'exam' && <ExamBlock it={it} status={status} onDone={reload} />}
          {it.kind === 'assignment' && <AssignmentBlock it={it} onDone={reload} onNext={goNext} />}
          {it.kind === 'practice' && <PracticeBlock it={it} onDone={reload} onNext={goNext} />}
        </>
      )}
    </div>
  )
}

const STEP_LINKS: Record<string, { to: string; label: string }[]> = {
  p1: [
    { to: '/my-day', label: 'My Day' }, { to: '/lead-bank', label: 'Lead Bank' }, { to: '/sales', label: 'Pipeline' },
    { to: '/my-clients', label: 'My Clients' }, { to: '/commissions', label: 'Commissions' }, { to: '/scripts', label: 'Scripts' },
  ],
  p2: [{ to: '/lead-bank', label: 'Open the Lead Bank' }],
  p3: [{ to: '/lead-bank', label: 'Open the Lead Bank' }, { to: '/my-day', label: 'My Day' }],
  p4: [{ to: '/sales', label: 'Open the Pipeline' }, { to: '/lead-bank', label: 'Lead Bank' }],
  p5: [{ to: '/sales', label: 'Open the Pipeline' }],
  p6: [{ to: '/my-clients', label: 'Open My Clients' }, { to: '/commissions', label: 'Commissions' }],
}

function PracticeBlock({ it, onDone, onNext }: { it: BootItem; onDone: () => void; onNext: () => void }) {
  const step = findStep(it.item_id)
  const [busy, setBusy] = useState(false)
  const [why, setWhy] = useState<string | null>(null)
  const check = async () => {
    setBusy(true)
    setWhy(null)
    try {
      const r = await completePractice(it.item_id)
      if (r.passed) onDone()
      else setWhy(r.why ?? 'Not yet.')
    } catch (e) {
      setWhy((e as Error).message)
    }
    setBusy(false)
  }
  return (
    <Card>
      <div className="mb-2 flex items-center gap-2 text-base font-semibold text-ink">
        <MousePointerClick size={18} className="text-accent" /> Do it in the portal
      </div>
      <p className="text-[15px] text-ink">{step?.detail}</p>
      <p className="mt-2 text-[13px] text-muted">
        You are in practice mode until you are certified: the Lead Bank, Pipeline and My Clients show made up businesses in your own sandbox. Use the
        real screens exactly as you will on day one. Nothing reaches Craig.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {(STEP_LINKS[it.item_id] ?? []).map((l) => (
          <Link key={l.to} to={l.to} className="rounded-full border border-border px-3 py-1 text-[13px] font-medium text-ink hover:bg-surface-2">
            {l.label}
          </Link>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-4">
        {it.done ? (
          <>
            <Badge tone="good" dot>Done</Badge>
            <Button onClick={onNext}>Next <ArrowRight size={15} /></Button>
          </>
        ) : (
          <Button onClick={check} disabled={busy}>
            {busy ? <Spinner className="h-4 w-4" /> : <CheckCircle2 size={15} />} Check my work
          </Button>
        )}
      </div>
      {why && <div className="mt-3 text-[13px] text-danger">{why}</div>}
    </Card>
  )
}

function VideoBlock({ it, onDone, onNext }: { it: BootItem; onDone: () => void; onNext: () => void }) {
  const [src, setSrc] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [finished, setFinished] = useState(it.done)
  const furthest = useRef(0)

  const start = async () => {
    setErr(null)
    setBusy(true)
    try {
      const v = await startVideo(it.item_id)
      setSrc(v.url)
    } catch (e) {
      setErr((e as Error).message)
    }
    setBusy(false)
  }

  const ended = async () => {
    if (it.done) return setFinished(true)
    try {
      await completeVideo(it.item_id)
      setFinished(true)
      onDone()
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  return (
    <Card>
      {src ? (
        <video
          src={src}
          autoPlay
          controls
          playsInline
          disablePictureInPicture
          controlsList="nodownload noplaybackrate"
          onContextMenu={(e) => e.preventDefault()}
          className="aspect-video w-full rounded-[10px] bg-black"
          onTimeUpdate={(e) => {
            const v = e.currentTarget
            if (v.currentTime <= furthest.current + 2) furthest.current = Math.max(furthest.current, v.currentTime)
          }}
          onSeeking={(e) => {
            const v = e.currentTarget
            if (!it.done && v.currentTime > furthest.current + 2) v.currentTime = furthest.current
          }}
          onRateChange={(e) => {
            if (!it.done) e.currentTarget.playbackRate = 1
          }}
          onEnded={ended}
        />
      ) : (
        <button
          onClick={start}
          disabled={busy}
          className="grid aspect-video w-full place-items-center rounded-[10px] bg-[#0E0E18] text-white transition-opacity hover:opacity-90"
        >
          <span className="flex flex-col items-center gap-3">
            {busy ? <Spinner className="h-8 w-8" /> : <PlayCircle size={64} />}
            <span className="text-sm font-semibold tracking-wide">{it.done ? 'Watch again' : 'Play video'}</span>
          </span>
        </button>
      )}
      {err && <div className="mt-3 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-[13px] text-muted">
          {finished ? 'Done. The next step is open.' : 'Watch to the end. Skipping ahead and speeding up are turned off.'}
        </p>
        {finished && (
          <Button onClick={onNext}>
            Next <ArrowRight size={15} />
          </Button>
        )}
      </div>
    </Card>
  )
}

function LessonBody({ id }: { id: string }) {
  const lesson = findLesson(id)
  if (!lesson) return null
  return (
    <>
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
    </>
  )
}

/** Questions plus answer buttons, shared by quizzes, drills and the exam. */
function Questions({
  questions, answers, setAnswers, result,
}: {
  questions: QuizQuestion[]
  answers: Record<number, number>
  setAnswers: (f: (a: Record<number, number>) => Record<number, number>) => void
  result: QuizResult | null
}) {
  return (
    <div className="space-y-5">
      {questions.map((q, n) => {
        const r = result?.results?.find((x) => x.idx === q.idx)
        return (
          <div key={q.idx}>
            <div className="mb-2 flex gap-2 text-[14px] font-semibold text-ink">
              <span>{n + 1}.</span>
              <span className="flex-1">{q.q}</span>
              {r && (r.correct ? <CheckCircle2 size={17} className="shrink-0 text-good" /> : <XCircle size={17} className="shrink-0 text-danger" />)}
            </div>
            <div className="space-y-1.5">
              {q.options.map((o, oi) => {
                const picked = answers[q.idx] === oi
                const right = r?.answer != null && oi === r.answer
                const wrong = result && picked && r && !r.correct
                return (
                  <button
                    key={oi}
                    disabled={!!result}
                    onClick={() => setAnswers((a) => ({ ...a, [q.idx]: oi }))}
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
            {r?.why && <div className="mt-1.5 text-[12px] text-muted">{r.why}</div>}
          </div>
        )
      })}
    </div>
  )
}

function QuizBlock({
  it, settings, onDone, onNext,
}: {
  it: BootItem
  settings: BootStatus['settings']
  onDone: () => void
  onNext: () => void
}) {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [result, setResult] = useState<QuizResult | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const canTake = !it.done && !it.retry_at

  useEffect(() => {
    setQuestions(null)
    setAnswers({})
    setResult(null)
    setErr(null)
    if (canTake) getQuiz(it.item_id).then((q) => setQuestions(q.questions)).catch((e) => setErr(e.message))
  }, [it.item_id, canTake])

  const submit = async () => {
    setBusy(true)
    try {
      const r = await submitQuiz(it.item_id, answers)
      setResult(r)
      onDone()
    } catch (e) {
      setErr((e as Error).message)
    }
    setBusy(false)
  }

  const label = it.kind === 'drill' ? 'Drill' : 'Quiz'

  if (it.done && !result)
    return (
      <Card className="border-good/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-good">
            <CheckCircle2 size={18} /> {label} passed · {it.score}%
          </div>
          <Button onClick={onNext}>
            Next <ArrowRight size={15} />
          </Button>
        </div>
      </Card>
    )

  if (it.retry_at && !result)
    return (
      <Card className="border-danger/40">
        <div className="flex items-center gap-2 text-sm font-semibold text-danger">
          <AlertTriangle size={17} /> Locked until {fmtRetry(it.retry_at)}
        </div>
        <p className="mt-1 text-[13px] text-muted">
          You did not hit {settings.pass_score}%. Reread the lesson tonight. Tomorrow you get another try.
        </p>
      </Card>
    )

  const allAnswered = !!questions && questions.every((q) => answers[q.idx] != null)

  return (
    <Card>
      <h2 className="mb-1 text-base font-semibold text-ink">{label}</h2>
      <p className="mb-4 text-[13px] text-muted">
        {settings.pass_score}% to pass. Miss it and this locks until tomorrow. One shot a day, so read carefully.
      </p>
      {err && <div className="mb-3 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      {!questions ? (
        !err && <Spinner className="h-5 w-5" />
      ) : (
        <Questions questions={questions} answers={answers} setAnswers={setAnswers} result={result} />
      )}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        {result ? (
          <div className={`text-sm font-semibold ${result.passed ? 'text-good' : 'text-danger'}`}>
            {result.score}% ·{' '}
            {result.passed
              ? 'Passed.'
              : `Not yet. ${result.retry_at ? `Locked until ${fmtRetry(result.retry_at)}.` : ''} The red ones are wrong. Reread and come back.`}
          </div>
        ) : (
          <div className="text-[13px] text-faint">{allAnswered ? 'Check every answer, then submit.' : 'Answer every question.'}</div>
        )}
        {result ? (
          result.passed ? (
            <Button onClick={onNext}>
              Next <ArrowRight size={15} />
            </Button>
          ) : (
            <Link to="/academy">
              <Button variant="outline">Back to Ignition</Button>
            </Link>
          )
        ) : (
          <Button onClick={submit} disabled={!allAnswered || busy}>
            {busy ? 'Grading…' : 'Submit answers'}
          </Button>
        )}
      </div>
    </Card>
  )
}

function ExamBlock({ it, status, onDone }: { it: BootItem; status: BootStatus; onDone: () => void }) {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [result, setResult] = useState<QuizResult | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const answersRef = useRef(answers)
  answersRef.current = answers
  const sentRef = useRef(false)
  const s = status.settings

  const load = async () => {
    try {
      const q = await getQuiz(it.item_id)
      setQuestions(q.questions)
      setEndsAt(q.ends_at ? new Date(q.ends_at).getTime() : null)
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  // Resume an exam already in progress (a refresh does not reset the clock).
  useEffect(() => {
    if (status.exam_started_at && !it.done && !questions) load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.exam_started_at])

  useEffect(() => {
    if (!endsAt || result) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [endsAt, result])

  const submit = async () => {
    if (sentRef.current) return
    sentRef.current = true
    setBusy(true)
    try {
      setResult(await submitQuiz(it.item_id, answersRef.current))
      onDone()
    } catch (e) {
      setErr((e as Error).message)
      sentRef.current = false
    }
    setBusy(false)
  }

  const left = endsAt ? Math.max(0, endsAt - now) : null
  useEffect(() => {
    if (left === 0 && !result) submit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left])

  const begin = async () => {
    setBusy(true)
    setErr(null)
    try {
      const r = await startExam()
      if (r.timed_out) {
        setErr('Your last sitting ran out of time and counts as a fail.')
        onDone()
      } else await load()
    } catch (e) {
      setErr((e as Error).message)
    }
    setBusy(false)
  }

  if (it.done && !result)
    return (
      <Card className="border-good/40">
        <div className="flex items-center gap-2 text-sm font-semibold text-good">
          <Award size={18} /> Final exam passed · {it.score}%
        </div>
      </Card>
    )

  if (it.retry_at && !result)
    return (
      <Card className="border-danger/40">
        <div className="flex items-center gap-2 text-sm font-semibold text-danger">
          <AlertTriangle size={17} /> Locked until {fmtRetry(it.retry_at)}
        </div>
        <p className="mt-1 text-[13px] text-muted">Go back through the drills and the lessons you found hardest. You get one sitting a day.</p>
      </Card>
    )

  if (!questions)
    return (
      <Card>
        <h2 className="mb-2 text-base font-semibold text-ink">Before you start</h2>
        <ul className="mb-4 space-y-1.5 text-[14px] text-ink/90">
          <li>50 scenario questions from all ten days, in random order.</li>
          <li>{s.exam_minutes} minutes. The clock runs on the server, so refreshing or closing the page does not stop it.</li>
          <li>When time runs out, whatever you have answered is submitted.</li>
          <li>{s.pass_score}% to pass. That is 27 of 30.</li>
          <li>Fail and the exam locks until tomorrow. Craig sees every score.</li>
        </ul>
        {err && <div className="mb-3 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
        <Button onClick={begin} disabled={busy}>
          <Timer size={15} /> Start the {s.exam_minutes} minute exam
        </Button>
      </Card>
    )

  const mins = left != null ? Math.floor(left / 60000) : 0
  const secs = left != null ? Math.floor((left % 60000) / 1000) : 0
  const answered = questions.filter((q) => answers[q.idx] != null).length

  return (
    <>
      {!result && (
        <div className="sticky top-0 z-10 -mx-1 flex items-center justify-between rounded-[12px] border border-border bg-surface/95 px-4 py-2.5 shadow-[var(--shadow-sm)] backdrop-blur">
          <span className="text-[13px] text-muted">
            {answered} of {questions.length} answered
          </span>
          <span className={`flex items-center gap-1.5 text-sm font-semibold tnum ${left != null && left < 5 * 60000 ? 'text-danger' : 'text-ink'}`}>
            <Timer size={15} /> {mins}:{String(secs).padStart(2, '0')}
          </span>
        </div>
      )}
      <Card>
        {err && <div className="mb-3 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
        <Questions questions={questions} answers={answers} setAnswers={setAnswers} result={result} />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          {result ? (
            <div className={`text-sm font-semibold ${result.passed ? 'text-good' : 'text-danger'}`}>
              {result.timed_out ? 'Time ran out. ' : ''}
              {result.score}% · {result.passed ? 'Passed. Craig has been told.' : `Not yet. Locked until ${result.retry_at ? fmtRetry(result.retry_at) : 'tomorrow'}.`}
            </div>
          ) : (
            <div className="text-[13px] text-faint">Submit when you are sure. You get one sitting today.</div>
          )}
          {result ? (
            <Link to="/academy">
              <Button variant="outline">Back to Ignition</Button>
            </Link>
          ) : (
            <Button onClick={submit} disabled={busy}>
              {busy ? 'Grading…' : 'Submit exam'}
            </Button>
          )}
        </div>
      </Card>
    </>
  )
}

function AssignmentBlock({ it, onDone, onNext }: { it: BootItem; onDone: () => void; onNext: () => void }) {
  const { session } = useAuth()
  const a = findAssignment(it.item_id)
  const [body, setBody] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const min = it.min_chars ?? a?.minChars ?? 200

  useEffect(() => {
    if (!session) return
    supabase
      .from('training_submissions')
      .select('body')
      .eq('user_id', session.user.id)
      .eq('item_id', it.item_id)
      .maybeSingle()
      .then(({ data }) => {
        setBody(data?.body ?? '')
        setLoaded(true)
      })
  }, [it.item_id, session])

  if (!a) return null
  const locked = it.sub_status === 'approved' || it.sub_status === 'submitted'
  const len = body.trim().length

  const submit = async () => {
    setBusy(true)
    setErr(null)
    try {
      await submitAssignment(it.item_id, body)
      onDone()
    } catch (e) {
      setErr((e as Error).message)
    }
    setBusy(false)
  }

  return (
    <>
      <Card>
        <h2 className="mb-2 flex items-center gap-2 text-base font-semibold text-ink">
          <PenLine size={18} className="text-accent" /> The assignment
        </h2>
        <p className="text-[14px] leading-relaxed text-ink/90">{a.prompt}</p>
        <p className="mt-3 text-[12px] text-faint">
          Your own words. Craig reads every one and either approves it or sends it back with notes. A redo blocks the next day until it is fixed.
        </p>
      </Card>

      {it.sub_status === 'redo' && it.feedback && (
        <Card className="border-danger/40">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-danger">Craig sent this back</div>
          <p className="mt-1 whitespace-pre-wrap text-[14px] text-ink">{it.feedback}</p>
        </Card>
      )}
      {it.sub_status === 'approved' && (
        <Card className="border-good/40">
          <div className="flex items-center gap-2 text-sm font-semibold text-good">
            <CheckCircle2 size={18} /> Approved by Craig
          </div>
          {it.feedback && <p className="mt-1 whitespace-pre-wrap text-[14px] text-ink">{it.feedback}</p>}
        </Card>
      )}

      <Card>
        {!loaded ? (
          <Spinner className="h-5 w-5" />
        ) : (
          <>
            <Textarea rows={14} value={body} onChange={(e) => setBody(e.target.value)} disabled={locked} placeholder="Write it here…" />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <span className={`text-[12px] ${len >= min ? 'text-good' : 'text-faint'}`}>
                {len} of at least {min} characters
              </span>
              {err && <span className="text-[13px] text-danger">{err}</span>}
              {it.sub_status === 'submitted' ? (
                <div className="flex items-center gap-3">
                  <Badge tone="info">Turned in. Waiting on Craig.</Badge>
                  <Button onClick={onNext}>
                    Next <ArrowRight size={15} />
                  </Button>
                </div>
              ) : it.sub_status === 'approved' ? (
                <Button onClick={onNext}>
                  Next <ArrowRight size={15} />
                </Button>
              ) : (
                <Button onClick={submit} disabled={busy || len < min}>
                  {busy ? 'Turning in…' : it.sub_status === 'redo' ? 'Turn in the redo' : 'Turn it in'}
                </Button>
              )}
            </div>
          </>
        )}
      </Card>
    </>
  )
}

// =====================================================================
// Admin: every rep's Ignition, assignment reviews and role play grading
// =====================================================================
type Submission = { user_id: string; item_id: string; body: string; status: string; feedback: string | null; submitted_at: string }
type Grade = { user_id: string; rp_id: string; avg: number; passed: boolean; notes: string | null; created_at: string }

function TeamBootcamp() {
  const [team, setTeam] = useState<TeamMember[]>([])
  const [statuses, setStatuses] = useState<Record<string, BootStatus>>({})
  const [subs, setSubs] = useState<Submission[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [grading, setGrading] = useState<{ rep: TeamMember; rp: string } | null>(null)

  const load = async () => {
    const t = (await loadTeam()).filter((m) => m.team === 'sales')
    setTeam(t)
    const all = await Promise.all(t.map((m) => loadStatus(m.id).then((s) => [m.id, s] as const)))
    setStatuses(Object.fromEntries(all))
    const [{ data: sb }, { data: gr }] = await Promise.all([
      supabase.from('training_submissions').select('*').order('submitted_at', { ascending: false }),
      supabase.from('training_roleplay_grades').select('*').order('created_at', { ascending: false }),
    ])
    setSubs((sb as Submission[]) ?? [])
    setGrades((gr as Grade[]) ?? [])
  }
  useEffect(() => {
    load()
  }, [])

  return (
    <Card>
      <div className="mb-1 text-base font-semibold text-ink">Your reps (admin)</div>
      <p className="mb-4 text-[13px] text-muted">Only you see this. Review assignments here. Role plays are AI graded; click one to read the transcript or override the grade.</p>
      {team.length === 0 ? (
        <div className="text-[13px] text-muted">No sales reps yet.</div>
      ) : (
        <div className="space-y-5">
          {team.map((rep) => {
            const st = statuses[rep.id]
            if (!st) return <Spinner key={rep.id} className="h-5 w-5" />
            const prog = progress(st)
            const fails = st.items.reduce((n, i) => n + Math.max(0, i.attempts - (i.done && i.kind !== 'roleplay' ? 1 : 0)), 0)
            const cooling = st.items.filter((i) => i.retry_at)
            const toReview = subs.filter((s) => s.user_id === rep.id && s.status === 'submitted')
            return (
              <div key={rep.id} className="rounded-[12px] border border-border p-4">
                <div className="mb-2 flex flex-wrap items-center gap-3">
                  <Avatar name={rep.name || rep.email} size={30} />
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-ink">{rep.name || rep.email}</div>
                    <div className="text-[12px] text-muted">
                      {st.certified ? 'Certified' : `Day ${currentDay(st)} of ${DAYS.length}`} · {prog.done} of {prog.total} steps · {fails} failed tries
                      {cooling.length ? ` · locked until tomorrow on ${itemTitle(cooling[0])}` : ''}
                    </div>
                  </div>
                  {rep.name === 'Test Rep' && !st.certified && (
                    <button
                      onClick={async () => {
                        const { error } = await supabase.rpc('bootcamp_test_skip_day', { p_user: rep.id })
                        if (error) alert(error.message)
                        else load()
                      }}
                      className="rounded-full border border-border px-3 py-1 text-[12px] font-medium text-muted hover:text-ink"
                    >
                      Test only: skip to tomorrow
                    </button>
                  )}
                  {st.certified && (
                    <Badge tone="good" dot>
                      <Award size={13} /> Certified
                    </Badge>
                  )}
                </div>
                <Bar pct={prog.pct} />

                {toReview.length > 0 && (
                  <div className="mt-4 space-y-3">
                    <div className="text-[12px] font-semibold uppercase tracking-wider text-info">Waiting on your review</div>
                    {toReview.map((s) => (
                      <ReviewCard key={s.item_id} rep={rep} sub={s} onDone={load} />
                    ))}
                  </div>
                )}

                <div className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-faint">Role plays</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ROLE_PLAYS.map((rp) => {
                    const item = st.items.find((i) => i.item_id === rp.id)
                    const last = grades.find((g) => g.user_id === rep.id && g.rp_id === rp.id)
                    return (
                      <button
                        key={rp.id}
                        onClick={() => setGrading({ rep, rp: rp.id })}
                        className={`rounded-full border px-3 py-1 text-[12px] font-medium ${
                          item?.done ? 'border-good bg-good-soft text-good' : last ? 'border-danger/50 text-danger' : 'border-border text-muted hover:text-ink'
                        }`}
                      >
                        {rp.title}
                        {item?.done ? ' · passed' : last ? ` · ${Number(last.avg).toFixed(1)}, not yet` : ''}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {grading && createPortal(<Scorecard rep={grading.rep} rpId={grading.rp} onClose={() => setGrading(null)} onDone={load} />, document.body)}
    </Card>
  )
}

function ReviewCard({ rep, sub, onDone }: { rep: TeamMember; sub: Submission; onDone: () => void }) {
  const [note, setNote] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const a = findAssignment(sub.item_id)
  const day = DAYS.find((d) => d.assignment?.id === sub.item_id)?.day
  const act = async (status: 'approved' | 'redo') => {
    setBusy(true)
    setErr(null)
    try {
      await reviewAssignment(rep.id, sub.item_id, status, note)
      onDone()
    } catch (e) {
      setErr((e as Error).message)
    }
    setBusy(false)
  }
  return (
    <div className="rounded-[10px] border border-border bg-surface-2/40 p-3">
      <div className="text-sm font-semibold text-ink">
        Day {day}: {a?.title}
      </div>
      <details className="mt-1">
        <summary className="cursor-pointer text-[12px] text-muted">The assignment</summary>
        <p className="mt-1 text-[12px] text-muted">{a?.prompt}</p>
      </details>
      <p className="mt-2 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-[8px] bg-surface px-3 py-2 text-[13px] text-ink">{sub.body}</p>
      <Textarea rows={2} className="mt-2" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Notes for the rep (required for a redo)" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => act('approved')} disabled={busy}>
          Approve
        </Button>
        <Button size="sm" variant="outline" onClick={() => act('redo')} disabled={busy}>
          Send back for a redo
        </Button>
        {err && <span className="text-[12px] text-danger">{err}</span>}
      </div>
    </div>
  )
}

function Scorecard({ rep, rpId, onClose, onDone }: { rep: TeamMember; rpId: string; onClose: () => void; onDone: () => void }) {
  const rp = findRolePlay(rpId)!
  const [scores, setScores] = useState<(number | null)[]>(() => rp.criteria.map(() => null))
  const [notes, setNotes] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [res, setRes] = useState<{ avg: number; passed: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [ai, setAi] = useState<(RpSession & { summary: string | null })[] | null>(null)
  useEffect(() => {
    rpSessions(rpId, rep.id).then(setAi).catch(() => setAi([]))
  }, [rpId, rep.id])
  const filled = scores.every((s) => s != null)
  const avg = useMemo(() => (filled ? (scores as number[]).reduce((a, b) => a + b, 0) / scores.length : null), [scores, filled])
  const save = async () => {
    setBusy(true)
    setErr(null)
    try {
      setRes(await gradeRoleplay(rep.id, rpId, scores as number[], notes))
      onDone()
    } catch (e) {
      setErr((e as Error).message)
    }
    setBusy(false)
  }
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={`${rp.title}: ${rep.name || rep.email}`}
      footer={
        res ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={save} disabled={!filled || busy}>Save grade</Button>
          </>
        )
      }
    >
      <p className="mb-4 text-[13px] text-muted">{rp.detail}</p>
      <div className="mb-5">
        <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-faint">AI role play attempts</div>
        {ai === null ? (
          <Spinner className="h-5 w-5" />
        ) : ai.length === 0 ? (
          <div className="text-[13px] text-muted">No attempts yet.</div>
        ) : (
          <div className="space-y-2">
            {ai.map((p) => (
              <details key={p.id} className="rounded-[10px] border border-border px-3 py-2">
                <summary className="cursor-pointer text-[13px] font-medium text-ink">
                  {new Date(p.graded_at ?? p.created_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} ·{' '}
                  {p.status === 'open' ? (
                    <span className="text-info">in progress</span>
                  ) : (
                    <span className={p.passed ? 'text-good' : 'text-danger'}>
                      {Number(p.avg).toFixed(1)} of 5, {p.passed ? 'passed' : 'not yet'}
                    </span>
                  )}
                </summary>
                <div className="mt-3 space-y-4">
                  {p.status === 'graded' && <RpScore res={{ avg: Number(p.avg), passed: !!p.passed, feedback: p.feedback ?? [], summary: p.summary }} />}
                  <RpTranscript turns={p.transcript} ownerLabel={rpId === 'rp_portal' ? 'Craig (AI)' : 'Owner (AI)'} repLabel={rep.name?.split(' ')[0] || 'Rep'} />
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
      <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-faint">Your grade (optional, overrides the AI)</div>
      <div className="space-y-3">
        {rp.criteria.map((c, i) => (
          <div key={c}>
            <div className="mb-1 text-[13px] font-medium text-ink">{c}</div>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  disabled={!!res}
                  onClick={() => setScores((s) => s.map((x, k) => (k === i ? v : x)))}
                  className={`h-8 w-9 rounded-[8px] border text-[13px] font-semibold ${
                    scores[i] === v
                      ? v >= 4
                        ? 'border-good bg-good-soft text-good'
                        : v === 3
                          ? 'border-warn bg-warn-soft text-warn'
                          : 'border-danger bg-danger-soft text-danger'
                      : 'border-border text-muted hover:text-ink'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Textarea rows={3} className="mt-4" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What to keep doing, what to fix" disabled={!!res} />
      <div className="mt-3 text-[13px]">
        {res ? (
          <span className={`font-semibold ${res.passed ? 'text-good' : 'text-danger'}`}>
            {res.passed ? 'Passed' : 'Not yet'} · average {Number(res.avg).toFixed(1)}. {rep.name?.split(' ')[0] ?? 'The rep'} has been notified.
          </span>
        ) : avg != null ? (
          <span className="text-muted">
            Average {avg.toFixed(1)}. Passing is {BOOTCAMP.roleplayPassAvg} with nothing below {BOOTCAMP.roleplayMin}.
          </span>
        ) : (
          <span className="text-faint">Score every line from 1 to 5.</span>
        )}
        {err && <div className="mt-1 text-danger">{err}</div>}
      </div>
    </Modal>
  )
}

// =====================================================================
// AI role play: chat with an AI owner, then get graded on the scorecard
// =====================================================================
type SpeechRec = {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
}
const SpeechRecCtor: (new () => SpeechRec) | undefined =
  typeof window !== 'undefined'
    ? ((window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition)
    : undefined

function scoreTone(n: number) {
  return n >= 4 ? 'border-good bg-good-soft text-good' : n === 3 ? 'border-warn bg-warn-soft text-warn' : 'border-danger bg-danger-soft text-danger'
}

function RpScore({ res }: { res: { avg: number; passed: boolean; feedback: RpFeedback[]; summary: string | null } }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={res.passed ? 'good' : 'danger'} dot>
          {res.passed ? 'Passed' : 'Not yet'}
        </Badge>
        <span className="text-sm text-ink">
          Average <b>{Number(res.avg).toFixed(1)}</b> of 5. Passing is {BOOTCAMP.roleplayPassAvg} with nothing below {BOOTCAMP.roleplayMin}.
        </span>
      </div>
      {res.summary && <p className="text-[14px] text-ink">{res.summary}</p>}
      <div className="divide-y divide-border rounded-[10px] border border-border">
        {res.feedback.map((f) => (
          <div key={f.criterion} className="flex gap-3 px-4 py-3">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-[8px] border text-[13px] font-semibold ${scoreTone(f.score)}`}>{f.score}</span>
            <div>
              <div className="text-[13px] font-semibold text-ink">{f.criterion}</div>
              <div className="text-[13px] text-muted">{f.note}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function RpTranscript({ turns, ownerLabel, repLabel = 'You' }: { turns: RpTurn[]; ownerLabel: string; repLabel?: string }) {
  return (
    <div className="space-y-3">
      {turns.map((t, i) => (
        <div key={i} className={`flex ${t.role === 'rep' ? 'justify-end' : 'justify-start'}`}>
          <div
            className={`max-w-[85%] whitespace-pre-wrap rounded-[14px] px-4 py-2.5 text-[14px] ${
              t.role === 'rep' ? 'bg-accent/15 text-ink' : 'border border-border bg-surface-2/60 text-ink'
            }`}
          >
            <div className="mb-0.5 text-[11px] font-semibold uppercase tracking-wider text-faint">{t.role === 'rep' ? repLabel : ownerLabel}</div>
            {t.text}
          </div>
        </div>
      ))}
    </div>
  )
}

/** Craig only: watch the AI play a strong rep against the same AI owner, then see it graded. */
function ExampleCall({ id, ownerLabel }: { id: string; ownerLabel: string }) {
  const [turns, setTurns] = useState<RpTurn[]>([])
  const [intro, setIntro] = useState<string | null>(null)
  const [state, setState] = useState<'idle' | 'talking' | 'grading' | 'done'>('idle')
  const [res, setRes] = useState<{ avg: number; passed: boolean; feedback: RpFeedback[]; summary: string } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const run = async () => {
    setErr(null)
    setRes(null)
    setTurns([])
    setState('talking')
    try {
      let r = await rpExampleTurn(id)
      setIntro(r.ctx.intro)
      setTurns(r.transcript)
      for (let i = 0; i < 14 && !r.ended; i++) {
        r = await rpExampleTurn(id, r.ctx, r.transcript)
        setTurns(r.transcript)
      }
      setState('grading')
      setRes(await rpExampleGrade(id, r.ctx, r.transcript))
      setState('done')
    } catch (e) {
      setErr((e as Error).message)
      setState('idle')
    }
  }
  return (
    <Card>
      <div className="mb-1 text-base font-semibold text-ink">Example call</div>
      <p className="mb-4 text-[13px] text-muted">
        Only you see this. The AI plays a strong rep against the same AI owner your reps get, then the call is graded on the real scorecard. Nothing is saved. Each run is a new owner and a new call.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} disabled={state === 'talking' || state === 'grading'}>
          {state === 'talking' || state === 'grading' ? <Spinner className="h-4 w-4" /> : <PlayCircle size={15} />} {turns.length ? 'Run another example' : 'Watch an example call'}
        </Button>
        {state === 'talking' && <span className="text-[12px] text-faint">The call is playing out. About a minute.</span>}
        {state === 'grading' && <span className="text-[12px] text-faint">Grading against the scorecard. About 30 seconds.</span>}
      </div>
      {err && <div className="mt-3 text-[13px] text-danger">{err}</div>}
      {intro && <div className="mt-4 text-[13px] italic text-muted">{intro}</div>}
      {turns.length > 0 && (
        <div className="mt-3">
          <RpTranscript turns={turns} ownerLabel={ownerLabel} repLabel="Rep" />
        </div>
      )}
      {res && (
        <div className="mt-5">
          <RpScore res={res} />
        </div>
      )}
    </Card>
  )
}

/** Keyed by role play so moving from one role play to another starts fresh, never mid call in the old one. */
export function RolePlay() {
  const { id = '' } = useParams()
  return <RolePlayPage key={id} id={id} />
}

function RolePlayPage({ id }: { id: string }) {
  const { profile } = useAuth()
  const { status, error, reload } = useBootcamp()
  const rp = findRolePlay(id)
  const ownerLabel = id === 'rp_portal' ? 'Craig' : 'Owner'

  const [past, setPast] = useState<(RpSession & { summary: string | null })[] | null>(null)
  const [session, setSession] = useState<string | null>(null)
  const [intro, setIntro] = useState<string | null>(null)
  const [turns, setTurns] = useState<RpTurn[]>([])
  const [ended, setEnded] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState<null | 'start' | 'say' | 'grade'>(null)
  const [err, setErr] = useState<string | null>(null)
  const [result, setResult] = useState<RpResult | null>(null)
  const [listening, setListening] = useState(false)
  const [voice, setVoice] = useState(false)
  const recRef = useRef<SpeechRec | null>(null)
  const baseRef = useRef('')
  const endRef = useRef<HTMLDivElement | null>(null)

  const loadPast = () => {
    if (!profile) return
    rpSessions(id, profile.id)
      .then((rows) => {
        setPast(rows)
        const open = rows.find((r) => r.status === 'open')
        if (open && !session) {
          setSession(open.id)
          setTurns(open.transcript)
        }
      })
      .catch((e) => setErr((e as Error).message))
  }
  useEffect(() => {
    loadPast()
  }, [id, profile?.id])
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [turns.length, busy])
  useEffect(
    () => () => {
      recRef.current?.stop()
    },
    [],
  )

  if (error) return <div className="text-sm text-danger">{error}</div>
  if (!status || !rp) return rp ? <Loading /> : <div className="text-sm text-muted">Not found. <Link to="/academy" className="text-accent">Back to Ignition</Link></div>
  const it = status.items.find((i) => i.item_id === id)
  const day = DAYS.find((d) => d.day === it?.day)
  const lastGraded = past?.find((r) => r.status === 'graded')
  // Two tries a day: locked after the second failed attempt on the same ET day (matches the roleplay function).
  const etDay = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
  const gradedRuns = past?.filter((r) => r.status === 'graded') ?? []
  const failsToday = gradedRuns.filter((r) => !r.passed && etDay(new Date(r.graded_at ?? r.created_at)) === etDay(new Date())).length
  const failedToday = profile?.role !== 'admin' && !gradedRuns.some((r) => r.passed) && failsToday >= RP_TRIES_PER_DAY
  const repTurns = turns.filter((t) => t.role === 'rep').length

  const speak = (s: string) => {
    if (!voice || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(s.replace(/\([^)]*\)/g, '')))
  }

  const start = async () => {
    setBusy('start')
    setErr(null)
    setResult(null)
    try {
      const r = await rpStart(id)
      setSession(r.session_id)
      setIntro(r.intro)
      setTurns(r.transcript)
      setEnded(false)
      speak(r.transcript[0]?.text ?? '')
    } catch (e) {
      setErr((e as Error).message)
    }
    setBusy(null)
  }

  const stopMic = () => {
    const r = recRef.current
    recRef.current = null
    if (r) {
      // The recognizer sends one last result after stop(); drop it so a sent reply stays cleared.
      r.onresult = null
      r.stop()
    }
    setListening(false)
  }
  const toggleMic = () => {
    if (listening) return stopMic()
    if (!SpeechRecCtor) return setErr('Talking needs Chrome, Edge or Safari. You can type instead.')
    const r = new SpeechRecCtor()
    r.continuous = true
    r.interimResults = true
    r.lang = 'en-US'
    baseRef.current = text ? text.trimEnd() + ' ' : ''
    r.onresult = (e) => {
      if (recRef.current !== r) return
      let finals = ''
      let interim = ''
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) finals += res[0].transcript
        else interim += res[0].transcript
      }
      setText(baseRef.current + finals + interim)
    }
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    recRef.current = r
    r.start()
    setListening(true)
  }

  const send = async () => {
    const t = text.trim()
    if (!t || !session || busy) return
    stopMic()
    setBusy('say')
    setErr(null)
    setTurns((x) => [...x, { role: 'rep', text: t }])
    setText('')
    try {
      const r = await rpSay(session, t)
      setTurns((x) => [...x, { role: 'owner', text: r.reply }])
      if (r.ended) setEnded(true)
      speak(r.reply)
    } catch (e) {
      setErr((e as Error).message)
      setTurns((x) => x.slice(0, -1))
      setText(t)
    }
    setBusy(null)
  }

  const finish = async () => {
    if (!session) return
    stopMic()
    setBusy('grade')
    setErr(null)
    try {
      const r = await rpFinish(session)
      setResult(r)
      setSession(null)
      reload()
      loadPast()
    } catch (e) {
      setErr((e as Error).message)
    }
    setBusy(null)
  }

  return (
    <div className="anim-in mx-auto max-w-3xl space-y-6 pb-10">
      <Link to="/academy" className="inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-ink">
        <ArrowLeft size={15} /> Ignition
      </Link>
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-faint">
          {it ? `Day ${it.day} · ${day?.title} · ` : ''}AI role play
        </div>
        <h1 className="mt-1 text-2xl font-semibold text-ink">Role play: {rp.title}</h1>
        <p className="mt-2 text-[15px] text-muted">{rp.detail}</p>
      </div>

      {result ? (
        <Card>
          <div className="mb-3 text-base font-semibold text-ink">Your scorecard</div>
          <RpScore res={result} />
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/academy">
              <Button>
                Back to Ignition <ArrowRight size={15} />
              </Button>
            </Link>
            {!result.passed && <span className="self-center text-[13px] text-muted">Read every note. You get two tries a day on each role play.</span>}
          </div>
        </Card>
      ) : session ? (
        <Card>
          {intro && <div className="mb-4 rounded-[10px] border border-accent/30 bg-accent/5 px-4 py-3 text-[13px] text-ink">{intro}</div>}
          <RpTranscript turns={turns} ownerLabel={ownerLabel} />
          {busy === 'say' && <div className="mt-3 flex items-center gap-2 text-[13px] text-muted"><Spinner className="h-4 w-4" /> {ownerLabel === 'Craig' ? 'Craig' : 'The owner'} is answering</div>}
          {ended && <div className="mt-4 rounded-[10px] border border-warn/40 bg-warn-soft px-4 py-3 text-[13px] text-warn">The call is over. End it and get graded.</div>}
          <div ref={endRef} />
          {!ended && (
            <div className="mt-5">
              <Textarea
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                }}
                placeholder={listening ? 'Listening. Talk like you are on the phone.' : 'Type what you would say, or tap the mic and talk. Enter sends.'}
                disabled={busy === 'grade'}
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button onClick={send} disabled={!text.trim() || !!busy}>
                  Send
                </Button>
                <Button variant="outline" onClick={toggleMic} disabled={!!busy}>
                  <Mic size={15} className={listening ? 'text-danger' : ''} /> {listening ? 'Stop talking' : 'Talk'}
                </Button>
                <label className="ml-1 flex cursor-pointer items-center gap-1.5 text-[13px] text-muted">
                  <input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> Read replies aloud
                </label>
              </div>
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button variant={ended ? 'primary' : 'outline'} onClick={finish} disabled={!!busy || repTurns === 0}>
              {busy === 'grade' ? <Spinner className="h-4 w-4" /> : <FileCheck2 size={15} />} End and get graded
            </Button>
            <span className="text-[12px] text-faint">{busy === 'grade' ? 'Grading against the scorecard. About 30 seconds.' : 'Graded on the scorecard below, same as Craig would.'}</span>
          </div>
          {err && <div className="mt-3 text-[13px] text-danger">{err}</div>}
        </Card>
      ) : (
        <Card>
          <div className="mb-2 text-base font-semibold text-ink">How it works</div>
          <ul className="list-disc space-y-1 pl-5 text-[14px] text-ink/90">
            <li>An AI plays {id === 'rp_portal' ? 'Craig' : 'a real business owner'}. It stays in character and reacts like a person would. Push too hard and it will hang up.</li>
            <li>Type what you would say, or tap Talk and say it out loud. Keep it short, like a real call.</li>
            <li>When the call ends, click End and get graded. You get a score and a note on every line of the scorecard.</li>
            <li>Pass with an average of {BOOTCAMP.roleplayPassAvg} and nothing below {BOOTCAMP.roleplayMin}. You get two tries a day. Miss both and it opens again tomorrow. Craig sees every transcript.</li>
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {it && !it.unlocked && !it.done ? (
              <Badge tone="neutral"><Lock size={12} /> Opens when the rest of Day {it.day} is done</Badge>
            ) : failedToday ? (
              <Badge tone="danger" dot>Both tries used today. It opens again tomorrow. Read your feedback below first.</Badge>
            ) : (
              <Button onClick={start} disabled={!!busy || past === null}>
                {busy === 'start' ? <Spinner className="h-4 w-4" /> : <Mic size={15} />} {it?.done ? 'Practice again' : lastGraded ? 'Try again' : 'Start the role play'}
              </Button>
            )}
            {it?.done && <Badge tone="good">Passed {it.score != null ? `${(it.score / 20).toFixed(1)} of 5` : ''}</Badge>}
          </div>
          {err && <div className="mt-3 text-[13px] text-danger">{err}</div>}
        </Card>
      )}

      <Card>
        <div className="mb-2 text-base font-semibold text-ink">The scorecard</div>
        <ol className="list-decimal space-y-1 pl-5 text-[14px] text-ink/90">
          {rp.criteria.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
      </Card>

      {profile?.role === 'admin' && <ExampleCall id={id} ownerLabel={ownerLabel} />}

      {past && past.filter((p) => p.status === 'graded').length > 0 && (
        <Card>
          <div className="mb-3 text-base font-semibold text-ink">Your attempts</div>
          <div className="space-y-3">
            {past
              .filter((p) => p.status === 'graded')
              .map((p) => (
                <details key={p.id} className="rounded-[10px] border border-border px-4 py-3">
                  <summary className="cursor-pointer text-[13px] font-medium text-ink">
                    {new Date(p.graded_at ?? p.created_at).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} ·{' '}
                    <span className={p.passed ? 'text-good' : 'text-danger'}>
                      {Number(p.avg).toFixed(1)} of 5, {p.passed ? 'passed' : 'not yet'}
                    </span>
                  </summary>
                  <div className="mt-3 space-y-5">
                    <RpScore res={{ avg: Number(p.avg), passed: !!p.passed, feedback: p.feedback ?? [], summary: p.summary }} />
                    <div>
                      <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-faint">Transcript</div>
                      <RpTranscript turns={p.transcript} ownerLabel={ownerLabel} />
                    </div>
                  </div>
                </details>
              ))}
          </div>
        </Card>
      )}
    </div>
  )
}
