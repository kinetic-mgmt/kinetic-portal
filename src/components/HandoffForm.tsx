import { useState } from 'react'
import { Send, CalendarCheck, UserCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { T } from '../lib/practice'
import { useAuth } from '../context/AuthContext'
import { notifyAdmins } from '../lib/notify'
import { BOOKING_LINK, TARGET_TYPES, targetType } from '../lib/sales'
import type { Handoff, SalesDeal } from '../lib/types'
import { Modal, Field, Input, Select, Textarea, Button, Badge } from './ui'

const TIMELINES = ['Ready now', 'Within 30 days', '30 to 90 days', 'Later than 90 days']
const PRICE = ['Yes, they are comfortable', 'Yes, they want to think about it', 'Not yet']

const fmtCall = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Not booked'

/**
 * The handoff checklist. A rep fills this when a deal is qualified and the
 * closing call with Craig is booked. Saving moves the deal to "With Craig"
 * and alerts Craig. The rep stays the owner, so the commission is theirs.
 */
export function HandoffForm({ deal, onClose, onDone }: { deal: Partial<SalesDeal>; onClose: () => void; onDone: (msg: string) => void }) {
  const { profile } = useAuth()
  const [h, setH] = useState<Handoff>({
    decision_maker: '',
    spoke_with_owner: false,
    looks_like: '',
    wants: '',
    pain: '',
    customer_value: '',
    heard_price: '',
    timeline: '',
    package_lean: deal.package ?? '',
    best_contact: deal.client_email ?? '',
    concerns: '',
    notes: '',
    rep_on_call: false,
    ...(deal.handoff ?? {}),
  })
  const [call, setCall] = useState<string>(deal.closing_call_at ? deal.closing_call_at.slice(0, 16) : '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = <K extends keyof Handoff>(k: K, v: Handoff[K]) => setH((p) => ({ ...p, [k]: v }))

  const missing = [
    !h.spoke_with_owner && 'confirm you spoke with the owner or decision maker',
    !h.decision_maker.trim() && 'the decision maker\'s name and title',
    !h.looks_like && 'which client type they look like',
    !h.wants.trim() && 'what they want',
    !h.pain.trim() && 'their pain or why now',
    !h.heard_price && 'whether they heard the price range',
    !h.timeline && 'their timeline',
    !h.best_contact.trim() && 'the best phone or email',
    !call && 'the closing call date and time on Craig\'s calendar',
  ].filter(Boolean) as string[]

  const submit = async () => {
    if (missing.length) return setErr(`Still needed: ${missing.join(', ')}.`)
    setBusy(true)
    setErr(null)
    const callIso = new Date(call).toISOString()
    const { error } = await supabase
      .from(T('sales_deals'))
      .update({
        stage: 'With Craig',
        handoff: h,
        closing_call_at: callIso,
        package: h.package_lean || deal.package || null,
        next_step: 'Craig closing call',
        next_step_date: call.slice(0, 10),
      })
      .eq('id', deal.id!)
    if (error) {
      setBusy(false)
      return setErr(error.message)
    }
    await supabase.from(T('sales_activities')).insert({
      kind: 'note',
      outcome: 'note',
      notes: `Handed to Craig. Closing call ${fmtCall(callIso)}.`,
      deal_id: deal.id,
      lead_bank_id: deal.lead_bank_id ?? null,
    })
    await notifyAdmins({
      title: `Handoff: ${deal.name}`,
      body: `${profile?.name ?? 'A rep'} booked your closing call for ${fmtCall(callIso)}. ${targetType(h.looks_like)?.label ?? ''}. Wants: ${h.wants.slice(0, 100)}`,
      kind: 'sales',
      link: '/sales',
    })
    setBusy(false)
    onDone(`${deal.name} is with Craig. Send the double intro email now (Scripts, Handoff to Craig).`)
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={`Hand off to Craig: ${deal.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>
            <Send size={14} className="mr-1.5 inline" />
            {busy ? 'Sending…' : 'Send to Craig'}
          </Button>
        </>
      }
    >
      <div className="mb-4 rounded-[12px] border border-info/30 bg-info-soft px-4 py-3 text-[13px] text-ink">
        <b>Ready to hand off?</b> Only when you have talked with the owner, they want help, they have heard our starting price ($1,500 to $4,000 a month), and the closing call is booked on{' '}
        <a href={BOOKING_LINK} target="_blank" rel="noreferrer" className="font-semibold text-accent hover:underline">
          Craig&apos;s calendar
        </a>
        . You stay the owner of this deal, so the commission is yours when Craig closes it.
      </div>

      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}

      <label className="mb-4 flex items-center gap-2 text-[13px] font-medium text-ink">
        <input type="checkbox" checked={h.spoke_with_owner} onChange={(e) => set('spoke_with_owner', e.target.checked)} />
        <UserCheck size={15} className="text-good" /> I spoke directly with the owner or decision maker
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Decision maker (name and title)">
          <Input value={h.decision_maker} onChange={(e) => set('decision_maker', e.target.value)} placeholder="Dana Reyes, Owner" />
        </Field>
        <Field label="Best phone or email">
          <Input value={h.best_contact} onChange={(e) => set('best_contact', e.target.value)} placeholder="405 555 0100" />
        </Field>
        <Field label="They look like">
          <Select value={h.looks_like} onChange={(e) => set('looks_like', e.target.value)}>
            <option value="">Pick one</option>
            {TARGET_TYPES.filter((t) => t.key !== 'skip').map((t) => (
              <option key={t.key} value={t.key}>{t.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Package they lean toward">
          <Select value={h.package_lean} onChange={(e) => set('package_lean', e.target.value)}>
            <option value="">Not sure</option>
            <option value="Starter">Starter</option>
            <option value="Growth">Growth</option>
            <option value="Pro">Pro</option>
          </Select>
        </Field>
        <Field label="Heard the price range?">
          <Select value={h.heard_price} onChange={(e) => set('heard_price', e.target.value)}>
            <option value="">Pick one</option>
            {PRICE.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </Select>
        </Field>
        <Field label="Timeline to start">
          <Select value={h.timeline} onChange={(e) => set('timeline', e.target.value)}>
            <option value="">Pick one</option>
            {TIMELINES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </Select>
        </Field>
        <Field label="Closing call on Craig's calendar" hint="Book it with the client on the call, then enter the time here.">
          <Input type="datetime-local" value={call} onChange={(e) => setCall(e.target.value)} />
        </Field>
        <Field label="Value of one customer to them" hint="In their words, e.g. 'average roof is $14,000'">
          <Input value={h.customer_value} onChange={(e) => set('customer_value', e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 grid gap-4">
        <Field label="What they want" hint="Goals in their words.">
          <Textarea rows={2} value={h.wants} onChange={(e) => set('wants', e.target.value)} />
        </Field>
        <Field label="Their pain, and why now">
          <Textarea rows={2} value={h.pain} onChange={(e) => set('pain', e.target.value)} />
        </Field>
        <Field label="Concerns or objections you heard">
          <Textarea rows={2} value={h.concerns} onChange={(e) => set('concerns', e.target.value)} placeholder="Price, timing, had a bad agency before, needs partner approval…" />
        </Field>
        <Field label="Anything else Craig should know">
          <Textarea rows={2} value={h.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
      <label className="mt-4 flex items-center gap-2 text-[13px] text-ink">
        <input type="checkbox" checked={h.rep_on_call} onChange={(e) => set('rep_on_call', e.target.checked)} />
        I can join the closing call if Craig wants me there
      </label>
    </Modal>
  )
}

// Read only summary of a handoff, shown on the deal for Craig and the rep.
export function HandoffSummary({ deal }: { deal: Partial<SalesDeal> }) {
  const h = deal.handoff
  if (!h) return null
  const row = (k: string, v: string | undefined | null) =>
    v ? (
      <div className="grid grid-cols-[150px_1fr] gap-2">
        <span className="text-faint">{k}</span>
        <span className="whitespace-pre-wrap text-ink">{v}</span>
      </div>
    ) : null
  return (
    <div className="mb-4 rounded-[12px] border border-accent/30 bg-accent-soft/40 p-4 text-[13px]">
      <div className="mb-2 flex flex-wrap items-center gap-2 font-semibold text-ink">
        <CalendarCheck size={16} className="text-accent" /> Handoff to Craig
        {targetType(h.looks_like) && <Badge tone={targetType(h.looks_like)!.tone}>{targetType(h.looks_like)!.label}</Badge>}
        <span className="font-normal text-muted">Closing call: {fmtCall(deal.closing_call_at)}</span>
      </div>
      <div className="space-y-1">
        {row('Decision maker', h.decision_maker)}
        {row('Best contact', h.best_contact)}
        {row('Wants', h.wants)}
        {row('Pain / why now', h.pain)}
        {row('One customer is worth', h.customer_value)}
        {row('Heard the price', h.heard_price)}
        {row('Timeline', h.timeline)}
        {row('Leaning toward', h.package_lean)}
        {row('Concerns', h.concerns)}
        {row('Notes', h.notes)}
        {row('Rep can join', h.rep_on_call ? 'Yes' : 'No')}
      </div>
    </div>
  )
}
