import { useEffect, useState } from 'react'
import { Plus, TrendingUp } from 'lucide-react'
import { supabase } from '../lib/supabase'
import {
  SALES_STAGES,
  SALES_PACKAGES,
  COMMISSION_STATES,
  type SalesDeal,
  type SalesStage,
} from '../lib/types'
import { money, shortDate } from '../lib/format'
import { salesStageBar } from '../lib/stages'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'

const emptyDeal: Partial<SalesDeal> = { name: '', stage: 'Lead', commission_paid: 'Not yet' }

const commTone = (c: SalesDeal['commission_paid']) =>
  c === 'Paid' ? 'good' : c === 'Partial' ? 'warn' : 'danger'

export function SalesPipeline() {
  const [deals, setDeals] = useState<SalesDeal[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<SalesDeal> | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<SalesStage | null>(null)

  const load = () =>
    supabase
      .from('sales_deals')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setDeals((data as SalesDeal[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
  }, [])

  const moveTo = async (id: string, stage: SalesStage) => {
    const d = deals.find((x) => x.id === id)
    if (!d || d.stage === stage) return
    setDeals((prev) => prev.map((x) => (x.id === id ? { ...x, stage } : x)))
    const { error } = await supabase.from('sales_deals').update({ stage }).eq('id', id)
    if (error) load()
  }

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const won = deals.filter((d) => d.stage === 'Closed Won')
  const mrr = won.reduce((s, d) => s + (d.deal_value_mo ?? 0), 0)
  const openVal = deals
    .filter((d) => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost')
    .reduce((s, d) => s + (d.deal_value_mo ?? 0), 0)
  const owedBonus = deals
    .filter((d) => d.commission_paid !== 'Paid')
    .reduce((s, d) => s + (d.sign_on_bonus ?? 0), 0)

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Sales Pipeline</h1>
          <p className="mt-1 text-sm text-muted">
            Closer deal tracking and commissions. Drag a deal through the stages; sign-on bonuses and residuals track per deal.
          </p>
        </div>
        <Button onClick={() => setEditing({ ...emptyDeal })}>
          <Plus size={16} /> New deal
        </Button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Won MRR" value={money(mrr)} sub="Closed monthly value" tone="good" />
        <Stat label="Open Pipeline" value={money(openVal)} sub="Monthly value in play" tone="accent" />
        <Stat label="Closed Won" value={won.length} sub="Deals signed" />
        <Stat label="Bonuses Owed" value={money(owedBonus)} sub="Sign-on not fully paid" tone="warn" />
      </div>

      {deals.length === 0 ? (
        <EmptyState
          icon={<TrendingUp size={28} />}
          title="No deals yet"
          sub="Add a deal when a claimed lead gets real."
          action={<Button onClick={() => setEditing({ ...emptyDeal })}><Plus size={16} /> New deal</Button>}
        />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[repeat(6,minmax(200px,1fr))] gap-3 overflow-x-auto pb-2">
          {SALES_STAGES.map((stage) => {
            const items = deals.filter((d) => d.stage === stage)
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
                <div className="flex items-center gap-2 px-3 py-3">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: salesStageBar(stage) }} />
                  <span className="text-[13px] font-semibold text-ink">{stage}</span>
                  <span className="text-xs text-faint">{items.length}</span>
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                  {items.map((d) => (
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
                      <div className="mb-2 text-sm font-semibold text-ink">{d.name}</div>
                      <div className="mb-2 flex items-center gap-2">
                        {d.deal_value_mo != null && (
                          <span className="text-[13px] font-semibold text-money tnum">{money(d.deal_value_mo)}/mo</span>
                        )}
                        {d.package && <Badge tone="info">{d.package}</Badge>}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        {(d.stage === 'Closed Won') && (
                          <Badge tone={commTone(d.commission_paid)} dot>{d.commission_paid}</Badge>
                        )}
                        {d.sign_on_vest_date && (
                          <span className="text-[11px] font-medium text-faint">vest {shortDate(d.sign_on_vest_date)}</span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {editing && (
        <DealForm deal={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}

function DealForm({
  deal,
  onClose,
  onSaved,
}: {
  deal: Partial<SalesDeal>
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<SalesDeal>>(deal)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !deal.id
  const set = (k: keyof SalesDeal, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.name?.trim()) return setErr('Deal name is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      name: f.name,
      stage: f.stage || 'Lead',
      deal_value_mo: f.deal_value_mo ? Number(f.deal_value_mo) : null,
      sign_on_bonus: f.sign_on_bonus ? Number(f.sign_on_bonus) : null,
      residual_pct: f.residual_pct ? Number(f.residual_pct) : null,
      sign_on_vest_date: f.sign_on_vest_date || null,
      client_email: f.client_email || null,
      package: f.package || null,
      commission_paid: f.commission_paid || 'Not yet',
      notes: f.notes || null,
    }
    const res = isNew
      ? await supabase.from('sales_deals').insert(payload)
      : await supabase.from('sales_deals').update(payload).eq('id', deal.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const del = async () => {
    if (!deal.id || !confirm('Delete this deal?')) return
    setBusy(true)
    const { error } = await supabase.from('sales_deals').delete().eq('id', deal.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={isNew ? 'New deal' : f.name || 'Edit deal'}
      footer={
        <>
          {!isNew && (
            <Button variant="danger" size="sm" onClick={del} disabled={busy} className="mr-auto">Delete</Button>
          )}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={busy}>{busy ? 'Saving…' : isNew ? 'Add deal' : 'Save'}</Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Deal name">
          <Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} placeholder="Acme Co" />
        </Field>
        <Field label="Stage">
          <Select value={f.stage ?? 'Lead'} onChange={(e) => set('stage', e.target.value as SalesStage)}>
            {SALES_STAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Deal value / mo">
          <Input type="number" value={f.deal_value_mo ?? ''} onChange={(e) => set('deal_value_mo', e.target.value)} placeholder="2500" />
        </Field>
        <Field label="Package">
          <Select value={f.package ?? ''} onChange={(e) => set('package', e.target.value)}>
            <option value="">—</option>
            {SALES_PACKAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Sign-on bonus $">
          <Input type="number" value={f.sign_on_bonus ?? ''} onChange={(e) => set('sign_on_bonus', e.target.value)} placeholder="1250" />
        </Field>
        <Field label="Residual %">
          <Input type="number" value={f.residual_pct ?? ''} onChange={(e) => set('residual_pct', e.target.value)} placeholder="5" />
        </Field>
        <Field label="Sign-on vest date">
          <Input type="date" value={f.sign_on_vest_date ?? ''} onChange={(e) => set('sign_on_vest_date', e.target.value)} />
        </Field>
        <Field label="Commission paid">
          <Select value={f.commission_paid ?? 'Not yet'} onChange={(e) => set('commission_paid', e.target.value)}>
            {COMMISSION_STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Client email">
          <Input value={f.client_email ?? ''} onChange={(e) => set('client_email', e.target.value)} />
        </Field>
      </div>
      <div className="mt-4">
        <Field label="Notes">
          <Textarea rows={3} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
