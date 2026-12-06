import { useEffect, useState } from 'react'
import { Phone, Mail, MessageSquare, AtSign, Users, StickyNote } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import {
  ACTIVITY_KINDS,
  OUTCOMES,
  outcomeLabel,
  addDaysISO,
  type ActivityKind,
  type SalesActivity,
} from '../lib/sales'
import { notifyAdmins } from '../lib/notify'
import type { LeadBankItem, SalesDeal } from '../lib/types'
import { Button, Select, Textarea, Input, Spinner } from './ui'

const ICONS: Record<ActivityKind, typeof Phone> = {
  call: Phone,
  email: Mail,
  text: MessageSquare,
  dm: AtSign,
  meeting: Users,
  note: StickyNote,
}

const timeAgo = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const h = Math.round(mins / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/**
 * Log a touch (call, email, text, DM, meeting, note) against a lead or a deal,
 * and apply the automatic status rules:
 *  - first touch on a New/Claimed lead => Contacted
 *  - "Booked discovery call" => lead becomes Call Booked and a Discovery deal is created
 *  - "Not interested" => lead is marked Dead
 */
export function ActivityLog({
  lead,
  deal,
  onChanged,
}: {
  lead?: Partial<LeadBankItem>
  deal?: Partial<SalesDeal>
  onChanged?: () => void
}) {
  const { session, profile } = useAuth()
  const me = session?.user.id ?? null
  const [items, setItems] = useState<SalesActivity[] | null>(null)
  const [kind, setKind] = useState<ActivityKind>('call')
  const [outcome, setOutcome] = useState<string>(OUTCOMES.call[0].key)
  const [notes, setNotes] = useState('')
  const [follow, setFollow] = useState<string>(addDaysISO(2))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const load = () => {
    let q = supabase.from('sales_activities').select('*').order('created_at', { ascending: false }).limit(50)
    if (lead?.id && deal?.id) q = q.or(`lead_bank_id.eq.${lead.id},deal_id.eq.${deal.id}`)
    else if (lead?.id) q = q.eq('lead_bank_id', lead.id)
    else if (deal?.id) q = q.or(`deal_id.eq.${deal.id}${deal.lead_bank_id ? `,lead_bank_id.eq.${deal.lead_bank_id}` : ''}`)
    q.then(({ data }) => setItems((data as SalesActivity[]) ?? []))
  }
  useEffect(load, [lead?.id, deal?.id])

  const pickKind = (k: ActivityKind) => {
    setKind(k)
    setOutcome(OUTCOMES[k][0].key)
  }

  const save = async () => {
    setBusy(true)
    setMsg(null)
    const { error } = await supabase.from('sales_activities').insert({
      kind,
      outcome,
      notes: notes.trim() || null,
      lead_bank_id: lead?.id ?? deal?.lead_bank_id ?? null,
      deal_id: deal?.id ?? null,
    })
    if (error) {
      setBusy(false)
      return setMsg(error.message)
    }

    const isTouch = kind !== 'note'
    let note = 'Logged.'

    // Lead side effects
    if (lead?.id) {
      const patch: Record<string, unknown> = {}
      if (isTouch) {
        patch.last_touch_at = new Date().toISOString()
        patch.touch_count = (lead.touch_count ?? 0) + 1
      }
      if (follow) patch.next_follow_up = follow
      if (!lead.owner_id && me) {
        patch.owner_id = me
        patch.claimed_at = new Date().toISOString()
        patch.claimed_by = profile?.name ?? null
      }
      if (isTouch && (lead.status === 'New' || lead.status === 'Claimed')) patch.status = 'Contacted'
      if (outcome === 'not_interested') {
        patch.status = 'Dead'
        patch.next_follow_up = null
        note = 'Logged. Lead marked Dead. On to the next one.'
      }
      if (outcome === 'call_booked' && lead.status !== 'Moved to Pipeline') {
        const { data: existing } = await supabase.from('sales_deals').select('id').eq('lead_bank_id', lead.id).maybeSingle()
        if (!existing) {
          await supabase.from('sales_deals').insert({
            name: lead.name,
            client_email: lead.email || null,
            stage: 'Discovery',
            notes: lead.angle || null,
            owner_id: lead.owner_id ?? me,
            lead_bank_id: lead.id,
            next_step: 'Run the discovery call',
            next_step_date: follow || null,
          })
        }
        patch.status = 'Moved to Pipeline'
        note = 'Call booked! A Discovery deal was created in your Pipeline.'
        await notifyAdmins({
          title: `Call booked: ${lead.name}`,
          body: `${profile?.name ?? 'A rep'} booked a discovery call`,
          kind: 'sales',
          link: '/sales',
        })
      }
      await supabase.from('lead_bank').update(patch).eq('id', lead.id)
    }

    // Deal side effects
    if (deal?.id) {
      const patch: Record<string, unknown> = {}
      if (follow) patch.next_step_date = follow
      if (outcome === 'proposal' && deal.stage === 'Discovery') patch.stage = 'Proposal'
      if (Object.keys(patch).length) await supabase.from('sales_deals').update(patch).eq('id', deal.id)
      if (outcome === 'won') note = 'Nice! Now move the deal to Closed Won so your commission is calculated.'
    }

    setNotes('')
    setBusy(false)
    setMsg(note)
    load()
    onChanged?.()
  }

  return (
    <div className="rounded-[12px] border border-border bg-surface-2/50 p-4">
      <div className="mb-3 text-[13px] font-semibold text-ink">Log a touch</div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {ACTIVITY_KINDS.map((k) => {
          const Icon = ICONS[k.key]
          const on = kind === k.key
          return (
            <button
              key={k.key}
              type="button"
              onClick={() => pickKind(k.key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                on ? 'border-accent bg-accent-soft text-accent' : 'border-border bg-surface text-muted hover:text-ink'
              }`}
            >
              <Icon size={13} /> {k.label}
            </button>
          )
        })}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select value={outcome} onChange={(e) => setOutcome(e.target.value)}>
          {OUTCOMES[kind].map((o) => (
            <option key={o.key} value={o.key}>{o.label}</option>
          ))}
        </Select>
        <div className="flex items-center gap-1.5">
          <Input type="date" value={follow} onChange={(e) => setFollow(e.target.value)} title="Next follow up" />
          {[
            ['2d', 2],
            ['4d', 4],
            ['1w', 7],
          ].map(([l, d]) => (
            <button
              key={l}
              type="button"
              onClick={() => setFollow(addDaysISO(d as number))}
              className="rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-semibold text-muted hover:text-ink"
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-1 text-[11px] text-faint">Date = when you will touch them next. Every open lead needs one.</div>
      <Textarea
        rows={2}
        className="mt-3"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="What happened? What did you learn? (pain points, budget, decision maker, best time to reach)"
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-[12px] text-good">{msg}</span>
        <Button size="sm" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Log it'}
        </Button>
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-faint">History</div>
        {items == null ? (
          <Spinner />
        ) : items.length === 0 ? (
          <div className="text-[12px] text-muted">No touches yet. The first one is the hardest. Go.</div>
        ) : (
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {items.map((a) => {
              const Icon = ICONS[a.kind] ?? StickyNote
              return (
                <div key={a.id} className="flex gap-2.5 text-[12px]">
                  <Icon size={14} className="mt-0.5 shrink-0 text-faint" />
                  <div className="min-w-0 flex-1">
                    <div className="text-ink">
                      <b className="font-semibold capitalize">{a.kind}</b>
                      {a.kind !== 'note' && <> · {outcomeLabel(a.kind, a.outcome)}</>}
                      <span className="ml-2 text-faint">{timeAgo(a.created_at)}</span>
                    </div>
                    {a.notes && <div className="whitespace-pre-wrap text-muted">{a.notes}</div>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
