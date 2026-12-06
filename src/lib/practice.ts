// Boot Camp practice mode. Until a rep is certified, the sales screens read and write
// their private sandbox (practice_* tables) instead of the real CRM. Nothing in the
// sandbox reaches Craig: no real leads, no real deals, no notifications.
import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

let available = false
let on = false
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const KEY = 'kp_practice'

/** Called by the layout once Boot Camp status is known: practice is for uncertified reps only. */
export function setPracticeAvailable(v: boolean) {
  if (v === available) return
  available = v
  on = v && localStorage.getItem(KEY) !== 'off'
  emit()
}

export function setPracticeOn(v: boolean) {
  localStorage.setItem(KEY, v ? 'on' : 'off')
  on = available && v
  emit()
}

export const practiceOn = () => on

export function usePractice() {
  const snap = useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => {
        subs.delete(cb)
      }
    },
    () => (available ? 1 : 0) + (on ? 2 : 0),
  )
  return { available: (snap & 1) === 1, on: (snap & 2) === 2 }
}

const MAP = { lead_bank: 'practice_leads', sales_deals: 'practice_deals', sales_activities: 'practice_activities' } as const
type RealTable = keyof typeof MAP

/** The table to use right now: the sandbox copy in practice mode, the real one otherwise. */
export const T = (t: RealTable): string => (on ? MAP[t] : t)
export const clientsRpc = () => (on ? 'practice_my_sales_clients' : 'my_sales_clients')

export async function seedSandbox(reset = false) {
  const { error } = await supabase.rpc('practice_seed', { p_reset: reset })
  if (error) throw new Error(error.message)
}

const visited = new Set<string>()
/** Boot Camp step 1 checks that a rep opened every sales page at least once. */
export async function recordVisit(page: string) {
  if (!available || visited.has(page)) return
  visited.add(page)
  await supabase.from('practice_visits').upsert({ page }, { onConflict: 'sandbox,page', ignoreDuplicates: true })
}
