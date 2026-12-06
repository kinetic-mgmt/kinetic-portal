import { useEffect, useState } from 'react'
import { Plus, TrendingUp, Compass, CalendarClock, Lock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useBootcamp } from '../lib/bootcamp'
import { supabase } from '../lib/supabase'
import { T, practiceOn } from '../lib/practice'
import { useAuth } from '../context/AuthContext'
import {
  SALES_STAGES,
  SALES_PACKAGES,
  COMMISSION_STATES,
  type SalesDeal,
  type SalesStage,
} from '../lib/types'
import { money, shortDate, relDays } from '../lib/format'
import { salesStageBar } from '../lib/stages'
import { STAGE_GUIDE, PACKAGE_PRICES, tierFor, loadTeam, memberName, type TeamMember } from '../lib/sales'
import { notifyAdmins } from '../lib/notify'
import { ActivityLog } from '../components/ActivityLog'
import { HandoffForm, HandoffSummary } from '../components/HandoffForm'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'

const emptyDeal: Partial<SalesDeal> = { name: '', stage: 'Lead', commission_paid: 'Not yet' }

const commTone = (c: SalesDeal['commission_paid']) => (c === 'Paid' ? 'good' : c === 'Partial' ? 'warn' : 'danger')

const addMonths = (d: Date, m: number) => {
  const x = new Date(d)
  x.setMonth(x.getMonth() + m)
  return x.toISOString().slice(0, 10)
}

/**
 * Closing a deal: works out the rep's tier from how many clients they have
 * already closed, then stamps sign on bonus, residual %, vest date (3 paid
 * months) and pings Craig to send the contract.
 */
export async function closeWon(deal: Partial<SalesDeal>, ownerName: string): Promise<string | null> {
  const value = Number(deal.deal_value_mo) || (deal.package ? PACKAGE_PRICES[deal.package] : 0)
  if (!value) return 'Set the package or the monthly value before closing, so your commission can be calculated.'
  let prior = 0
  if (deal.owner_id) {
    const { count } = await supabase
      .from(T('sales_deals'))
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', deal.owner_id)
      .eq('stage', 'Closed Won')
      .neq('id', deal.id!)
    prior = count ?? 0
  }
  const t = tierFor(prior + 1)
  const now = new Date()
  const { error } = await supabase
    .from(T('sales_deals'))
    .update({
      stage: 'Closed Won',
      deal_value_mo: value,
      closed_at: now.toISOString(),
      tier_at_close: t.tier,
      sign_on_bonus: Math.round((value * t.signOnPct) / 100),
      residual_pct: t.residualPct,
      sign_on_vest_date: deal.sign_on_vest_date || addMonths(now, 3),
      commission_paid: deal.commission_paid || 'Not yet',
    })
    .eq('id', deal.id!)
  if (error) return error.message
  await notifyAdmins({
    title: `Closed Won: ${deal.name}`,
    body: `${ownerName} closed ${deal.package ?? 'a deal'} at ${money(value)}/mo. Send the contract.`,
    kind: 'sales',
    link: '/sales',
  })
  return null
}

// Once a deal reaches these stages only Craig moves it.
const CRAIG_STAGES: SalesStage[] = ['With Craig', 'Proposal', 'Closed Won']
const REP_STAGES: SalesStage[] = ['Lead', 'Contacted', 'Discovery', 'Closed Lost']

