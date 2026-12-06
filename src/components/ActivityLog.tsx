import { useEffect, useState } from 'react'
import { Phone, Mail, MessageSquare, AtSign, Users, StickyNote } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { T } from '../lib/practice'
import { useAuth } from '../context/AuthContext'
import {
  ACTIVITY_KINDS,
  OUTCOMES,
  outcomeLabel,
  addDaysISO,
  CLIENT_OUTCOMES,
  clientOutcomeLabel,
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
  client,
  onChanged,
}: {
  lead?: Partial<LeadBankItem>
  deal?: Partial<SalesDeal>
  client?: { id: string; name: string }
  onChanged?: () => void
}) {
  const isClient = !!client
  const { session, profile } = useAuth()
  const me = session?.user.id ?? null
  const [items, setItems] = useState<SalesActivity[] | null>(null)
  const [kind, setKind] = useState<ActivityKind>('call')
  const [outcome, setOutcome] = useState<string>(client ? 'happy' : OUTCOMES.call[0].key)
  const [notes, setNotes] = useState('')
  const [follow, setFollow] = useState<string>(addDaysISO(2))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const load = () => {
    let q = supabase.from(T('sales_activities')).select('*').order('created_at', { ascending: false }).limit(50)
    if (client?.id) q = q.eq('client_id', client.id)
    else if (lead?.id && deal?.id) q = q.or(`lead_bank_id.eq.${lead.id},deal_id.eq.${deal.id}`)
    else if (lead?.id) q = q.eq('lead_bank_id', lead.id)
    else if (deal?.id) q = q.or(`deal_id.eq.${deal.id}${deal.lead_bank_id ? `,lead_bank_id.eq.${deal.lead_bank_id}` : ''}`)
    q.then(({ data }) => setItems((data as SalesActivity[]) ?? []))
  }
  useEffect(load, [lead?.id, deal?.id, client?.id])

  const pickKind = (k: ActivityKind) => {
    setKind(k)
    if (k === 'note') setOutcome('note')
    else if (isClient) setOutcome((o) => (o === 'note' ? 'happy' : o))
    else setOutcome(OUTCOMES[k][0].key)
  }
  const outcomeOptions = isClient && kind !== 'note' ? CLIENT_OUTCOMES : OUTCOMES[kind]

  const save = async () => {
    setBusy(true)
    setMsg(null)
    if (isClient && outcome === 'at_risk' && !notes.trim()) {
      setBusy(false)
      return setMsg('Write what is wrong so Craig can help fix it.')
    }
    const { error } = await supabase.from(T('sales_activities')).insert(
      client
        ? { kind, outcome, notes: notes.trim() || null, client_id: client.id }
        : {
            kind,
            outcome,
            notes: notes.trim() || null,
            lead_bank_id: lead?.id ?? deal?.lead_bank_id ?? null,
            deal_id: deal?.id ?? null,
          },
    )
    if (error) {
      setBusy(false)
      return setMsg(error.message)
    }

    // Client check in: no pipeline side effects. Flag trouble and wins to Craig.
    if (client) {
      let cnote = 'Check in logged. Nice work keeping them close.'
      if (outcome === 'at_risk') {
        await notifyAdmins({
          title: `At risk: ${client.name}`,
          body: `${profile?.name ?? 'A rep'}: ${notes.trim().slice(0, 140)}`,
          kind: 'sales',
          link: '/my-clients',
        })
        cnote = 'Logged and Craig has been alerted. Follow up again within 3 days.'
      } else if (outcome === 'referral' || outcome === 'upsell') {
        await notifyAdmins({
          title: `${outcome === 'referral' ? 'Referral' : 'Upsell'} from ${client.name}`,
          body: `${profile?.name ?? 'A rep'}: ${notes.trim().slice(0, 140) || 'see check in notes'}`,
          kind: 'sales',
          link: '/my-clients',
        })
        cnote = 'Logged and Craig has been told. Great catch.'
      } else if (outcome === 'no_answer') cnote = 'Logged. Try a different channel tomorrow.'
      setNotes('')
      setBusy(false)
      setMsg(cnote)
      load()
      onChanged?.()
      return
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
        patch.claimed_by = me
      }
      if (isTouch && (lead.status === 'New' || lead.status === 'Claimed')) patch.status = 'Contacted'
      if (outcome === 'not_interested') {
        patch.status = 'Dead'
        patch.next_follow_up = null
        note = 'Logged. Lead marked Dead. On to the next one.'
      }
      if (outcome === 'call_booked' && lead.status !== 'Moved to Pipeline') {
        const { data: existing } = await supabase.from(T('sales_deals')).select('id').eq('lead_bank_id', lead.id).maybeSingle()
        if (!existing) {
          await supabase.from(T('sales_deals')).insert({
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
      await supabase.from(T('lead_bank')).update(patch).eq('id', lead.id)
    }

    // Deal side effects
    if (deal?.id) {
      const patch: Record<string, unknown> = {}
      if (follow) patch.next_step_date = follow
      if (Object.keys(patch).length) await supabase.from(T('sales_deals')).update(patch).eq('id', deal.id)
      if (outcome === 'proposal' || outcome === 'won')
        note = profile?.role === 'admin' ? 'Logged.' : 'They are ready. Book Craig\'s closing call, then click "Hand off to Craig" on this deal.'
    }

    setNotes('')
    setBusy(false)
    setMsg(note)
    load()
    onChanged?.()
  }

  return (
    <div className="rounded-[12px] border border-border bg-surface-2/50 p-4">
      <div className="mb-3 text-[13px] font-semibold text-ink">{isClient ? 'Log a check in' : 'Log a touch'}</div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {ACTIVITY_KINDS.filter((k) => !isClient || k.key !== 'dm').map((k) => {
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
      <div className={`grid gap-3 ${isClient ? '' : 'sm:grid-cols-2'}`}>
        <Select value={outcome} onChange={(e) => setOutcome(e.target.value)}>
          {outcomeOptions.map((o) => (
            <option key={o.key} value={o.key}>{o.label}</option>
          ))}
        </Select>
        {!isClient && (<div className="flex items-center gap-1.5">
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
        </div>)}
      </div>
      <div className="mt-1 text-[11px] text-faint">
        {isClient
          ? 'How did they sound? Your answer sets their health. The next check in date sets itself.'
          : 'Date = when you will touch them next. Every open lead needs one.'}
      </div>
      <Textarea
        rows={2}
        className="mt-3"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={
          isClient
            ? 'What did they say? Anything they love, anything bugging them, any wins to share with the team?'
            : 'What happened? What did you learn? (pain points, budget, decision maker, best time to reach)'
        }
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
          <div className="text-[12px] text-muted">{isClient ? 'No check ins yet. Reach out and say hello.' : 'No touches yet. The first one is the hardest. Go.'}</div>
        ) : (
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {items.map((a) => {
              const Icon = ICONS[a.kind] ?? StickyNote
              return (
                <div key={a.id} className="flex gap-2.5 text-[12px]">
                  <Icon size={14} className="mt-0.5 shrink-0 text-faint" />
                  <div className="min-w-0 flex-1">
                    <div className="text-ink">
                      <b className="font-semibold">{ACTIVITY_KINDS.find((k) => k.key === a.kind)?.label ?? a.kind}</b>
                      {a.kind !== 'note' && <> · {a.client_id ? clientOutcomeLabel(a.outcome) : outcomeLabel(a.kind, a.outcome)}</>}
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
