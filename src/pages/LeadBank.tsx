import { useEffect, useMemo, useState } from 'react'
import { Plus, Database, Star, ExternalLink, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import {
  LEAD_BANK_STATUSES,
  LEAD_BANK_INDUSTRIES,
  type LeadBankItem,
  type LeadBankStatus,
} from '../lib/types'
import { shortDate } from '../lib/format'
import { leadBankTone } from '../lib/stages'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'

const emptyLead: Partial<LeadBankItem> = { name: '', status: 'New' }

function Stars({ n }: { n: number | null }) {
  if (!n) return <span className="text-faint">—</span>
  return (
    <span className="inline-flex items-center gap-0.5" title={`${n}/5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={13}
          className={i < n ? 'fill-warn text-warn' : 'text-border'}
        />
      ))}
    </span>
  )
}

export function LeadBank() {
  const [leads, setLeads] = useState<LeadBankItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<LeadBankItem> | null>(null)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<string>('')
  const [industry, setIndustry] = useState<string>('')
  const [minFit, setMinFit] = useState<string>('')

  const load = () =>
    supabase
      .from('lead_bank')
      .select('*')
      .order('fit_score', { ascending: false, nullsFirst: false })
      .order('added_at', { ascending: false, nullsFirst: false })
      .then(({ data }) => {
        setLeads((data as LeadBankItem[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return leads.filter((l) => {
      if (status && l.status !== status) return false
      if (industry && l.industry !== industry) return false
      if (minFit && (l.fit_score ?? 0) < Number(minFit)) return false
      if (needle) {
        const hay = `${l.name} ${l.contact_name ?? ''} ${l.location ?? ''} ${l.email ?? ''} ${l.angle ?? ''}`.toLowerCase()
        if (!hay.includes(needle)) return false
      }
      return true
    })
  }, [leads, q, status, industry, minFit])

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const fresh = leads.filter((l) => l.status === 'New').length
  const working = leads.filter((l) => l.status === 'Contacted').length
  const calls = leads.filter((l) => l.status === 'Call Booked').length

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Lead Bank</h1>
          <p className="mt-1 text-sm text-muted">
            Weekly sourced leads for the sales team. Claim one, work it Contacted to Call Booked, then move it to the pipeline.
          </p>
        </div>
        <Button onClick={() => setEditing({ ...emptyLead })}>
          <Plus size={16} /> Add lead
        </Button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total Leads" value={leads.length} sub="In the bank" />
        <Stat label="Fresh" value={fresh} sub="Not yet worked" />
        <Stat label="Contacted" value={working} sub="In conversation" tone="warn" />
        <Stat label="Call Booked" value={calls} sub="Discovery set" tone="accent" />
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, contact, location, angle…"
            className="!pl-9"
          />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="!w-auto min-w-[150px]">
          <option value="">All statuses</option>
          {LEAD_BANK_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
        <Select value={industry} onChange={(e) => setIndustry(e.target.value)} className="!w-auto min-w-[160px]">
          <option value="">All industries</option>
          {LEAD_BANK_INDUSTRIES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
        <Select value={minFit} onChange={(e) => setMinFit(e.target.value)} className="!w-auto min-w-[120px]">
          <option value="">Any fit</option>
          <option value="5">5 only</option>
          <option value="4">4+</option>
          <option value="3">3+</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Database size={28} />}
          title={leads.length === 0 ? 'No leads yet' : 'No leads match those filters'}
          sub={leads.length === 0 ? 'Add a lead or wait for the weekly drop.' : 'Try clearing the search or filters.'}
        />
      ) : (
        <div className="min-h-0 flex-1 overflow-auto rounded-[var(--radius-xl)] border border-border">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wider text-faint">
              <tr>
                <th className="px-4 py-3">Lead</th>
                <th className="px-4 py-3">Industry</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Fit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Links</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr
                  key={l.id}
                  onClick={() => setEditing(l)}
                  className="cursor-pointer border-t border-border transition-colors hover:bg-surface-2/60"
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold text-ink">{l.name}</div>
                    {l.location && <div className="text-xs text-faint">{l.location}</div>}
                  </td>
                  <td className="px-4 py-3 text-muted">{l.industry ?? '—'}</td>
                  <td className="px-4 py-3">
                    <div className="text-ink">{l.contact_name ?? '—'}</div>
                    {l.email && <div className="text-xs text-faint">{l.email}</div>}
                  </td>
                  <td className="px-4 py-3"><Stars n={l.fit_score} /></td>
                  <td className="px-4 py-3">
                    <Badge tone={leadBankTone(l.status)} dot>{l.status}</Badge>
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-2">
                      {l.website && (
                        <a href={l.website} target="_blank" rel="noreferrer" className="text-muted hover:text-accent" title="Website">
                          <ExternalLink size={15} />
                        </a>
                      )}
                      {l.social && (
                        <a href={l.social} target="_blank" rel="noreferrer" className="text-muted hover:text-accent" title="Social">
                          <Star size={15} />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="mt-2 text-xs text-faint">
          Showing {filtered.length} of {leads.length} leads
        </div>
      )}

      {editing && (
        <LeadBankForm lead={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}

function LeadBankForm({
  lead,
  onClose,
  onSaved,
}: {
  lead: Partial<LeadBankItem>
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<LeadBankItem>>(lead)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !lead.id
  const set = (k: keyof LeadBankItem, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.name?.trim()) return setErr('Lead name is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      name: f.name,
      status: f.status || 'New',
      industry: f.industry || null,
      contact_name: f.contact_name || null,
      email: f.email || null,
      phone: f.phone || null,
      website: f.website || null,
      social: f.social || null,
      location: f.location || null,
      fit_score: f.fit_score ? Number(f.fit_score) : null,
      angle: f.angle || null,
      week_label: f.week_label || null,
    }
    const res = isNew
      ? await supabase.from('lead_bank').insert(payload)
      : await supabase.from('lead_bank').update(payload).eq('id', lead.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const moveToPipeline = async () => {
    if (!lead.id) return
    setBusy(true)
    setErr(null)
    const { error } = await supabase.from('sales_deals').insert({
      name: f.name,
      client_email: f.email || null,
      stage: 'Lead',
      notes: f.angle || null,
    })
    if (error) {
      setBusy(false)
      return setErr(error.message)
    }
    await supabase.from('lead_bank').update({ status: 'Moved to Pipeline' }).eq('id', lead.id)
    setBusy(false)
    onSaved()
  }

  const markDead = async () => {
    if (!lead.id) return
    setBusy(true)
    await supabase.from('lead_bank').update({ status: 'Dead' }).eq('id', lead.id)
    setBusy(false)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={isNew ? 'Add lead' : f.name || 'Lead'}
      footer={
        <>
          {!isNew && f.status !== 'Dead' && (
            <Button variant="ghost" size="sm" onClick={markDead} disabled={busy} className="mr-auto">
              Mark dead
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={busy}>{busy ? 'Saving…' : isNew ? 'Add lead' : 'Save'}</Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Lead / business name">
          <Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} placeholder="Acme Coaching" />
        </Field>
        <Field label="Status">
          <Select value={f.status ?? 'New'} onChange={(e) => set('status', e.target.value as LeadBankStatus)}>
            {LEAD_BANK_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Industry">
          <Select value={f.industry ?? ''} onChange={(e) => set('industry', e.target.value)}>
            <option value="">—</option>
            {LEAD_BANK_INDUSTRIES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Fit score (1-5)">
          <Select value={f.fit_score ?? ''} onChange={(e) => set('fit_score', e.target.value)}>
            <option value="">—</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </Select>
        </Field>
        <Field label="Founder / contact">
          <Input value={f.contact_name ?? ''} onChange={(e) => set('contact_name', e.target.value)} />
        </Field>
        <Field label="Location">
          <Input value={f.location ?? ''} onChange={(e) => set('location', e.target.value)} placeholder="Scottsdale, AZ" />
        </Field>
        <Field label="Email">
          <Input value={f.email ?? ''} onChange={(e) => set('email', e.target.value)} />
        </Field>
        <Field label="Phone">
          <Input value={f.phone ?? ''} onChange={(e) => set('phone', e.target.value)} />
        </Field>
        <Field label="Website">
          <Input value={f.website ?? ''} onChange={(e) => set('website', e.target.value)} placeholder="https://…" />
        </Field>
        <Field label="Social">
          <Input value={f.social ?? ''} onChange={(e) => set('social', e.target.value)} placeholder="https://instagram.com/…" />
        </Field>
      </div>
      <div className="mt-4">
        <Field label="Why they fit / angle">
          <Textarea rows={4} value={f.angle ?? ''} onChange={(e) => set('angle', e.target.value)} />
        </Field>
      </div>

      {!isNew && (
        <div className="mt-3 flex items-center justify-between text-xs text-faint">
          <span>{f.week_label ?? ''}</span>
          <span>Added {shortDate(f.added_at)}</span>
        </div>
      )}

      {!isNew && f.status !== 'Moved to Pipeline' && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-[10px] border border-good/40 bg-good-soft px-4 py-3">
          <div className="text-[13px] text-ink">
            <b>Deal getting real?</b> Move this lead into the Sales Pipeline.
          </div>
          <Button variant="outline" size="sm" onClick={moveToPipeline} disabled={busy}>
            Move to Pipeline
          </Button>
        </div>
      )}
      {f.status === 'Moved to Pipeline' && (
        <div className="mt-5 rounded-[10px] bg-good-soft px-4 py-3 text-[13px] text-good">
          ✓ Moved to the Sales Pipeline.
        </div>
      )}
    </Modal>
  )
}
