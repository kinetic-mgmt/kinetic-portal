// Sales Ignition: talks to the database functions in
// supabase/sales_bootcamp_2026-12-06.sql. Grading, unlocking, cooldowns and the
// exam timer all happen on the server; this file only asks and displays.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { DAYS, ROLE_PLAYS, BOOTCAMP, PORTAL_STEPS, WALKTHROUGH_TITLES } from './bootcamp.gen'
import { findLesson } from './training'

export { DAYS, ROLE_PLAYS, BOOTCAMP, PORTAL_STEPS }

export type ItemKind = 'video' | 'lesson' | 'drill' | 'assignment' | 'exam' | 'roleplay' | 'practice'
export type BootItem = {
  item_id: string
  day: number
  kind: ItemKind
  ord: number
  min_chars: number | null
  done: boolean
  done_at: string | null
  score: number | null
  sub_status: 'submitted' | 'approved' | 'redo' | null
  feedback: string | null
  attempts: number
  last_fail_at: string | null
  unlocked: boolean
  retry_at: string | null
}
export type BootStatus = {
  items: BootItem[]
  certified: boolean
  exam_started_at: string | null
  settings: { pass_score: number; exam_minutes: number; roleplay_pass_avg: number; roleplay_min: number }
}
export type QuizQuestion = { idx: number; q: string; options: string[] }
export type QuizResult = {
  score: number
  passed: boolean
  correct?: number
  total?: number
  timed_out?: boolean
  retry_at: string | null
  results?: { idx: number; correct: boolean; answer: number | null; why: string | null }[]
}

const msg = (e: unknown) => (e && typeof e === 'object' && 'message' in e ? String((e as { message: string }).message) : 'Something went wrong')

export async function loadStatus(userId?: string | null): Promise<BootStatus> {
  const { data, error } = await supabase.rpc('bootcamp_status', userId ? { p_user: userId } : {})
  if (error) throw new Error(msg(error))
  return data as BootStatus
}

export function useBootcamp(userId?: string | null) {
  const [status, setStatus] = useState<BootStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reload = useCallback(() => {
    loadStatus(userId)
      .then((s) => {
        setStatus(s)
        setError(null)
      })
      .catch((e) => setError(msg(e)))
  }, [userId])
  useEffect(reload, [reload])
  return { status, error, reload }
}

export async function getQuiz(item: string): Promise<{ questions: QuizQuestion[]; ends_at?: string }> {
  const { data, error } = await supabase.rpc('get_quiz', { p_item: item })
  if (error) throw new Error(msg(error))
  return data
}

export async function submitQuiz(item: string, answers: Record<number, number>): Promise<QuizResult> {
  const { data, error } = await supabase.rpc('submit_quiz', { p_item: item, p_answers: answers })
  if (error) throw new Error(msg(error))
  return data as QuizResult
}

/** Ignition videos: titles by item id. The file and length live in the database. */
export const VIDEO_TITLES: Record<string, string> = {
  v_welcome: 'Welcome: Why Kinetic exists',
  v1: 'Day 1 video: Who we are and how you get paid',
  v2: 'Day 2 video: Sales fundamentals',
  v3: 'Day 3 video: Know what you sell',
  v4: 'Day 4 video: Finding the right people',
  v5: 'Day 5 video: Talking to people',
  v6: 'Day 6 video: The discovery call',
  v7: 'Day 7 video: Recommending and talking price',
  v8: 'Day 8 video: Objections and the handoff',
  v9: 'Day 9 video: Your system and your clients',
  v10: 'Day 10 video: The final exam',
}

export async function startVideo(item: string): Promise<{ url: string; seconds: number }> {
  const { data, error } = await supabase.rpc('start_video', { p_item: item })
  if (error) throw new Error(msg(error))
  const { data: signed, error: e2 } = await supabase.storage.from('bootcamp-videos').createSignedUrl(data.path, 60 * 60 * 3)
  if (e2 || !signed) throw new Error(e2?.message ?? 'Could not load the video.')
  return { url: signed.signedUrl, seconds: data.seconds }
}

