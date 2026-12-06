import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Database, Star, ExternalLink, Search, Hand, Lightbulb, Lock } from 'lucide-react'
import { useBootcamp } from '../lib/bootcamp'
import { supabase } from '../lib/supabase'
import { T, practiceOn } from '../lib/practice'
import { useAuth } from '../context/AuthContext'
import {
  LEAD_BANK_STATUSES,
  LEAD_BANK_INDUSTRIES,
  type LeadBankItem,
  type LeadBankStatus,
} from '../lib/types'
import { shortDate, relDays } from '../lib/format'
import { leadBankTone } from '../lib/stages'
import { TARGETS, TARGET_TYPES, targetRank, targetType, loadTeam, memberName, todayISO, type TeamMember } from '../lib/sales'
import { ActivityLog } from '../components/ActivityLog'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'

const emptyLead: Partial<LeadBankItem> = { name: '', status: 'New' }
const OPEN = (s: LeadBankStatus) => s !== 'Dead' && s !== 'Moved to Pipeline'

function Stars({ n }: { n: number | null }) {
  if (!n) return <span className="text-faint">—</span>
  return (
    <span className="inline-flex items-center gap-0.5" title={`${n}/5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={13} className={i < n ? 'fill-warn text-warn' : 'text-border'} />
      ))}
    </span>
  )
}

function FollowUp({ d }: { d: string | null | undefined }) {
  if (!d) return <span className="text-faint">—</span>
  const n = relDays(d + 'T12:00:00')
  if (n != null && n < 0) return <span className="font-semibold text-danger">{-n}d overdue</span>
  if (n === 0) return <span className="font-semibold text-warn">Today</span>
  return <span className="text-muted">{shortDate(d + 'T12:00:00')}</span>
}

type View = 'mine' | 'unclaimed' | 'due' | 'all'

export function LeadBank() {
  const { session, profile } = useAuth()
  const me = session?.user.id ?? null
  const isRep = profile?.team === 'sales'
  // Reps cannot claim or add leads until they are certified (also enforced in the database).
  const { status: boot } = useBootcamp(isRep ? undefined : null)
  const bootLocked = isRep && !boot?.certified && !practiceOn()
  const [leads, setLeads] = useState<LeadBankItem[]>([])
  const [team, setTeam] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<LeadBankItem> | null>(null)
  const [q, setQ] = useState('')
  const [view, setView] = useState<View>(isRep ? 'mine' : 'all')
  const [status, setStatus] = useState<string>('')
  const [industry, setIndustry] = useState<string>('')
  const [minFit, setMinFit] = useState<string>('')
  const [ttype, setTtype] = useState<string>('')
  const [flash, setFlash] = useState<string | null>(null)

  const load = () =>
    supabase
      .from(T('lead_bank'))
      .select('*')
      .order('fit_score', { ascending: false, nullsFirst: false })
      .order('added_at', { ascending: false, nullsFirst: false })
      .then(({ data }) => {
        setLeads((data as LeadBankItem[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
    loadTeam().then(setTeam)
  }, [])
  useEffect(() => {
    if (isRep) setView('mine')
  }, [isRep])

  const today = todayISO()
  const mineOpen = leads.filter((l) => l.owner_id === me && OPEN(l.status))

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return leads.filter((l) => {
      if (view === 'mine' && l.owner_id !== me) return false
      if (view === 'unclaimed' && (l.owner_id || !OPEN(l.status))) return false
      if (view === 'due' && !(l.owner_id === me && l.next_follow_up && l.next_follow_up <= today && OPEN(l.status))) return false
      if (status && l.status !== status) return false
      if (industry && l.industry !== industry) return false
      if (minFit && (l.fit_score ?? 0) < Number(minFit)) return false
      if (ttype === '' && l.target_type === 'skip') return false
      if (ttype && ttype !== 'all' && l.target_type !== ttype) return false
      if (needle) {
        const hay = `${l.name} ${l.contact_name ?? ''} ${l.location ?? ''} ${l.email ?? ''} ${l.angle ?? ''}`.toLowerCase()
        if (!hay.includes(needle)) return false
      }
      return true
    }).sort((a, b) => (b.fit_score ?? 0) - (a.fit_score ?? 0) || targetRank(a.target_type) - targetRank(b.target_type))
  }, [leads, q, status, industry, minFit, ttype, view, me, today])

  const claim = async (l: LeadBankItem) => {
    if (!me) return
    if (mineOpen.length >= TARGETS.maxActiveClaims) {
      setFlash(`You are holding ${mineOpen.length} open leads (max ${TARGETS.maxActiveClaims}). Work or release some first.`)
      return
    }
    const { error } = await supabase
      .from(T('lead_bank'))
      .update({
        owner_id: me,
        claimed_at: new Date().toISOString(),
        claimed_by: me,
        status: l.status === 'New' ? 'Claimed' : l.status,
        next_follow_up: l.next_follow_up ?? today,
      })
      .eq('id', l.id)
      .is('owner_id', null)
    setFlash(error ? error.message : `Claimed ${l.name}. It shows up in My Day as due today.`)
    load()
  }

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const unclaimed = leads.filter((l) => !l.owner_id && OPEN(l.status)).length
  const due = mineOpen.filter((l) => l.next_follow_up && l.next_follow_up <= today).length
  const calls = leads.filter((l) => l.status === 'Call Booked').length

  const tabs: { key: View; label: string; n: number }[] = [
    { key: 'mine', label: 'My leads', n: leads.filter((l) => l.owner_id === me).length },
    { key: 'due', label: 'Due now', n: due },
    { key: 'unclaimed', label: 'Up for grabs', n: unclaimed },
    { key: 'all', label: 'All', n: leads.length },
  ]

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Lead Bank</h1>
          <p className="mt-1 text-sm text-muted">
            Claim a lead, log every touch, always set the next follow up. Book the call and it moves to your Pipeline on its own.
          </p>
        </div>
        {!bootLocked && (
          <Button onClick={() => setEditing({ ...emptyLead })}>
            <Plus size={16} /> Add lead
          </Button>
        )}
      </div>
      {bootLocked && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[12px] border border-warn/40 bg-warn-soft px-4 py-3 text-[13px] text-ink">
          <Lock size={16} className="shrink-0 text-warn" />
          <span className="flex-1">
            <b>Locked until you are certified.</b> You can read every lead to research for Boot Camp, but claiming and adding leads opens when you
            pass Boot Camp.
          </span>
          <Link to="/academy" className="font-semibold text-accent hover:underline">Go to Boot Camp</Link>
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="My open leads" value={mineOpen.length} sub={`Max ${TARGETS.maxActiveClaims} at a time`} />
        <Stat label="Due now" value={due} sub="Follow ups today or late" tone={due ? 'danger' : 'good'} />
        <Stat label="Up for grabs" value={unclaimed} sub="Unclaimed, ready to work" tone="accent" />
        <Stat label="Call Booked" value={calls} sub="Team total" tone="good" />
      </div>

      {flash && (
        <div className="mb-3 cursor-pointer rounded-[10px] bg-info-soft px-3 py-2 text-[13px] text-info" onClick={() => setFlash(null)}>
          {flash}
        </div>
      )}

      <div className="mb-3 flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setView(t.key)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
              view === t.key ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink'
            }`}
          >
            {t.label} <span className="ml-1 text-faint">{t.n}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, contact, location, angle…" className="!pl-9" />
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
        <Select value={ttype} onChange={(e) => setTtype(e.target.value)} className="!w-auto min-w-[170px]" title="Which kind of client this lead looks like">
          <option value="">Good fits (hide not a fit)</option>
          {TARGET_TYPES.map((t) => (
            <option key={t.key} value={t.key}>{t.label}</option>
          ))}
          <option value="all">Everything</option>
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
          title={view === 'mine' ? 'You have no leads yet' : view === 'due' ? 'Nothing due. You are caught up.' : 'No leads match'}
          sub={view === 'mine' ? 'Open "Up for grabs", pick the highest fit scores, and claim 10 to start.' : 'Try clearing the search or filters.'}
          action={view === 'mine' ? <Button onClick={() => setView('unclaimed')}>Find leads to claim</Button> : undefined}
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
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Next touch</th>
                <th className="px-4 py-3">Links</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l.id} onClick={() => setEditing(l)} className="cursor-pointer border-t border-border transition-colors hover:bg-surface-2/60">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-ink">{l.name}</div>
                    {l.location && <div className="text-xs text-faint">{l.location}</div>}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    <div>{l.industry ?? '—'}</div>
                    {targetType(l.target_type) && (
                      <div className="mt-1">
                        <Badge tone={targetType(l.target_type)!.tone}>{targetType(l.target_type)!.short}</Badge>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-ink">{l.contact_name ?? '—'}</div>
                    {l.email && <div className="text-xs text-faint">{l.email}</div>}
                  </td>
                  <td className="px-4 py-3"><Stars n={l.fit_score} /></td>
                  <td className="px-4 py-3">
                    <Badge tone={leadBankTone(l.status)} dot>{l.status}</Badge>
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    {l.owner_id ? (
                      <span className={l.owner_id === me ? 'font-semibold text-accent' : 'text-muted'}>
                        {l.owner_id === me ? 'You' : memberName(team, l.owner_id)}
                      </span>
                    ) : OPEN(l.status) && bootLocked ? (
                      <span className="inline-flex items-center gap-1 text-[12px] text-faint"><Lock size={12} /> Locked</span>
                    ) : OPEN(l.status) ? (
                      <Button size="sm" variant="outline" onClick={() => claim(l)}>
                        <Hand size={14} /> Claim
                      </Button>
                    ) : (
                      <span className="text-faint">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[13px]">{OPEN(l.status) ? <FollowUp d={l.next_follow_up} /> : <span className="text-faint">—</span>}</td>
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
        <LeadBankForm
          lead={editing}
          team={team}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
          onChanged={load}
        />
      )}
    </div>
  )
}

const DEFAULT_FIT: Record<string, number> = { brand: 5, owl: 4, srs: 4, other: 2, skip: 1 }
const digits = (x: string | null | undefined) => (x ?? '').replace(/\D/g, '').slice(-10)
const domain = (x: string | null | undefined) =>
  (x ?? '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0]
const norm = (x: string | null | undefined) =>
  (x ?? '').toLowerCase().replace(/\b(llc|inc|co|company|pllc|ltd|the)\b/g, '').replace(/[^a-z0-9]/g, '')

// Is this business already in the Lead Bank? Matches on name, email, phone or website.
async function findDuplicate(f: Partial<LeadBankItem>): Promise<LeadBankItem | null> {
  const { data } = await supabase.from(T('lead_bank')).select('id, name, email, phone, website, owner_id, status')
  const rows = (data as LeadBankItem[]) ?? []
  const n = norm(f.name), e = (f.email ?? '').trim().toLowerCase(), p = digits(f.phone), w = domain(f.website)
  return (
    rows.find(
      (l) =>
        (n.length > 3 && norm(l.name) === n) ||
        (e && (l.email ?? '').trim().toLowerCase() === e) ||
        (p.length === 10 && digits(l.phone) === p) ||
        (w && w.includes('.') && domain(l.website) === w),
    ) ?? null
  )
}

export function LeadBankForm({
  lead,
  team,
  onClose,
  onSaved,
  onChanged,
}: {
  lead: Partial<LeadBankItem>
  team: TeamMember[]
  onClose: () => void
  onSaved: () => void
  onChanged: () => void
}) {
  const { session, profile } = useAuth()
  const me = session?.user.id ?? null
  const isAdmin = profile?.role === 'admin'
  const [f, setF] = useState<Partial<LeadBankItem>>(lead)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !lead.id
  const set = (k: keyof LeadBankItem, v: unknown) => setF((p) => ({ ...p, [k]: v }))
  const mine = f.owner_id === me

  const refresh = async () => {
    if (!lead.id) return
    const { data } = await supabase.from(T('lead_bank')).select('*').eq('id', lead.id).maybeSingle()
    if (data) setF(data as LeadBankItem)
    onChanged()
  }

  const save = async () => {
    if (!f.name?.trim()) return setErr('Lead name is required.')
    if (isNew) {
      const missing = [
        !f.contact_name?.trim() && "the owner's name",
        !f.email?.trim() && !f.phone?.trim() && 'a phone or email',
        !f.location?.trim() && 'city and state (for their time zone)',
        !f.target_type && 'which client they look like',
        !f.angle?.trim() && 'your angle',
      ].filter(Boolean)
      if (missing.length) return setErr(`Still needed: ${missing.join(', ')}.`)
      const dup = await findDuplicate(f)
      if (dup) {
        const who = dup.owner_id ? (dup.owner_id === me ? 'you already own it' : `${memberName(team, dup.owner_id)} owns it`) : 'it is unclaimed, so claim it from Up for grabs'
        return setErr(`${dup.name} is already in the Lead Bank (${dup.status}), and ${who}.`)
      }
    }
    setBusy(true)
    setErr(null)
    const payload: Record<string, unknown> = {
      name: f.name,
      status: f.status || 'New',
      industry: f.industry || null,
      contact_name: f.contact_name || null,
      email: f.email || null,
      phone: f.phone || null,
      website: f.website || null,
      social: f.social || null,
      location: f.location || null,
      fit_score: f.fit_score ? Number(f.fit_score) : isNew ? DEFAULT_FIT[f.target_type ?? ''] ?? null : null,
      target_type: f.target_type || null,
      angle: f.angle || null,
      week_label: f.week_label || null,
      next_follow_up: f.next_follow_up || null,
    }
    if (isNew) {
      // A rep who adds a lead they found owns it.
      payload.owner_id = me
      payload.claimed_at = new Date().toISOString()
      payload.claimed_by = me
      payload.status = 'Claimed'
      payload.next_follow_up = f.next_follow_up || todayISO()
    } else if (isAdmin) {
      payload.owner_id = f.owner_id || null
    }
    const res = isNew
      ? await supabase.from(T('lead_bank')).insert(payload)
      : await supabase.from(T('lead_bank')).update(payload).eq('id', lead.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const release = async () => {
    if (!lead.id) return
    setBusy(true)
    await supabase
      .from(T('lead_bank'))
      .update({ owner_id: null, claimed_at: null, claimed_by: null, status: f.status === 'Claimed' ? 'New' : f.status })
      .eq('id', lead.id)
    setBusy(false)
    onSaved()
  }

  const moveToPipeline = async () => {
    if (!lead.id) return
    setBusy(true)
    setErr(null)
    const { error } = await supabase.from(T('sales_deals')).insert({
      name: f.name,
      client_email: f.email || null,
      stage: 'Contacted',
      notes: f.angle || null,
      owner_id: f.owner_id ?? me,
      lead_bank_id: lead.id,
    })
    if (error) {
      setBusy(false)
      return setErr(error.message)
    }
    await supabase.from(T('lead_bank')).update({ status: 'Moved to Pipeline' }).eq('id', lead.id)
    setBusy(false)
    onSaved()
  }

  const markDead = async () => {
    if (!lead.id) return
    setBusy(true)
    await supabase.from(T('lead_bank')).update({ status: 'Dead', next_follow_up: null }).eq('id', lead.id)
    setBusy(false)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={isNew ? 'Add a lead you found' : f.name || 'Lead'}
      footer={
        <>
          {!isNew && f.status !== 'Dead' && (
            <Button variant="ghost" size="sm" onClick={markDead} disabled={busy} className="mr-auto">
              Mark dead
            </Button>
          )}
          {!isNew && (mine || isAdmin) && f.owner_id && (
            <Button variant="ghost" size="sm" onClick={release} disabled={busy}>
              Release lead
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>Close</Button>
          <Button onClick={save} disabled={busy}>{busy ? 'Saving…' : isNew ? 'Add lead' : 'Save details'}</Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}

      {!isNew && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-[13px]">
          <Badge tone={leadBankTone((f.status ?? 'New') as LeadBankStatus)} dot>{f.status}</Badge>
          <span className="text-muted">
            Owner: <b className="text-ink">{f.owner_id === me ? 'You' : memberName(team, f.owner_id)}</b>
          </span>
          <span className="text-muted">· {f.touch_count ?? 0} touches</span>
          {f.next_follow_up && <span className="text-muted">· next touch {shortDate(f.next_follow_up + 'T12:00:00')}</span>}
        </div>
      )}

      {!isNew && targetType(f.target_type) && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[13px]">
          <Badge tone={targetType(f.target_type)!.tone}>{targetType(f.target_type)!.label}</Badge>
          <span className="text-muted">{f.fit_note || targetType(f.target_type)!.hint}</span>
        </div>
      )}

      {!isNew && f.angle && (
        <div className="mb-4 flex gap-3 rounded-[12px] border border-warn/30 bg-warn-soft px-4 py-3">
          <Lightbulb size={18} className="mt-0.5 shrink-0 text-warn" />
          <div className="text-[13px] text-ink">
            <div className="mb-0.5 font-semibold">Your angle (use this in your first line)</div>
            <div className="whitespace-pre-wrap text-muted">{f.angle}</div>
            <Link to="/scripts" className="mt-1 inline-block text-[12px] font-semibold text-accent hover:underline">
              Open outreach scripts →
            </Link>
          </div>
        </div>
      )}

      {!isNew && f.status !== 'Dead' && (
        <div className="mb-5">
          <ActivityLog lead={f} onChanged={refresh} />
        </div>
      )}

      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-faint">Details</div>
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
        <Field label="Looks like" hint="Which of our model clients this lead is most like">
          <Select value={f.target_type ?? ''} onChange={(e) => set('target_type', e.target.value)}>
            <option value="">Not sure yet</option>
            {TARGET_TYPES.map((t) => (
              <option key={t.key} value={t.key}>{t.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Fit score (1 to 5)" hint="5 = like Bank on Brooke. Use the Ideal Client checklist.">
          <Select value={f.fit_score ?? ''} onChange={(e) => set('fit_score', e.target.value)}>
            <option value="">—</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </Select>
        </Field>
        <Field label="Owner name" hint="The person who decides. Find it on their About or Team page.">
          <Input value={f.contact_name ?? ''} onChange={(e) => set('contact_name', e.target.value)} />
        </Field>
        <Field label="City, State" hint="Needed for their time zone">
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
        <Field label="Next follow up">
          <Input type="date" value={f.next_follow_up ?? ''} onChange={(e) => set('next_follow_up', e.target.value)} />
        </Field>
        {isAdmin && (
          <Field label="Owner (admin only)">
            <Select value={f.owner_id ?? ''} onChange={(e) => set('owner_id', e.target.value || null)}>
              <option value="">Unclaimed</option>
              {team.map((t) => (
                <option key={t.id} value={t.id}>{t.name || t.email}</option>
              ))}
            </Select>
          </Field>
        )}
      </div>
      <div className="mt-4">
        <Field label="Why they fit / angle" hint="One specific, true observation about their business. This becomes your opening line.">
          <Textarea rows={3} value={f.angle ?? ''} onChange={(e) => set('angle', e.target.value)} />
        </Field>
      </div>

      {!isNew && (
        <div className="mt-3 flex items-center justify-between text-xs text-faint">
          <span>{f.week_label ?? ''}</span>
          <span>Added {shortDate(f.added_at ?? f.created_at)}</span>
        </div>
      )}

      {!isNew && f.status !== 'Moved to Pipeline' && f.status !== 'Dead' && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-[10px] border border-good/40 bg-good-soft px-4 py-3">
          <div className="text-[13px] text-ink">
            <b>Real conversation happening?</b> Move it to your Pipeline. (Logging "Booked discovery call" does this for you.)
          </div>
          <Button variant="outline" size="sm" onClick={moveToPipeline} disabled={busy}>
            Move to Pipeline
          </Button>
        </div>
      )}
      {f.status === 'Moved to Pipeline' && (
        <div className="mt-5 rounded-[10px] bg-good-soft px-4 py-3 text-[13px] text-good">In the Sales Pipeline. Work it from there.</div>
      )}
    </Modal>
  )
}
