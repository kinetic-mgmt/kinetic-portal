import { useEffect, useState } from 'react'
import { Plus, Newspaper } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { MEDIA_PITCH_STATUSES, type MediaPitch, type MediaPitchStatus } from '../lib/types'
import { shortDate, relDays } from '../lib/format'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'

const emptyPitch: Partial<MediaPitch> = { title: '', status: 'Working on it' }

const tone = (s: MediaPitchStatus | null): 'neutral' | 'good' | 'warn' | 'danger' | 'accent' => {
  switch (s) {
    case 'Done':
      return 'good'
    case 'Awaiting Brooke':
      return 'warn'
    case 'Stuck':
      return 'danger'
    default:
      return 'accent'
  }
}

export function MediaPitches() {
  const [rows, setRows] = useState<MediaPitch[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<MediaPitch> | null>(null)

  const load = () =>
    supabase
      .from('media_pitches')
      .select('*')
      .order('deadline', { ascending: true, nullsFirst: false })
      .then(({ data }) => {
        setRows((data as MediaPitch[]) ?? [])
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

  const open = rows.filter((r) => r.status !== 'Done').length
  const awaiting = rows.filter((r) => r.status === 'Awaiting Brooke').length
  const dueSoon = rows.filter((r) => {
    if (r.status === 'Done') return false
    const d = relDays(r.deadline)
    return d != null && d <= 2
  }).length

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Media Pitches</h1>
          <p className="mt-1 text-sm text-muted">
            Reporter requests from Qwoted and Connectively. Draft as Brooke's rep and submit before the deadline.
          </p>
        </div>
        <Button onClick={() => setEditing({ ...emptyPitch })}>
          <Plus size={16} /> New pitch
        </Button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Open" value={open} sub="Not yet done" />
        <Stat label="Awaiting Brooke" value={awaiting} sub="Needs her input" tone="warn" />
        <Stat label="Due Soon" value={dueSoon} sub="Within 2 days" tone="accent" />
        <Stat label="Total" value={rows.length} sub="All pitches" />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Newspaper size={28} />}
          title="No pitches yet"
          sub="Add a reporter request to track it."
          action={<Button onClick={() => setEditing({ ...emptyPitch })}><Plus size={16} /> New pitch</Button>}
        />
      ) : (
        <div className="min-h-0 flex-1 overflow-auto rounded-[var(--radius-xl)] border border-border">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wider text-faint">
              <tr>
                <th className="px-4 py-3">Pitch</th>
                <th className="px-4 py-3">Outlet</th>
                <th className="px-4 py-3">Platform</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const d = relDays(r.deadline)
                const due = r.status !== 'Done' && d != null && d <= 2
                return (
                  <tr
                    key={r.id}
                    onClick={() => setEditing(r)}
                    className="cursor-pointer border-t border-border transition-colors hover:bg-surface-2/60"
                  >
                    <td className="px-4 py-3 font-semibold text-ink">{r.title}</td>
                    <td className="px-4 py-3 text-muted">{r.outlet ?? '—'}</td>
                    <td className="px-4 py-3 text-muted">{r.platform ?? '—'}</td>
                    <td className={`px-4 py-3 ${due ? 'font-medium text-warn' : 'text-muted'}`}>{r.deadline ? shortDate(r.deadline) : '—'}</td>
                    <td className="px-4 py-3 text-muted">{r.pitch_type ?? '—'}</td>
                    <td className="px-4 py-3"><Badge tone={tone(r.status)} dot>{r.status ?? '—'}</Badge></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <PitchForm row={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}

function PitchForm({
  row,
  onClose,
  onSaved,
}: {
  row: Partial<MediaPitch>
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<MediaPitch>>(row)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !row.id
  const set = (k: keyof MediaPitch, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.title?.trim()) return setErr('Title is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      title: f.title,
      status: f.status || 'Working on it',
      outlet: f.outlet || null,
      platform: f.platform || null,
      deadline: f.deadline || null,
      pitch_type: f.pitch_type || null,
      notes: f.notes || null,
    }
    const res = isNew
      ? await supabase.from('media_pitches').insert(payload)
      : await supabase.from('media_pitches').update(payload).eq('id', row.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const del = async () => {
    if (!row.id || !confirm('Delete this pitch?')) return
    setBusy(true)
    const { error } = await supabase.from('media_pitches').delete().eq('id', row.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'New pitch' : f.title || 'Pitch'}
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
        <Field label="Pitch / topic">
          <Input value={f.title ?? ''} onChange={(e) => set('title', e.target.value)} />
        </Field>
        <Field label="Status">
          <Select value={f.status ?? 'Working on it'} onChange={(e) => set('status', e.target.value as MediaPitchStatus)}>
            {MEDIA_PITCH_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Outlet">
          <Input value={f.outlet ?? ''} onChange={(e) => set('outlet', e.target.value)} placeholder="US News & World Report" />
        </Field>
        <Field label="Platform">
          <Select value={f.platform ?? ''} onChange={(e) => set('platform', e.target.value)}>
            <option value="">—</option>
            <option value="Qwoted">Qwoted</option>
            <option value="Connectively">Connectively</option>
          </Select>
        </Field>
        <Field label="Deadline">
          <Input type="date" value={f.deadline ?? ''} onChange={(e) => set('deadline', e.target.value)} />
        </Field>
        <Field label="Type">
          <Select value={f.pitch_type ?? ''} onChange={(e) => set('pitch_type', e.target.value)}>
            <option value="">—</option>
            <option value="Free">Free</option>
            <option value="Uses credit">Uses credit</option>
          </Select>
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
