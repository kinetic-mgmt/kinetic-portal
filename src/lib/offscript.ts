import { supabase } from './supabase'

// Off Script client area. Reads and writes go through the osr_*_me RPCs, which identify the
// caller by their portal login and write to the same review history as the private link page.

export type Host = 'brooke' | 'robin'
export type Decision = 'approve' | 'revise' | 'reject' | null

export type OsrVersion = { id: number; version_no: number; preview_url: string; note: string; created_at: string }
export type OsrEvent = {
  id: number
  version_no: number | null
  actor_role: string
  actor_name: string
  action: string
  note: string
  created_at: string
}
export type OsrItem = {
  id: number
  title: string
  kind: string
  description: string
  created_at: string
  archived: boolean
  status: 'approved' | 'changes' | 'waiting'
  brooke: Decision
  robin: Decision
  rounds_used: number
  rounds_limit: number
  over_limit: boolean
  extra_rounds: number
  extra_fee: number
  current_has_changes: boolean
  current: OsrVersion
  versions: OsrVersion[]
  events: OsrEvent[]
}
export type ShowStatus = 'recorded' | 'in_edit' | 'in_review' | 'approved' | 'published'
export type OsrLoad = {
  me: { role: Host | 'admin'; name: string; is_admin: boolean; previewing: boolean }
  portal_enabled: boolean
  revision_limit: number
  extra_round_fee: number
  show: {
    ep1_status: ShowStatus
    trailer_status: ShowStatus
    files: { name: string; note?: string; url: string }[]
    schedule: { title: string; starts_at: string; where?: string; kind?: string }[]
  }
  items: OsrItem[]
}

export async function loadShow(as?: Host): Promise<OsrLoad> {
  const { data, error } = await supabase.rpc('osr_load_me', as ? { p_as: as } : {})
  if (error) throw new Error(error.message)
  return data as OsrLoad
}

export async function decide(item: number, version: number, action: 'approve' | 'revise' | 'reject', note = ''): Promise<OsrItem> {
  const { data, error } = await supabase.rpc('osr_decide_me', { p_item: item, p_version: version, p_action: action, p_note: note })
  if (error) throw new Error(error.message)
  return data as OsrItem
}

export async function setShowStatus(key: 'ep1_status' | 'trailer_status', value: ShowStatus) {
  const { error } = await supabase.rpc('osr_set_show_me', { p_key: key, p_value: value })
  if (error) throw new Error(error.message)
}

export const HOSTS: { key: Host; name: string; color: string; soft: string }[] = [
  { key: 'brooke', name: 'Brooke', color: '#C0275F', soft: '#F6DDE6' },
  { key: 'robin', name: 'Robin', color: '#0E4F55', soft: '#D6E6E7' },
]
export const OS = { cream: '#F7F0E4', coral: '#F2805F', ink: '#2A2320', muted: '#7A6E66', line: '#E6DACA', card: '#FFFCF7' }

export const STATUS_STEPS: { key: ShowStatus; label: string }[] = [
  { key: 'recorded', label: 'Recorded' },
  { key: 'in_edit', label: 'In edit' },
  { key: 'in_review', label: 'Waiting on approval' },
  { key: 'approved', label: 'Approved' },
  { key: 'published', label: 'Published' },
]

export const LISTEN = [
  { name: 'Spotify', url: 'https://open.spotify.com/show/18CwBfzeWdiajxZ4DJAagT' },
  { name: 'Apple Podcasts', url: 'https://podcasts.apple.com/us/podcast/off-script/id6848297131' },
  { name: 'Amazon Music', url: 'https://music.amazon.com/podcasts/d0362d73-e788-4d57-9e8a-f033f3fe129a' },
  { name: 'Website', url: 'https://offscriptpodco.com' },
]

export const SOCIALS = [
  { name: 'Instagram', handle: '@offscriptpodco', url: 'https://www.instagram.com/offscriptpodco' },
  { name: 'Threads', handle: '@offscriptpodco', url: 'https://www.threads.net/@offscriptpodco' },
  { name: 'YouTube', handle: '@offscriptpodco', url: 'https://www.youtube.com/@offscriptpodco' },
  { name: 'Facebook', handle: '@offscriptpodco', url: 'https://www.facebook.com/offscriptpodco' },
  { name: 'TikTok', handle: '@off.script.podcas29', url: 'https://www.tiktok.com/@off.script.podcas29' },
  { name: 'Linktree', handle: 'linktr.ee/offscriptpodco', url: 'https://linktr.ee/offscriptpodco' },
]

/** Where an item stands from one host's point of view. */
export function bucket(it: OsrItem, me: Host): 'mine' | 'hers' | 'kinetic' | 'approved' {
  if (it.status === 'approved') return 'approved'
  if (it.status === 'changes') return 'kinetic'
  const other: Host = me === 'brooke' ? 'robin' : 'brooke'
  if (!it[me]) return 'mine'
  if (!it[other]) return 'hers'
  return 'kinetic'
}
