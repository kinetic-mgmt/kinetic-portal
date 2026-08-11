import { useEffect, useState } from 'react'
import { Plus, HandCoins, Pencil } from 'lucide-react'
import { supabase } from '../lib/supabase'
import {
  SPONSOR_STAGES,
  SPONSOR_CATEGORIES,
  type Sponsor,
  type SponsorStage,
  type SponsorCampaign,
} from '../lib/types'
import { money } from '../lib/format'
import { sponsorStageBar } from '../lib/stages'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, EmptyState, Stat } from '../components/ui'

const emptySponsor: Partial<Sponsor> = { business: '', status: 'To Contact', amount: 0, category: '' }
const emptyCampaign: Partial<SponsorCampaign> = { name: '', event_date: '', goal_amount: null }

export function Sponsors() {
  const [campaigns, setCampaigns] = useState<SponsorCampaign[]>([])
  const [campaignId, setCampaignId] = useState<string | null>(null)
  const [sponsors, setSponsors] = useState<Sponsor[]>([])
  const [loadingCampaigns, setLoadingCampaigns] = useState(true)
  const [loadingSponsors, setLoadingSponsors] = useState(false)
  const [editing, setEditing] = useState<Partial<Sponsor> | null>(null)
  const [editingCampaign, setEditingCampaign] = useState<Partial<SponsorCampaign> | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<SponsorStage | null>(null)

  const loadCampaigns = () =>
    supabase
      .from('sponsor_campaigns')
      .select('*')
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        const list = (data as SponsorCampaign[]) ?? []
        setCampaigns(list)
        setLoadingCampaigns(false)
        setCampaignId((cur) => cur ?? (list[0]?.id ?? null))
      })

  const loadSponsors = (cid: string) => {
    setLoadingSponsors(true)
    return supabase
      .from('sponsors')
      .select('*')
      .eq('campaign_id', cid)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        setSponsors((data as Sponsor[]) ?? [])
        setLoadingSponsors(false)
      })
  }

  useEffect(() => {
    loadCampaigns()
  }, [])
  useEffect(() => {
    if (campaignId) loadSponsors(campaignId)
    else setSponsors([])
  }, [campaignId])

  const campaign = campaigns.find((c) => c.id === campaignId) ?? null

  const moveTo = async (id: string, stage: SponsorStage) => {
    const s = sponsors.find((x) => x.id === id)
    if (!s || s.status === stage) return
    // Moving to Sent stamps the sent date (starts the follow-up clock) if not already set.
    const patch: { status: SponsorStage; sent_date?: string } = { status: stage }
    if (stage === 'Sent' && !s.sent_date) patch.sent_date = new Date().toISOString().slice(0, 10)
    setSponsors((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x))) // optimistic
    const { error } = await supabase.from('sponsors').update(patch).eq('id', id)
    if (error && campaignId) loadSponsors(campaignId) // revert on failure
  }

  const committed = sponsors.filter((s) => s.status === 'Committed')
  const stats = {
    awaiting: sponsors.filter((s) => s.status === 'Sent' || s.status === 'Follow-up Due').length,
    replied: sponsors.filter((s) => s.status === 'Replied').length,
    committedCount: committed.length,
    committedAmount: committed.reduce((sum, s) => sum + (s.amount ?? 0), 0),
    toContact: sponsors.filter((s) => s.status === 'To Contact').length,
  }

  if (loadingCampaigns)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  return (
    <div className="anim-in flex h-full flex-col">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Sponsors</h1>
          <p className="mt-1 text-sm text-muted">
            A tracker for every event or project. Drag a sponsor between stages to update it.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {campaigns.length > 0 && (
            <select
              value={campaignId ?? ''}
              onChange={(e) => setCampaignId(e.target.value)}
              className="h-10 rounded-[10px] border border-border bg-surface-2 px-3 text-sm font-medium text-ink outline-none transition-colors focus:border-accent focus:bg-surface"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          {campaign && (
            <Button variant="outline" size="md" onClick={() => setEditingCampaign(campaign)}>
              <Pencil size={15} /> Edit tracker
            </Button>
          )}
          <Button variant="outline" size="md" onClick={() => setEditingCampaign({ ...emptyCampaign })}>
            <Plus size={16} /> New tracker
          </Button>
          {campaign && (
            <Button onClick={() => setEditing({ ...emptySponsor })}>
              <Plus size={16} /> Add sponsor
            </Button>
          )}
        </div>
      </div>

      {campaigns.length === 0 ? (
        <EmptyState
          icon={<HandCoins size={28} />}
          title="No trackers yet"
          sub="Create a tracker for an event or project, then start adding sponsors to it."
          action={
            <Button onClick={() => setEditingCampaign({ ...emptyCampaign })}>
              <Plus size={16} /> New tracker
            </Button>
          }
        />
      ) : (
        <>
          {/* Tracker meta + stats */}
          {campaign && (
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Awaiting reply" value={stats.awaiting} tone="accent" />
              <Stat label="Replied" value={stats.replied} tone="good" />
              <Stat
                label="Committed"
                value={stats.committedCount}
                sub={money(stats.committedAmount)}
                tone="good"
              />
              <Stat label="To contact" value={stats.toContact} />
            </div>
          )}

          {loadingSponsors ? (
            <div className="grid flex-1 place-items-center">
              <Spinner className="h-7 w-7" />
            </div>
          ) : sponsors.length === 0 ? (
            <EmptyState
              icon={<HandCoins size={28} />}
              title="No sponsors yet"
              sub="Add your first sponsor to this tracker."
              action={
                <Button onClick={() => setEditing({ ...emptySponsor })}>
                  <Plus size={16} /> Add sponsor
                </Button>
              }
            />
          ) : (
            <div className="grid min-h-0 flex-1 grid-cols-[repeat(7,minmax(210px,1fr))] gap-3 overflow-x-auto pb-2">
              {SPONSOR_STAGES.map((stage) => {
                const items = sponsors.filter((s) => s.status === stage)
                const total = items.reduce((sum, s) => sum + (s.amount ?? 0), 0)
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
                    <div className="flex items-center justify-between gap-2 px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: sponsorStageBar(stage) }} />
                        <span className="text-[13px] font-semibold text-ink">{stage}</span>
                        <span className="text-xs text-faint">{items.length}</span>
                      </div>
                      {total > 0 && <span className="text-[12px] font-semibold text-muted tnum">{money(total)}</span>}
                    </div>
                    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                      {items.map((s) => (
                        <button
                          key={s.id}
                          draggable
                          onDragStart={() => setDragId(s.id)}
                          onDragEnd={() => setDragId(null)}
                          onClick={() => setEditing(s)}
                          className={`group cursor-grab rounded-lg border border-border bg-surface p-3 text-left shadow-[var(--shadow-sm)] transition-all hover:border-accent/50 active:cursor-grabbing ${
                            dragId === s.id ? 'opacity-40' : ''
                          }`}
                        >
                          <div className="mb-1 flex items-start justify-between gap-2">
                            <span className="text-sm font-semibold text-ink">{s.business}</span>
                            {(s.amount ?? 0) > 0 && (
                              <span className="shrink-0 text-sm font-semibold text-good tnum">{money(s.amount)}</span>
                            )}
                          </div>
                          {(s.category || s.contact_name) && (
                            <div className="truncate text-xs text-muted">
                              {[s.category, s.contact_name].filter(Boolean).join(' · ')}
                            </div>
                          )}
                          {s.phone && <div className="truncate text-xs text-faint">{s.phone}</div>}
                          {s.email && <div className="truncate text-xs text-faint">{s.email}</div>}
                          {s.next_action && (
                            <div className="mt-1 truncate text-[11px] font-medium text-warn">{s.next_action}</div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {editing && campaignId && (
        <SponsorForm
          sponsor={editing}
          campaignId={campaignId}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            if (campaignId) loadSponsors(campaignId)
          }}
        />
      )}
      {editingCampaign && (
        <CampaignForm
          campaign={editingCampaign}
          onClose={() => setEditingCampaign(null)}
          onSaved={(savedId, deleted) => {
            setEditingCampaign(null)
            if (deleted) {
              setCampaignId(null)
              setLoadingCampaigns(true)
            }
            loadCampaigns().then(() => {
              if (savedId) setCampaignId(savedId)
            })
          }}
        />
      )}
    </div>
  )
}

function SponsorForm({
  sponsor,
  campaignId,
  onClose,
  onSaved,
}: {
  sponsor: Partial<Sponsor>
  campaignId: string
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<Sponsor>>(sponsor)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !sponsor.id
  const set = (k: keyof Sponsor, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.business?.trim()) return setErr('Business is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      campaign_id: campaignId,
      business: f.business.trim(),
      category: f.category || null,
      contact_name: f.contact_name || null,
      email: f.email || null,
      phone: f.phone || null,
      status: f.status || 'To Contact',
      level: f.level || null,
      amount: Number(f.amount ?? 0),
      in_kind: f.in_kind || null,
      sent_date: f.sent_date || null,
      next_action: f.next_action || null,
      next_action_date: f.next_action_date || null,
      notes: f.notes || null,
    }
    const res = isNew
      ? await supabase.from('sponsors').insert(payload)
      : await supabase.from('sponsors').update(payload).eq('id', sponsor.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const del = async () => {
    if (!sponsor.id || !confirm('Delete this sponsor?')) return
    setBusy(true)
    const { error } = await supabase.from('sponsors').delete().eq('id', sponsor.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={isNew ? 'Add sponsor' : 'Edit sponsor'}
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
            {busy ? 'Saving…' : isNew ? 'Add sponsor' : 'Save'}
          </Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business">
          <Input value={f.business ?? ''} onChange={(e) => set('business', e.target.value)} placeholder="Acme Co." />
        </Field>
        <Field label="Status">
          <Select value={f.status ?? 'To Contact'} onChange={(e) => set('status', e.target.value)}>
            {SPONSOR_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Category">
          <Select value={f.category ?? ''} onChange={(e) => set('category', e.target.value)}>
            <option value="">(none)</option>
            {SPONSOR_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Contact name">
          <Input value={f.contact_name ?? ''} onChange={(e) => set('contact_name', e.target.value)} />
        </Field>
        <Field label="Email">
          <Input type="email" value={f.email ?? ''} onChange={(e) => set('email', e.target.value)} />
        </Field>
        <Field label="Phone">
          <Input value={f.phone ?? ''} onChange={(e) => set('phone', e.target.value)} />
        </Field>
        <Field label="Sponsor level">
          <Input value={f.level ?? ''} onChange={(e) => set('level', e.target.value)} placeholder="Gilded, Presenting…" />
        </Field>
        <Field label="Amount committed ($)">
          <Input type="number" value={f.amount ?? 0} onChange={(e) => set('amount', e.target.value)} />
        </Field>
        <Field label="Sent date">
          <Input type="date" value={f.sent_date ?? ''} onChange={(e) => set('sent_date', e.target.value)} />
        </Field>
        <Field label="Next action date">
          <Input
            type="date"
            value={f.next_action_date ?? ''}
            onChange={(e) => set('next_action_date', e.target.value)}
          />
        </Field>
      </div>
      <div className="mt-4 grid gap-4">
        <Field label="In-kind donation" hint="Auction item, Key Pull prize, service…">
          <Input value={f.in_kind ?? ''} onChange={(e) => set('in_kind', e.target.value)} />
        </Field>
        <Field label="Next action">
          <Input value={f.next_action ?? ''} onChange={(e) => set('next_action', e.target.value)} />
        </Field>
        <Field label="Notes">
          <Textarea rows={3} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}

function CampaignForm({
  campaign,
  onClose,
  onSaved,
}: {
  campaign: Partial<SponsorCampaign>
  onClose: () => void
  onSaved: (savedId: string | null, deleted?: boolean) => void
}) {
  const [f, setF] = useState<Partial<SponsorCampaign>>(campaign)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !campaign.id
  const set = (k: keyof SponsorCampaign, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.name?.trim()) return setErr('Tracker name is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      name: f.name.trim(),
      description: f.description || null,
      event_date: f.event_date || null,
      goal_amount: f.goal_amount ? Number(f.goal_amount) : null,
    }
    if (isNew) {
      const { data, error } = await supabase.from('sponsor_campaigns').insert(payload).select('id').single()
      setBusy(false)
      if (error) return setErr(error.message)
      onSaved(data?.id ?? null)
    } else {
      const { error } = await supabase.from('sponsor_campaigns').update(payload).eq('id', campaign.id!)
      setBusy(false)
      if (error) return setErr(error.message)
      onSaved(campaign.id ?? null)
    }
  }

  const del = async () => {
    if (!campaign.id || !confirm('Delete this tracker and every sponsor in it? This cannot be undone.')) return
    setBusy(true)
    const { error } = await supabase.from('sponsor_campaigns').delete().eq('id', campaign.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved(null, true)
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'New tracker' : 'Edit tracker'}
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
            {busy ? 'Saving…' : isNew ? 'Create tracker' : 'Save'}
          </Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      <div className="grid gap-4">
        <Field label="Tracker name">
          <Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} placeholder="Fall Gala Sponsors" />
        </Field>
        <Field label="Description">
          <Textarea rows={2} value={f.description ?? ''} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Event date">
            <Input type="date" value={f.event_date ?? ''} onChange={(e) => set('event_date', e.target.value)} />
          </Field>
          <Field label="Goal ($)">
            <Input
              type="number"
              value={f.goal_amount ?? ''}
              onChange={(e) => set('goal_amount', e.target.value)}
            />
          </Field>
        </div>
      </div>
    </Modal>
  )
}
