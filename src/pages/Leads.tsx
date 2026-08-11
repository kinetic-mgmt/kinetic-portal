import { useEffect, useState } from 'react'
import { Plus, Target } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { LEAD_STAGES, LEAD_SOURCES, type Lead, type LeadStage } from '../lib/types'
import { compact, shortDate, relDays } from '../lib/format'
import { leadStageBar, sourceTone } from '../lib/stages'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'

const emptyLead: Partial<Lead> = { name: '', stage: 'New Lead', source: 'Outreach' }

export function Leads() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<Lead> | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<LeadStage | null>(null)

  const load = () =>
    supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setLeads((data as Lead[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
  }, [])

  const moveTo = async (id: string, stage: LeadStage) => {
    const l = leads.find((x) => x.id === id)
    if (!l || l.stage === stage) return
    setLeads((prev) => prev.map((x) => (x.id === id ? { ...x, stage } : x)))
    const { error } = await supabase.from('leads').update({ stage }).eq('id', id)
    if (error) load()
  }

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const active = leads.filter((l) => l.stage !== 'Signed')
  const calls = leads.filter((l) => l.stage === 'Call Booked').length
  const signed = leads.filter((l) => l.stage === 'Signed').length
  const dueSoon = active.filter((l) => {
    const d = relDays(l.follow_up_date)
    return d != null && d <= 2
  }).length

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Client Pipeline</h1>
          <p className="mt-1 text-sm text-muted">
            Creators you're prospecting to sign. Move a lead to <b>Signed</b> to convert it into a client.
          </p>
        </div>
        <Button onClick={() => setEditing({ ...emptyLead })}>
          <Plus size={16} /> New lead
        </Button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Active Leads" value={active.length} sub="In pipeline now" />
        <Stat label="Call Booked" value={calls} sub="Discovery calls set" tone="accent" />
        <Stat label="Signed" value={signed} sub="Converted to clients" tone="good" />
        <Stat label="Follow-ups Due" value={dueSoon} sub="Within 2 days" tone="warn" />
      </div>

      {leads.length === 0 ? (
        <EmptyState
          icon={<Target size={28} />}
          title="No leads yet"
          sub="Add a creator you're trying to sign to Kinetic."
          action={<Button onClick={() => setEditing({ ...emptyLead })}><Plus size={16} /> New lead</Button>}
        />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[repeat(5,minmax(210px,1fr))] gap-3 overflow-x-auto pb-2">
          {LEAD_STAGES.map((stage) => {
            const items = leads.filter((l) => l.stage === stage)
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
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: leadStageBar(stage) }} />
                  <span className="text-[13px] font-semibold text-ink">{stage}</span>
                  <span className="text-xs text-faint">{items.length}</span>
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                  {items.map((l) => {
                    const d = relDays(l.follow_up_date)
                    const due = d != null && d <= 2
                    return (
                      <button
                        key={l.id}
                        draggable
                        onDragStart={() => setDragId(l.id)}
                        onDragEnd={() => setDragId(null)}
                        onClick={() => setEditing(l)}
                        className={`cursor-grab rounded-lg border border-border bg-surface p-3 text-left shadow-[var(--shadow-sm)] transition-all hover:border-accent/50 active:cursor-grabbing ${
                          dragId === l.id ? 'opacity-40' : ''
                        }`}
                      >
                        <div className="mb-2 text-sm font-semibold text-ink">{l.name}</div>
                        {(l.platform || l.followers) && (
                          <div className="mb-2 text-xs text-muted">
                            {l.platform}
                            {l.followers ? ` · ${compact(l.followers)}` : ''}
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          {l.source && (
                            <Badge tone={sourceTone(l.source)} dot>
                              {l.source}
                            </Badge>
                          )}
                          {l.follow_up_date && (
                            <span className={`text-[11px] font-medium ${due ? 'text-warn' : 'text-faint'}`}>
                              ↻ {shortDate(l.follow_up_date)}
                            </span>
                          )}
                        </div>
                        {l.next_action && (
                          <div className="mt-2 text-xs text-muted">
                            <span className="text-faint">Next: </span>
                            {l.next_action}
                          </div>
                        )}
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
        <LeadForm lead={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}

function LeadForm({
  lead,
  onClose,
  onSaved,
}: {
  lead: Partial<Lead>
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<Lead>>(lead)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !lead.id
  const set = (k: keyof Lead, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.name?.trim()) return setErr('Name / handle is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      name: f.name,
      platform: f.platform || null,
      followers: f.followers ? Number(f.followers) : null,
      source: f.source || null,
      stage: f.stage || 'New Lead',
      next_action: f.next_action || null,
      follow_up_date: f.follow_up_date || null,
      notes: f.notes || null,
    }
    const res = isNew
      ? await supabase.from('leads').insert(payload)
      : await supabase.from('leads').update(payload).eq('id', lead.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const convert = async () => {
    if (!lead.id) return
    setBusy(true)
    setErr(null)
    // Create a client from this lead, then link + mark signed.
    const { data, error } = await supabase
      .from('clients')
      .insert({
        name: f.name,
        status: 'active',
        commission_rate: 15,
        tiktok: f.platform?.toLowerCase().includes('tiktok') ? f.name : null,
        tiktok_followers: f.platform?.toLowerCase().includes('tiktok') ? f.followers ?? null : null,
        instagram: f.platform?.toLowerCase().includes('ig') || f.platform?.toLowerCase().includes('insta') ? f.name : null,
        instagram_followers: f.platform?.toLowerCase().includes('ig') || f.platform?.toLowerCase().includes('insta') ? f.followers ?? null : null,
        source: f.source || null,
        notes: f.notes || null,
      })
      .select('id')
      .single()
    if (error) {
      setBusy(false)
      return setErr(error.message)
    }
    await supabase.from('leads').update({ stage: 'Signed', client_id: data!.id }).eq('id', lead.id)
    setBusy(false)
    onSaved()
  }

  const del = async () => {
    if (!lead.id || !confirm('Delete this lead?')) return
    setBusy(true)
    const { error } = await supabase.from('leads').delete().eq('id', lead.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'New lead' : f.name || 'Edit lead'}
      footer={
        <>
          {!isNew && (
            <Button variant="danger" size="sm" onClick={del} disabled={busy} className="mr-auto">
              Delete
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? 'Saving…' : isNew ? 'Add lead' : 'Save'}
          </Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name / handle">
          <Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} placeholder="@creatorhandle" />
        </Field>
        <Field label="Stage">
          <Select value={f.stage ?? 'New Lead'} onChange={(e) => set('stage', e.target.value)}>
            {LEAD_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Platform">
          <Input value={f.platform ?? ''} onChange={(e) => set('platform', e.target.value)} placeholder="TikTok" />
        </Field>
        <Field label="Followers">
          <Input type="number" value={f.followers ?? ''} onChange={(e) => set('followers', e.target.value)} placeholder="45000" />
        </Field>
        <Field label="Source">
          <Select value={f.source ?? ''} onChange={(e) => set('source', e.target.value)}>
            <option value="">—</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Follow-up date">
          <Input type="date" value={f.follow_up_date ?? ''} onChange={(e) => set('follow_up_date', e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 grid gap-4">
        <Field label="Next action">
          <Input value={f.next_action ?? ''} onChange={(e) => set('next_action', e.target.value)} placeholder="Send first DM / follow up on pitch…" />
        </Field>
        <Field label="Notes">
          <Textarea rows={3} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>

      {!isNew && !lead.client_id && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-[10px] border border-good/40 bg-good-soft px-4 py-3">
          <div className="text-[13px] text-ink">
            <b>Signed them?</b> Convert this lead into a client record.
          </div>
          <Button variant="outline" size="sm" onClick={convert} disabled={busy}>
            Convert to client
          </Button>
        </div>
      )}
      {lead.client_id && (
        <div className="mt-5 rounded-[10px] bg-good-soft px-4 py-3 text-[13px] text-good">
          ✓ Signed — added to your Clients.
        </div>
      )}
    </Modal>
  )
}