export async function completeVideo(item: string) {
  const { error } = await supabase.rpc('complete_video', { p_item: item })
  if (error) throw new Error(msg(error))
}

export async function startExam(): Promise<{ started_at?: string; timed_out?: boolean }> {
  const { data, error } = await supabase.rpc('start_exam')
  if (error) throw new Error(msg(error))
  return data
}

export async function submitAssignment(item: string, body: string) {
  const { error } = await supabase.rpc('submit_assignment', { p_item: item, p_body: body })
  if (error) throw new Error(msg(error))
}

export async function reviewAssignment(user: string, item: string, status: 'approved' | 'redo', feedback: string) {
  const { error } = await supabase.rpc('review_assignment', { p_user: user, p_item: item, p_status: status, p_feedback: feedback })
  if (error) throw new Error(msg(error))
}

export async function gradeRoleplay(user: string, rp: string, scores: number[], notes: string) {
  const { data, error } = await supabase.rpc('grade_roleplay', { p_user: user, p_rp: rp, p_scores: scores, p_notes: notes })
  if (error) throw new Error(msg(error))
  return data as { avg: number; min: number; passed: boolean }
}

// ---- display helpers ---------------------------------------------------------
export const findRolePlay = (id: string) => ROLE_PLAYS.find((r) => r.id === id)
export const findStep = (id: string) => PORTAL_STEPS.find((p) => p.id === id)
export const findAssignment = (id: string) => DAYS.find((d) => d.assignment?.id === id)?.assignment ?? null

export function itemTitle(item: Pick<BootItem, 'item_id' | 'kind' | 'day'>): string {
  if (item.kind === 'video') return VIDEO_TITLES[item.item_id] ?? WALKTHROUGH_TITLES[item.item_id] ?? 'Video'
  if (item.kind === 'practice') return findStep(item.item_id)?.title ?? 'Portal practice'
  if (item.kind === 'lesson') return findLesson(item.item_id)?.title ?? item.item_id
  if (item.kind === 'drill') return `Day ${item.day} drill`
  if (item.kind === 'exam') return 'Final exam'
  if (item.kind === 'assignment') return findAssignment(item.item_id)?.title ?? 'Assignment'
  return `Role play: ${findRolePlay(item.item_id)?.title ?? item.item_id}`
}

export const fmtRetry = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/** The day a rep is on: the first day with anything left. */
export function currentDay(s: BootStatus): number {
  const open = s.items.find((i) => !i.done)
  return open ? open.day : DAYS.length
}

export function progress(s: BootStatus) {
  const required = s.items
  const done = required.filter((i) => i.done && (i.kind !== 'assignment' || i.sub_status === 'approved')).length
  return { done, total: required.length, pct: Math.round((done / Math.max(1, required.length)) * 100) }
}

// ---- AI role plays (edge function: supabase/functions/roleplay) -------------
export type RpTurn = { role: 'owner' | 'rep'; text: string }
export type RpFeedback = { criterion: string; score: number; note: string }
export type RpResult = { avg: number; min: number; passed: boolean; feedback: RpFeedback[]; summary: string }
export type RpSession = {
  id: string
  user_id: string
  rp_id: string
  status: 'open' | 'graded' | 'abandoned'
  transcript: RpTurn[]
  feedback: RpFeedback[] | null
  avg: number | null
  passed: boolean | null
  created_at: string
  graded_at: string | null
}
const RP_COLS = 'id, user_id, rp_id, status, transcript, feedback, avg, passed, created_at, graded_at'

async function rpCall<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('roleplay', { body })
  if (error) {
    let m = error.message
    try {
      const j = await (error as { context?: Response }).context?.json()
      if (j?.error) m = j.error
    } catch {
      /* keep the generic message */
    }
    throw new Error(m)
  }
  if (data?.error) throw new Error(data.error)
  return data as T
}

