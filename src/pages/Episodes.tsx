import { useEffect, useState } from 'react'
import { Plus, Radio, Users, ExternalLink } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { SHOWS, statusesForShow, type Episode, type Show } from '../lib/types'
import { shortDate } from '../lib/format'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'

const PAST_STATUSES = ['Repurposed', 'Cancelled', 'Published']

const statusTone = (s: string | null): 'neutral' | 'good' | 'warn' | 'danger' | 'info' | 'accent' => {
  switch (s) {
    case 'Live':
    case 'Published':
      return 'good'
    case 'Promo Built':
    case 'Editing':
    case 'Scheduled to Post':
      return 'warn'
    case 'Confirmed':
    case 'Guest Confirmed':
    case 'Scheduled':
    case 'Recorded':
      return 'accent'
    case 'Cancelled':
      return 'danger'
    case 'Repurposed':
      return 'info'
    default:
      return 'neutral'
  }
}

export function Episodes() {
  const [eps, setEps] = useState<Episode[]>([])
  const [loading, setLoading] = useState(true)
  const [show, setShow] = useState<Show>('BIAM')
  const [editing, setEditing] = useState<Partial<Episode> | null>(null)

  const load = () =>
    supabase
      .from('episodes')
      .select('*')
      .order('air_date', { ascending: false, nullsFirst: false })
      .then(({ data }) => {
        setEps((data as Episode[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
  }, [])

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const shown = eps.filter((e) => e.show === show)
  const active = shown.filter((e) => !PAST_STATUSES.includes(e.status ?? ''))
  const past = shown.filter((e) => PAST_STATUSES.includes(e.status ?? ''))
  const dateOf = (e: Episode) => e.air_date || e.record_date

  const card = (e: Episode) => (
    <button
      key={e.id}
      onClick={() => setEditing(e)}
      className="rounded-xl border border-border bg-surface p-4 text-left shadow-[var(--shadow-sm)] transition-all hover:border-accent/50"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="text-sm font-semibold text-ink">{e.title}</div>
        <Badge tone={statusTone(e.status)} dot>{e.status ?? '—'}</Badge>
      </div>
      {e.guest && (
        <div className="mb-1 flex items-center gap-1.5 text-[13px] text-muted">
          <Users size={13} /> {e.guest}
          {e.guest_org ? ` · ${e.guest_org}` : ''}
        </div>
      )}
      <div className="flex items-center justify-between gap-2 text-[11px] text-faint">
        <span>{dateOf(e) ? shortDate(dateOf(e)) : 'unscheduled'}</span>
        {e.total_viewers != null && <span>{e.total_viewers.toLocaleString()} views</span>}
      </div>
    </button>
  )

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Shows &amp; Episodes</h1>
          <p className="mt-1 text-sm text-muted">
            Episode production for both shows. One card per episode: guest, run of show, status through to published.
          </p>
        </div>
        <Button onClick={() => setEditing({ show, status: show === 'BIAM' ? 'Booking' : 'Idea' })}>
          <Plus size={16} /> New episode
        </Button>
      </div>

      <div className="mb-5 flex gap-1 rounded-[10px] border border-border bg-surface-2 p-1 w-fit">
        {SHOWS.map((s) => (
          <button
            key={s}
            onClick={() => setShow(s)}
            className={`rounded-lg px-4 py-1.5 text-[13px] font-semibold transition-colors ${
              show === s ? 'bg-surface text-ink shadow-[var(--shadow-sm)]' : 'text-muted hover:text-ink'
            }`}
          >
            {s === 'BIAM' ? 'Broke Is a Mindset' : 'Your Move'}
          </button>
        ))}
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Active" value={active.length} sub="In production" />
        <Stat label="Published" value={past.length} sub="Aired / posted" tone="good" />
        <Stat
          label="Total Views"
          value={shown.reduce((s, e) => s + (e.total_viewers ?? 0), 0).toLocaleString()}
          sub="Across episodes"
          tone="accent"
        />
        <Stat label="Episodes" value={shown.length} sub={show === 'BIAM' ? 'Broke Is a Mindset' : 'Your Move'} />
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<Radio size={28} />}
          title="No episodes yet"
          sub="Add an episode to start production."
          action={<Button onClick={() => setEditing({ show, status: show === 'BIAM' ? 'Booking' : 'Idea' })}><Plus size={16} /> New episode</Button>}
        />
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto pb-2">
          {active.length > 0 && (
            <>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-faint">Active</div>
              <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{active.map(card)}</div>
            </>
          )}
          {past.length > 0 && (
            <>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-faint">Past</div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{past.map(card)}</div>
            </>
          )}
        </div>
      )}

      {editing && (
        <EpisodeForm ep={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}

function EpisodeForm({
  ep,
  onClose,
  onSaved,
}: {
  ep: Partial<Episode>
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<Episode>>(ep)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !ep.id
  const isBIAM = (f.show ?? 'BIAM') === 'BIAM'
  const set = (k: keyof Episode, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.title?.trim()) return setErr('Title is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      show: f.show ?? 'BIAM',
      title: f.title,
      guest: f.guest || null,
      guest_org: f.guest_org || null,
      guest_role: f.guest_role || null,
      guest_email: f.guest_email || null,
      guest_ig: f.guest_ig || null,
      guest_state: f.guest_state || null,
      status: f.status || null,
      air_date: f.air_date || null,
      record_date: f.record_date || null,
      publish_date: f.publish_date || null,
      topic_hook: f.topic_hook || null,
      pre_show_copy: f.pre_show_copy || null,
      post_show_copy: f.post_show_copy || null,
      calendly_link: f.calendly_link || null,
      recording_link: f.recording_link || null,
      edited_cuts_link: f.edited_cuts_link || null,
      posting_status: f.posting_status || null,
      total_viewers: f.total_viewers ? Number(f.total_viewers) : null,
      notes: f.notes || null,
    }
    const res = isNew
      ? await supabase.from('episodes').insert(payload)
      : await supabase.from('episodes').update(payload).eq('id', ep.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const del = async () => {
    if (!ep.id || !confirm('Delete this episode?')) return
    setBusy(true)
    const { error } = await supabase.from('episodes').delete().eq('id', ep.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={isNew ? 'New episode' : f.title || 'Episode'}
      footer={
        <>
          {!isNew && (
            <Button variant="danger" size="sm" onClick={del} disabled={busy} className="mr-auto">Delete</Button>
          )}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={busy}>{busy ? 'Saving…' : isNew ? 'Add' : 'Save'}</Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title">
          <Input value={f.title ?? ''} onChange={(e) => set('title', e.target.value)} placeholder="Ep 3 · …" />
        </Field>
        <Field label="Show">
          <Select value={f.show ?? 'BIAM'} onChange={(e) => set('show', e.target.value as Show)}>
            {SHOWS.map((s) => (
              <option key={s} value={s}>{s === 'BIAM' ? 'Broke Is a Mindset' : 'Your Move'}</option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={f.status ?? ''} onChange={(e) => set('status', e.target.value)}>
            <option value="">—</option>
            {statusesForShow((f.show ?? 'BIAM') as Show).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label={isBIAM ? 'Air date' : 'Record date'}>
          <Input
            type="date"
            value={(isBIAM ? f.air_date : f.record_date)?.slice(0, 10) ?? ''}
            onChange={(e) => set(isBIAM ? 'air_date' : 'record_date', e.target.value || null)}
          />
        </Field>
        <Field label="Guest">
          <Input value={f.guest ?? ''} onChange={(e) => set('guest', e.target.value)} />
        </Field>
        <Field label={isBIAM ? 'Guest org' : 'Guest role + company'}>
          <Input value={(isBIAM ? f.guest_org : f.guest_role) ?? ''} onChange={(e) => set(isBIAM ? 'guest_org' : 'guest_role', e.target.value)} />
        </Field>
        <Field label="Guest email">
          <Input value={f.guest_email ?? ''} onChange={(e) => set('guest_email', e.target.value)} />
        </Field>
        {isBIAM ? (
          <Field label="Guest IG">
            <Input value={f.guest_ig ?? ''} onChange={(e) => set('guest_ig', e.target.value)} />
          </Field>
        ) : (
          <Field label="Guest state">
            <Input value={f.guest_state ?? ''} onChange={(e) => set('guest_state', e.target.value)} placeholder="Oklahoma" />
          </Field>
        )}
        <Field label="Calendly link">
          <Input value={f.calendly_link ?? ''} onChange={(e) => set('calendly_link', e.target.value)} />
        </Field>
        {isBIAM ? (
          <Field label="Total viewers">
            <Input type="number" value={f.total_viewers ?? ''} onChange={(e) => set('total_viewers', e.target.value)} />
          </Field>
        ) : (
          <Field label="Publish date">
            <Input type="date" value={f.publish_date ?? ''} onChange={(e) => set('publish_date', e.target.value)} />
          </Field>
        )}
      </div>

      {!isBIAM && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Recording link">
            <Input value={f.recording_link ?? ''} onChange={(e) => set('recording_link', e.target.value)} placeholder="StreamYard raw" />
          </Field>
          <Field label="Edited cuts link">
            <Input value={f.edited_cuts_link ?? ''} onChange={(e) => set('edited_cuts_link', e.target.value)} />
          </Field>
        </div>
      )}

      <div className="mt-4 grid gap-4">
        {isBIAM && (
          <Field label="Topic / hook">
            <Textarea rows={2} value={f.topic_hook ?? ''} onChange={(e) => set('topic_hook', e.target.value)} />
          </Field>
        )}
        <Field label="Notes">
          <Textarea rows={3} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>

      {(f.calendly_link || f.recording_link || f.edited_cuts_link) && (
        <div className="mt-4 flex flex-wrap gap-3 text-[13px]">
          {f.calendly_link && <a href={f.calendly_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline"><ExternalLink size={13} /> Calendly</a>}
          {f.recording_link && <a href={f.recording_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline"><ExternalLink size={13} /> Recording</a>}
          {f.edited_cuts_link && <a href={f.edited_cuts_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline"><ExternalLink size={13} /> Edited cuts</a>}
        </div>
      )}
    </Modal>
  )
}
