// Sales Boot Camp: talks to the database functions in
// supabase/sales_bootcamp_2026-12-06.sql. Grading, unlocking, cooldowns and the
// exam timer all happen on the server; this file only asks and displays.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { DAYS, ROLE_PLAYS, BOOTCAMP } from './bootcamp.gen'
import { findLesson } from './training'

export { DAYS, ROLE_PLAYS, BOOTCAMP }

export type ItemKind = 'video' | 'lesson' | 'drill' | 'assignment' | 'exam' | 'roleplay'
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

/** Boot Camp videos: titles by item id. The file and length live in the database. */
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
export const findAssignment = (id: string) => DAYS.find((d) => d.assignment?.id === id)?.assignment ?? null

export function itemTitle(item: Pick<BootItem, 'item_id' | 'kind' | 'day'>): string {
  if (item.kind === 'video') return VIDEO_TITLES[item.item_id] ?? 'Video'
  if (item.kind === 'lesson') return findLesson(item.item_id)?.title ?? item.item_id
  if (item.kind === 'drill') return `Day ${item.day} drill`
  if (item.kind === 'exam') return 'Final exam'
  if (item.kind === 'assignment') return findAssignment(item.item_id)?.title ?? 'Assignment'
  return `Role play: ${findRolePlay(item.item_id)?.title ?? item.item_id}`
}

export const fmtRetry = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/** The day a rep is on: the first day with anything left that is not a role play. */
export function currentDay(s: BootStatus): number {
  const open = s.items.find((i) => i.kind !== 'roleplay' && !i.done)
  return open ? open.day : DAYS.length
}

export function progress(s: BootStatus) {
  const required = s.items
  const done = required.filter((i) => i.done && (i.kind !== 'assignment' || i.sub_status === 'approved')).length
  return { done, total: required.length, pct: Math.round((done / Math.max(1, required.length)) * 100) }
}