export const rpStart = (rp_id: string) => rpCall<{ session_id: string; intro: string; transcript: RpTurn[] }>({ action: 'start', rp_id })
export const rpSay = (session_id: string, text: string) => rpCall<{ reply: string; ended: boolean }>({ action: 'say', session_id, text })
export const rpFinish = (session_id: string) => rpCall<RpResult>({ action: 'finish', session_id })
export type RpExampleCtx = { system: string; intro: string; facts: string }
/** Admin only: the AI plays a strong rep against the AI owner, one exchange per call. */
export const rpExampleTurn = (rp_id: string, ctx?: RpExampleCtx, transcript?: RpTurn[]) =>
  rpCall<{ ctx: RpExampleCtx; transcript: RpTurn[]; ended: boolean }>({ action: 'example_turn', rp_id, ctx, transcript })
export const rpExampleGrade = (rp_id: string, ctx: RpExampleCtx, transcript: RpTurn[]) =>
  rpCall<{ avg: number; passed: boolean; feedback: RpFeedback[]; summary: string }>({ action: 'example_grade', rp_id, ctx, transcript })
export const rpAbandon = (session_id: string) => rpCall<{ ok: true }>({ action: 'abandon', session_id })

/** Past and open sessions for one role play, newest first. Admin can pass any user. */
export async function rpSessions(rpId: string | null, userId: string): Promise<(RpSession & { summary: string | null })[]> {
  let q = supabase.from('training_roleplay_sessions').select(RP_COLS).eq('user_id', userId).neq('status', 'abandoned')
  if (rpId) q = q.eq('rp_id', rpId)
  const { data, error } = await q.order('created_at', { ascending: false }).limit(20)
  if (error) throw new Error(msg(error))
  const rows = (data ?? []) as RpSession[]
  const ids = rows.filter((r) => r.status === 'graded').map((r) => r.id)
  const notes: Record<string, string | null> = {}
  if (ids.length) {
    const { data: g } = await supabase.from('training_roleplay_grades').select('session_id, notes').in('session_id', ids)
    for (const x of g ?? []) notes[x.session_id as string] = ((x.notes as string | null) ?? '').replace(/^AI graded\.\s*/, '') || null
  }
  return rows.map((r) => ({ ...r, summary: notes[r.id] ?? null }))
}

/** Portal practice steps: the database checks the rep's sandbox and marks the step done. */
export async function completePractice(item: string): Promise<{ passed: boolean; why?: string }> {
  const { data, error } = await supabase.rpc('complete_practice', { p_item: item })
  if (error) throw new Error(msg(error))
  return data
}

// ---------------------------------------------------------------- after Ignition
export type AskTurn = { role: 'user' | 'assistant'; text: string }
/** Ask Kinetic: a quick answer from the Ignition lessons and scripts. Certified reps and Craig. */
export const askKinetic = (question: string, history: AskTurn[]) =>
  rpCall<{ answer: string }>({ action: 'ask', question, history: history.slice(-6) }).then((r) => r.answer)

export type AskLogRow = { id: string; user_id: string; question: string; answer: string; created_at: string }
/** Recent questions: a rep sees their own, Craig sees everyone's. */
export async function askLog(limit = 50): Promise<AskLogRow[]> {
  const { data, error } = await supabase.from('ask_kinetic_log').select('id, user_id, question, answer, created_at').order('created_at', { ascending: false }).limit(limit)
  if (error) throw error
  return (data ?? []) as AskLogRow[]
}

export type WeeklyPractice = { rp_id: string; week_start: string; tries: number; best_avg: number | null; passed: boolean }
/** This week's practice role play for a certified rep; null before certification. */
export async function weeklyPractice(): Promise<WeeklyPractice | null> {
  const { data, error } = await supabase.rpc('weekly_practice')
  if (error) throw error
  return (data as WeeklyPractice | null) ?? null
}
