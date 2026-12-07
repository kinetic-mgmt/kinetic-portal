// Sales team logic: commission tiers, daily targets, stage guidance, activity kinds.
// Numbers mirror the Velocity Partner pay sheet (Kinetic_Velocity_Partner_Pay).
import { supabase } from './supabase'
import { clientsRpc } from './practice'
import type { SalesStage } from './types'

export type Tier = { tier: number; from: number; to: number | null; signOnPct: number; residualPct: number }

export const TIERS: Tier[] = [
  { tier: 1, from: 1, to: 3, signOnPct: 50, residualPct: 5 },
  { tier: 2, from: 4, to: 6, signOnPct: 60, residualPct: 7 },
  { tier: 3, from: 7, to: 10, signOnPct: 75, residualPct: 10 },
  { tier: 4, from: 11, to: 15, signOnPct: 85, residualPct: 12 },
  { tier: 5, from: 16, to: 20, signOnPct: 100, residualPct: 15 },
  { tier: 6, from: 21, to: null, signOnPct: 100, residualPct: 20 },
]

// Tier for the Nth client a rep brings in (1 based).
export const tierFor = (clientNumber: number): Tier =>
  TIERS.find((t) => clientNumber >= t.from && (t.to == null || clientNumber <= t.to)) ?? TIERS[0]

export const PACKAGE_PRICES: Record<string, number> = { Starter: 1500, Growth: 2500, Pro: 4000 }

export const ADD_ONS = [
  { name: 'Additional social platform', price: '$300 / mo' },
  { name: 'Short form video pack, 8 reels', price: '$500 / mo' },
  { name: 'Community management', price: '$400 / mo' },
  { name: 'Paid ads management', price: '$600 / mo plus ad spend' },
  { name: 'Podcast production', price: 'from $800 / mo' },
  { name: 'Social build out', price: 'from $2,000 one time' },
  { name: 'Website design and build', price: 'from $2,500 one time' },
  { name: 'Brand identity package', price: 'from $2,000 one time' },
  { name: 'Webinar or live event production', price: 'from $750 each' },
  { name: 'Campaign, two weeks', price: '$850 plus ad spend' },
  { name: 'Campaign, one month', price: '$1,500 plus ad spend' },
  { name: 'Seasonal campaign, three months', price: '$3,500 plus ad spend' },
]

export const BOOKING_LINK = 'https://calendly.com/craig-kinetic-mgmt/30min'

// Daily activity targets for a new rep. Change here and the whole app follows.
export const TARGETS = {
  touchesPerDay: 30, // calls + emails + texts + DMs
  conversationsPerDay: 3, // real two way conversations
  callsBookedPerWeek: 3, // discovery calls booked
  maxActiveClaims: 50, // leads a rep can hold at once
}

export const ACTIVITY_KINDS = [
  { key: 'call', label: 'Call' },
  { key: 'email', label: 'Email' },
  { key: 'text', label: 'Text' },
  { key: 'dm', label: 'DM' },
  { key: 'meeting', label: 'Meeting' },
  { key: 'note', label: 'Note' },
] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]['key']

export const OUTCOMES: Record<ActivityKind, { key: string; label: string }[]> = {
  call: [
    { key: 'no_answer', label: 'No answer' },
    { key: 'voicemail', label: 'Left voicemail' },
    { key: 'conversation', label: 'Had a conversation' },
    { key: 'call_booked', label: 'Booked discovery call' },
    { key: 'not_interested', label: 'Not interested' },
    { key: 'wrong_number', label: 'Wrong number' },
  ],
  email: [
    { key: 'sent', label: 'Sent' },
    { key: 'replied', label: 'They replied' },
    { key: 'call_booked', label: 'Booked discovery call' },
    { key: 'not_interested', label: 'Not interested' },
    { key: 'bounced', label: 'Bounced' },
  ],
  text: [
    { key: 'sent', label: 'Sent' },
    { key: 'replied', label: 'They replied' },
    { key: 'call_booked', label: 'Booked discovery call' },
    { key: 'not_interested', label: 'Not interested' },
  ],
  dm: [
    { key: 'sent', label: 'Sent' },
    { key: 'replied', label: 'They replied' },
    { key: 'call_booked', label: 'Booked discovery call' },
    { key: 'not_interested', label: 'Not interested' },
  ],
  meeting: [
    { key: 'held', label: 'Held' },
    { key: 'no_show', label: 'No show' },
    { key: 'proposal', label: 'Qualified, ready for Craig' },
    { key: 'won', label: 'Ready to sign' },
  ],
  note: [{ key: 'note', label: 'Note' }],
}

export const outcomeLabel = (kind: string, outcome: string | null) =>
  OUTCOMES[kind as ActivityKind]?.find((o) => o.key === outcome)?.label ?? outcome ?? ''

export const isConversation = (outcome: string | null) =>
  outcome === 'conversation' || outcome === 'replied' || outcome === 'call_booked' || outcome === 'held'

export type SalesActivity = {
  id: string
  owner_id: string | null
  lead_bank_id: string | null
  deal_id: string | null
  client_id?: string | null
  kind: ActivityKind
  outcome: string | null
  notes: string | null
  created_at: string
}