export function SalesPipeline() {
  const { session, profile } = useAuth()
  const me = session?.user.id ?? null
  const isRep = profile?.team === 'sales'
  const { status: boot } = useBootcamp(isRep ? undefined : null)
  const bootLocked = isRep && !boot?.certified && !practiceOn()
  const [deals, setDeals] = useState<SalesDeal[]>([])
  const [team, setTeam] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<SalesDeal> | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<SalesStage | null>(null)
  const [owner, setOwner] = useState<string>(isRep ? 'me' : '')
  const [flash, setFlash] = useState<string | null>(null)
  const [handing, setHanding] = useState<SalesDeal | null>(null)

  const load = () =>
    supabase
      .from(T('sales_deals'))
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setDeals((data as SalesDeal[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
    loadTeam().then(setTeam)
  }, [])
  useEffect(() => {
    if (isRep) setOwner('me')
  }, [isRep])

  const moveTo = async (id: string, stage: SalesStage) => {
    const d = deals.find((x) => x.id === id)
    if (!d || d.stage === stage) return
    if (isRep) {
      if (CRAIG_STAGES.includes(d.stage)) return setFlash(`${d.name} is with Craig now. He moves it from here.`)
      if (stage === 'With Craig') return setHanding(d)
      if (CRAIG_STAGES.includes(stage)) return setFlash('Craig runs the proposal and the close. Use "Hand off to Craig" when the deal is qualified.')
    }
    if (stage === 'Closed Won') {
      const err = await closeWon(d, memberName(team, d.owner_id))
      setFlash(err ?? `${d.name} closed. Craig has been notified to send the contract.`)
      load()
      return
    }
    if (stage === 'Closed Lost') {
      setEditing({ ...d, stage })
      setFlash('Log why it was lost, then Save.')
      return
    }
    setDeals((prev) => prev.map((x) => (x.id === id ? { ...x, stage } : x)))
    const { error } = await supabase.from(T('sales_deals')).update({ stage }).eq('id', id)
    if (error) load()
  }

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const visible = deals.filter((d) => (owner === 'me' ? d.owner_id === me : owner ? d.owner_id === owner : true))
  const won = visible.filter((d) => d.stage === 'Closed Won')
  const mrr = won.reduce((s, d) => s + (d.deal_value_mo ?? 0), 0)
  const openDeals = visible.filter((d) => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost')
  const openVal = openDeals.reduce((s, d) => s + (d.deal_value_mo ?? 0), 0)
  const stale = openDeals.filter((d) => !d.next_step_date || (relDays(d.next_step_date + 'T12:00:00') ?? 0) < 0).length

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Sales Pipeline</h1>
          <p className="mt-1 text-sm text-muted">
            Every deal needs a next step and a date. Drag cards as deals move. Closed Won calculates your commission automatically.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!isRep && <Select value={owner} onChange={(e) => setOwner(e.target.value)} className="!w-auto min-w-[150px]">
            <option value="me">My deals</option>
            <option value="">Whole team</option>
            {team.map((t) => (
              <option key={t.id} value={t.id}>{t.name || t.email}</option>
            ))}
          </Select>}
          {!bootLocked && (
            <Button onClick={() => setEditing({ ...emptyDeal, owner_id: me })}>
              <Plus size={16} /> New deal
            </Button>
          )}
        </div>
      </div>

      {bootLocked && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[12px] border border-warn/40 bg-warn-soft px-4 py-3 text-[13px] text-ink">
          <Lock size={16} className="shrink-0 text-warn" />
          <span className="flex-1">
            <b>Locked until you are certified.</b> Deals, clients and activity open when you pass Boot Camp.
          </span>
          <Link to="/academy" className="font-semibold text-accent hover:underline">Go to Boot Camp</Link>
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Open Pipeline" value={money(openVal)} sub={`${openDeals.length} deals, monthly value`} tone="accent" />
        <Stat label="Needs a next step" value={stale} sub="No date, or date has passed" tone={stale ? 'danger' : 'good'} />
        <Stat label="Closed Won" value={won.length} sub="Clients signed" tone="good" />
        <Stat label="Won MRR" value={money(mrr)} sub="Monthly value closed" tone="good" />
      </div>

      {flash && (
        <div className="mb-3 cursor-pointer rounded-[10px] bg-info-soft px-3 py-2 text-[13px] text-info" onClick={() => setFlash(null)}>
          {flash}
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          icon={<TrendingUp size={28} />}
          title="No deals yet"
          sub="Deals appear here when you log a booked call from the Lead Bank, or add one by hand."
          action={
            bootLocked ? undefined : (
              <Button onClick={() => setEditing({ ...emptyDeal, owner_id: me })}>
                <Plus size={16} /> New deal
              </Button>
            )
          }
        />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[repeat(6,minmax(210px,1fr))] gap-3 overflow-x-auto pb-2">
          {SALES_STAGES.map((stage) => {
            const items = visible.filter((d) => d.stage === stage)
            return (
              <div
                key={stage}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOverStage(stage)
                }}
                onDragLeave={() => setOverStage((s) => (s === stage ? null : s))}
                onDrop={() => {
                  if (dragId) moveTo(dragId, stage)
                  setDragId(null)
                  setOverStage(null)
                }}
                className={`flex min-h-0 flex-col rounded-xl border bg-surface-2/40 transition-colors ${
                  overStage === stage ? 'border-accent bg-accent-soft/40' : 'border-border'
                }`}
              >
                <div className="px-3 pt-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: salesStageBar(stage) }} />
                    <span className="text-[13px] font-semibold text-ink">{stage}</span>
                    <span className="text-xs text-faint">{items.length}</span>
                  </div>
                  <div className="mt-1 mb-2 text-[11px] leading-snug text-faint">{STAGE_GUIDE[stage].goal}</div>
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                  {items.map((d) => {
                    const n = d.next_step_date ? relDays(d.next_step_date + 'T12:00:00') : null
                    const open = d.stage !== 'Closed Won' && d.stage !== 'Closed Lost'
                    return (
                      <button
                        key={d.id}
                        draggable
                        onDragStart={() => setDragId(d.id)}
                        onDragEnd={() => setDragId(null)}
                        onClick={() => setEditing(d)}
                        className={`cursor-grab rounded-lg border border-border bg-surface p-3 text-left shadow-[var(--shadow-sm)] transition-all hover:border-accent/50 active:cursor-grabbing ${
                          dragId === d.id ? 'opacity-40' : ''
                        }`}
                      >
                        <div className="mb-1.5 text-sm font-semibold text-ink">{d.name}</div>
                        <div className="mb-1.5 flex flex-wrap items-center gap-2">
                          {d.deal_value_mo != null && (
                            <span className="text-[13px] font-semibold text-money tnum">{money(d.deal_value_mo)}/mo</span>
                          )}
                          {d.package && <Badge tone="info">{d.package}</Badge>}
                        </div>
                        {open && (
                          <div className={`mb-1.5 flex items-center gap-1 text-[11px] ${n == null || n < 0 ? 'font-semibold text-danger' : n === 0 ? 'font-semibold text-warn' : 'text-muted'}`}>
                            <CalendarClock size={12} />
                            {n == null ? 'No next step set' : n < 0 ? `${-n}d overdue` : n === 0 ? 'Today' : shortDate(d.next_step_date! + 'T12:00:00')}
                            {d.next_step && <span className="truncate font-normal text-muted">· {d.next_step}</span>}
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-faint">{d.owner_id === me ? 'You' : memberName(team, d.owner_id)}</span>
                          {d.stage === 'Closed Won' && <Badge tone={commTone(d.commission_paid)} dot>{d.commission_paid}</Badge>}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {editing && (
        <DealForm
          deal={editing}
          team={team}
          onClose={() => setEditing(null)}
          onSaved={(m) => {
            setEditing(null)
            if (m) setFlash(m)
            load()
          }}
          onChanged={load}
        />
      )}
      {handing && (
        <HandoffForm
          deal={handing}
          onClose={() => setHanding(null)}
          onDone={(m) => {
            setHanding(null)
            setFlash(m)
            load()
          }}
        />
      )}
    </div>
  )
}

export function DealForm({
  deal,
  team,
  onClose,
  onSaved,
  onChanged,
}: {
  deal: Partial<SalesDeal>
  team: TeamMember[]
  onClose: () => void
  onSaved: (msg?: string) => void
  onChanged: () => void
}) {
  const { session, profile } = useAuth()
  const me = session?.user.id ?? null
  const isAdmin = profile?.role === 'admin'
  const [f, setF] = useState<Partial<SalesDeal>>(deal)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [handoff, setHandoff] = useState(false)
  const lockedForRep = !isAdmin && CRAIG_STAGES.includes((deal.stage ?? 'Lead') as SalesStage)
  const canHandOff = !!deal.id && ['Lead', 'Contacted', 'Discovery'].includes(deal.stage ?? 'Lead')
  const [clientList, setClientList] = useState<{ id: string; name: string; company: string | null }[]>([])
  useEffect(() => {
    if (isAdmin && deal.stage === 'Closed Won')
      supabase
        .from('clients')
        .select('id, name, company')
        .neq('status', 'inactive')
        .order('name')
        .then(({ data }) => setClientList((data as { id: string; name: string; company: string | null }[]) ?? []))
  }, [isAdmin, deal.stage])
  const isNew = !deal.id
  const set = (k: keyof SalesDeal, v: unknown) => setF((p) => ({ ...p, [k]: v }))
  const stage = (f.stage ?? 'Lead') as SalesStage
  const guide = STAGE_GUIDE[stage]

  const save = async () => {
    if (!f.name?.trim()) return setErr('Deal name is required.')
    if (f.stage === 'Closed Lost' && !f.lost_reason?.trim()) return setErr('Add the reason it was lost. That is how we get better.')
    setBusy(true)
    setErr(null)
    const becomingWon = f.stage === 'Closed Won' && deal.stage !== 'Closed Won'
    const payload: Record<string, unknown> = {
      name: f.name,
      stage: becomingWon ? deal.stage ?? 'Proposal' : f.stage || 'Lead',
      deal_value_mo: f.deal_value_mo ? Number(f.deal_value_mo) : f.package ? PACKAGE_PRICES[f.package] : null,
      client_email: f.client_email || null,
      package: f.package || null,
      notes: f.notes || null,
      next_step: f.next_step || null,
      next_step_date: f.next_step_date || null,
      lost_reason: f.lost_reason || null,
      owner_id: f.owner_id ?? me,
    }
    if (f.stage === 'Closed Lost' && deal.stage !== 'Closed Lost') payload.closed_at = new Date().toISOString()
    if (isAdmin) {
      payload.sign_on_bonus = f.sign_on_bonus ? Number(f.sign_on_bonus) : null
      payload.residual_pct = f.residual_pct ? Number(f.residual_pct) : null
      payload.sign_on_vest_date = f.sign_on_vest_date || null
      payload.commission_paid = f.commission_paid || 'Not yet'
      if (deal.stage === 'Closed Won') payload.client_id = f.client_id || null
    }
    let id = deal.id
    if (isNew) {
      const { data, error } = await supabase.from(T('sales_deals')).insert(payload).select('id').single()
      if (error) {
        setBusy(false)
        return setErr(error.message)
      }
      id = (data as { id: string }).id
    } else {
      const { error } = await supabase.from(T('sales_deals')).update(payload).eq('id', id!)
      if (error) {
        setBusy(false)
        return setErr(error.message)
      }
    }
    if (becomingWon) {
      const e = await closeWon({ ...f, ...payload, id } as Partial<SalesDeal>, memberName(team, (payload.owner_id as string) ?? null))
      setBusy(false)
      if (e) return setErr(e)
      return onSaved(`${f.name} closed. Craig has been notified to send the contract.`)
    }
    setBusy(false)
    onSaved()
  }

  const archive = async () => {
    if (!deal.id || !confirm('Mark this deal Closed Lost as a duplicate or mistake?')) return
    setBusy(true)
    const { error } = await supabase
      .from(T('sales_deals'))
      .update({ stage: 'Closed Lost', lost_reason: 'Duplicate or added by mistake' })
      .eq('id', deal.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <>
    <Modal
      open
      onClose={onClose}
      wide
      title={isNew ? 'New deal' : f.name || 'Edit deal'}
      footer={
        <>
          {!isNew && isAdmin && (
            <Button variant="ghost" size="sm" onClick={archive} disabled={busy} className="mr-auto">
              Remove (duplicate)
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>Close</Button>
          {canHandOff && (
            <Button variant="outline" onClick={() => setHandoff(true)} disabled={busy}>
              Hand off to Craig
            </Button>
          )}
          <Button onClick={save} disabled={busy}>{busy ? 'Saving…' : isNew ? 'Add deal' : 'Save'}</Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}

      <HandoffSummary deal={deal} />

      <div className="mb-4 flex gap-3 rounded-[12px] border border-info/30 bg-info-soft px-4 py-3">
        <Compass size={18} className="mt-0.5 shrink-0 text-info" />
        <div className="text-[13px] text-ink">
          <div className="font-semibold">
            {stage}: {guide.goal}
          </div>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted">
            {guide.doThis.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Deal / business name">
          <Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} placeholder="Acme Co" />
        </Field>
        <Field label="Stage">
          <Select
            value={f.stage ?? 'Lead'}
            disabled={lockedForRep}
            onChange={(e) => {
              if (e.target.value === 'With Craig' && deal.stage !== 'With Craig') {
                if (canHandOff) setHandoff(true)
                return
              }
              set('stage', e.target.value as SalesStage)
            }}
          >
            {SALES_STAGES.filter(
              (s) => isAdmin || REP_STAGES.includes(s) || s === deal.stage || (s === 'With Craig' && canHandOff),
            ).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Next step" hint="The very next action. Specific: 'Send Growth proposal', not 'follow up'.">
          <Input value={f.next_step ?? ''} onChange={(e) => set('next_step', e.target.value)} placeholder="Discovery call with Dana" />
        </Field>
        <Field label="Next step date">
          <Input type="date" value={f.next_step_date ?? ''} onChange={(e) => set('next_step_date', e.target.value)} />
        </Field>
        <Field label="Package">
          <Select
            value={f.package ?? ''}
            onChange={(e) => {
              set('package', e.target.value || null)
              if (e.target.value && !f.deal_value_mo) set('deal_value_mo', PACKAGE_PRICES[e.target.value])
            }}
          >
            <option value="">—</option>
            {SALES_PACKAGES.map((s) => (
              <option key={s} value={s}>{s} ({money(PACKAGE_PRICES[s])}/mo)</option>
            ))}
          </Select>
        </Field>
        <Field label="Deal value / mo" hint="Package price plus any monthly add ons.">
          <Input type="number" value={f.deal_value_mo ?? ''} onChange={(e) => set('deal_value_mo', e.target.value)} placeholder="2500" />
        </Field>
        <Field label="Client email">
          <Input value={f.client_email ?? ''} onChange={(e) => set('client_email', e.target.value)} />
        </Field>
        {isAdmin ? (
          <Field label="Owner (admin only)">
            <Select value={f.owner_id ?? ''} onChange={(e) => set('owner_id', e.target.value || null)}>
              <option value="">Unassigned</option>
              {team.map((t) => (
                <option key={t.id} value={t.id}>{t.name || t.email}</option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field label="Owner">
            <Input value={f.owner_id === me ? 'You' : memberName(team, f.owner_id)} disabled />
          </Field>
        )}
        {f.stage === 'Closed Lost' && (
          <div className="sm:col-span-2">
            <Field label="Why was it lost?" hint="Price, timing, went with someone else, no budget, ghosted, not a fit. Be honest.">
              <Input value={f.lost_reason ?? ''} onChange={(e) => set('lost_reason', e.target.value)} />
            </Field>
          </div>
        )}
      </div>
      <div className="mt-4">
        <Field label="Notes" hint="Discovery notes: goals, pain, budget, decision maker, timeline.">
          <Textarea rows={3} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>

      {deal.stage === 'Closed Won' && (
        <div className="mt-5 rounded-[12px] border border-good/30 bg-good-soft p-4">
          <div className="mb-3 text-[13px] font-semibold text-ink">Commission {isAdmin ? '(admin edits)' : ''}</div>
          {isAdmin ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Client account" hint="Link the signed client. It then shows in this rep's My Clients so they can check in.">
                  <Select value={f.client_id ?? ''} onChange={(e) => set('client_id', e.target.value || null)}>
                    <option value="">Not linked yet</option>
                    {clientList.map((c) => (
                      <option key={c.id} value={c.id}>{c.company ? `${c.company} (${c.name})` : c.name}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Sign on bonus $">
                <Input type="number" value={f.sign_on_bonus ?? ''} onChange={(e) => set('sign_on_bonus', e.target.value)} />
              </Field>
              <Field label="Residual %">
                <Input type="number" value={f.residual_pct ?? ''} onChange={(e) => set('residual_pct', e.target.value)} />
              </Field>
              <Field label="Sign on vest date" hint="After the client's 3rd paid month.">
                <Input type="date" value={f.sign_on_vest_date ?? ''} onChange={(e) => set('sign_on_vest_date', e.target.value)} />
              </Field>
              <Field label="Commission paid">
                <Select value={f.commission_paid ?? 'Not yet'} onChange={(e) => set('commission_paid', e.target.value)}>
                  {COMMISSION_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </Field>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
              <div><div className="text-faint">Tier</div><b className="text-ink">{f.tier_at_close ?? '—'}</b></div>
              <div><div className="text-faint">Sign on bonus</div><b className="text-ink">{money(f.sign_on_bonus)}</b></div>
              <div><div className="text-faint">Residual</div><b className="text-ink">{money(((f.deal_value_mo ?? 0) * (f.residual_pct ?? 0)) / 100)}/mo</b></div>
              <div><div className="text-faint">Bonus vests</div><b className="text-ink">{shortDate(f.sign_on_vest_date)}</b></div>
            </div>
          )}
        </div>
      )}

      {!isNew && (
        <div className="mt-5">
          <ActivityLog deal={f} onChanged={onChanged} />
        </div>
      )}
    </Modal>
    {handoff && (
      <HandoffForm
        deal={{ ...deal, ...f }}
        onClose={() => setHandoff(false)}
        onDone={(m) => {
          setHandoff(false)
          onSaved(m)
        }}
      />
    )}
    </>
  )
}