// What the rep should do while a deal sits in each stage.
export const STAGE_GUIDE: Record<SalesStage, { goal: string; doThis: string[] }> = {
  Lead: {
    goal: 'Make first contact within 24 hours.',
    doThis: ['Read the angle note and their website or socials', 'Send the first touch using the Outreach scripts', 'Log it and set a follow up date'],
  },
  Contacted: {
    goal: 'Book the discovery call.',
    doThis: ['Follow up on day 4 and day 10 (two follow ups max)', 'Mix channels: email, call, DM', `Send the booking link: ${BOOKING_LINK}`],
  },
  Discovery: {
    goal: 'Qualify them, then hand them to Craig to close.',
    doThis: ['Open the Discovery Call script before the call', 'Confirm you are talking to the owner, and learn goals, pain, value of one customer, timeline', 'Share the starting price range, book the closing call on Craig\'s calendar, then click "Hand off to Craig"'],
  },
  'With Craig': {
    goal: 'Craig is closing. Make the handoff feel seamless.',
    doThis: ['Send the double intro email within 1 hour of booking', 'Confirm the closing call the day before', 'Join the call if Craig asks, and stay in touch until Craig gives you the result'],
  },
  Proposal: {
    goal: 'Craig has sent the proposal. Help him get a clear yes or no.',
    doThis: ['Ask Craig if he wants you to follow up', 'Never change price or terms yourself', 'Share anything you hear from the client with Craig right away'],
  },
  'Closed Won': {
    goal: 'Welcome them and keep them happy.',
    doThis: ['Craig sends the contract and links the client to you', 'Send a short thank you message', 'Check in every 14 days from My Clients through the first 3 paid months (that vests your bonus)'],
  },
  'Closed Lost': {
    goal: 'Learn from it and leave the door open.',
    doThis: ['Log the real reason it was lost', 'Set a check in for 90 days out', 'Ask for a referral if the conversation went well'],
  },
}

export const todayISO = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export const addDaysISO = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}
export const startOfWeek = () => {
  const d = startOfToday()
  const day = (d.getDay() + 6) % 7 // Monday = 0
  d.setDate(d.getDate() - day)
  return d
}

export type TeamMember = { id: string; name: string | null; email: string; role: string; team: string | null }

// Everyone who can own sales records (admins + the sales team).
export async function loadTeam(): Promise<TeamMember[]> {
  const { data } = await supabase.from('profiles').select('*').in('role', ['admin', 'staff'])
  return ((data as TeamMember[]) ?? []).filter((p) => !/^demo/i.test(p.email ?? ''))
}

export const memberName = (team: TeamMember[], id: string | null | undefined) => {
  if (!id) return 'Unclaimed'
  const m = team.find((t) => t.id === id)
  return m?.name || m?.email?.split('@')[0] || 'Teammate'
}

// ---------- Client care (keeping signed clients happy) ----------

// Outcomes for a check in with a signed client. The first three set the client's health.
export const CLIENT_OUTCOMES = [
  { key: 'happy', label: 'Happy, all good' },
  { key: 'neutral', label: 'Okay, has questions' },
  { key: 'at_risk', label: 'At risk, unhappy' },
  { key: 'no_answer', label: 'No answer, try again' },
  { key: 'referral', label: 'Gave me a referral' },
  { key: 'upsell', label: 'Wants more (upsell)' },
]
export const clientOutcomeLabel = (o: string | null) => CLIENT_OUTCOMES.find((x) => x.key === o)?.label ?? o ?? ''

export const HEALTH: Record<string, { label: string; tone: 'good' | 'warn' | 'danger' }> = {
  happy: { label: 'Happy', tone: 'good' },
  neutral: { label: 'Okay', tone: 'warn' },
  at_risk: { label: 'At risk', tone: 'danger' },
}

export type SalesClient = {
  id: string
  name: string
  company: string | null
  email: string | null
  phone: string | null
  instagram: string | null
  services: string | null
  status: string | null
  owner_id: string | null
  package: string | null
  monthly: number | null
  residual_pct: number | null
  client_since: string | null
  last_check_in: string | null
  last_health: string | null
  check_ins: number
  cadence_days: number
  next_check_in: string | null
}

// A rep's own clients (admins: everyone's, or one rep's).
export async function loadMyClients(owner?: string | null): Promise<SalesClient[]> {
  const { data } = await supabase.rpc(clientsRpc(), owner ? { p_owner: owner } : {})
  return (data as SalesClient[]) ?? []
}

export const checkInDue = (c: SalesClient) => !c.next_check_in || c.next_check_in <= todayISO()

// ---------- Who we target (see Academy lesson m4l0) ----------
export const TARGET_TYPES = [
  { key: 'brand', label: 'Like Bank on Brooke', short: 'Brooke style', tone: 'good' as const, hint: 'First choice. The person is the brand: lenders, agents, advisors.' },
  { key: 'owl', label: 'Like OWL', short: 'OWL style', tone: 'accent' as const, hint: 'Sells to business owners: benefits, insurance, staffing, CPAs, law, IT.' },
  { key: 'srs', label: 'Like SRS', short: 'SRS style', tone: 'info' as const, hint: 'Owner run trades: roofing, HVAC, plumbing, remodeling.' },
  { key: 'other', label: 'Maybe', short: 'Maybe', tone: 'warn' as const, hint: 'Not a core target. Only with a strong angle.' },
  { key: 'skip', label: 'Not a fit', short: 'Not a fit', tone: 'neutral' as const, hint: 'Leave unless Craig says otherwise.' },
]
export const targetRank = (k: string | null | undefined) => {
  const i = TARGET_TYPES.findIndex((t) => t.key === k)
  return i < 0 ? 3.5 : i
}
export const targetType = (k: string | null | undefined) => TARGET_TYPES.find((t) => t.key === k)
