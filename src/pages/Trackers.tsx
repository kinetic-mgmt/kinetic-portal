import { useEffect, useMemo, useState } from 'react'
import { Plus, ListChecks } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { TRACKERS, type TrackerItem } from '../lib/types'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'

const STATUSES = ['To Do', 'Not started', 'In Progress', 'Working on it', 'Waiting on Brooke', 'Waiting on Web', 'Stuck', 'Done']

const tone = (s: string | null): 'neutral' | 'good' | 'warn' | 'danger' | 'accent' => {
  switch (s) {
    case 'Done':
      return 'good'
    case 'In Progress':
    case 'Working on it':
      return 'accent'
    case 'Waiting on Brooke':
    case 'Waiting on Web':
      return 'warn'
    case 'Stuck':
      return 'danger'
    default:
      return 'neutral'
  }
}

export function Trackers() {
  const [items, setItems] = useState<TrackerItem[]>([])
  const [loading, setLoading] = useState(true)
  const [tracker, setTracker] = useState<string>(TRACKERS[0].key)
  const [editing, setEditing] = useState<Partial<TrackerItem> | null>(null)

  const load = () =>
    supabase
      .from('tracker_items')
      .select('*')
      .order('sort_order', { ascending: true, nullsFirst: false })
      .then(({ data }) => {
        setItems((data as TrackerItem[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
  }, [])

  const shown = useMemo(() => items.filter((i) => i.tracker === tracker), [items, tracker])
  const phases = useMemo(() => {
    const seen: string[] = []
    for (const i of shown) {
      const p = i.phase ?? 'Other'
      if (!seen.includes(p)) seen.push(p)
    }
    return seen
  }, [shown])

  const setStatus = async (id: string, status: string) => {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, status } : x)))
    const { error } = await supabase.from('tracker_items').update({ status }).eq('id', id)
    if (error) load()
  }

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const done = shown.filter((i) => i.status === 'Done').length
  const pct = shown.length ? Math.round((done / shown.length) * 100) : 0

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Trackers</h1>
          <p className="mt-1 text-sm text-muted">Phased project checklists.</p>
        </div>
        <Button onClick={() => setEditing({ tracker, sort_order: shown.length + 1 })}>
          <Plus size={16} /> New item
        </Button>
      </div>

      <div className="mb-5 flex flex-wrap gap-1 rounded-[10px] border border-border bg-surface-2 p-1 w-fit">
        {TRACKERS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTracker(t.key)}
            className={`rounded-lg px-4 py-1.5 text-[13px] font-semibold transition-colors ${
              tracker === t.key ? 'bg-surface text-ink shadow-[var(--shadow-sm)]' : 'text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mb-5 grid grid-cols-3 gap-4">
        <Stat label="Items" value={shown.length} sub="In this tracker" />
        <Stat label="Done" value={done} sub="Completed" tone="good" />
        <Stat label="Progress" value={`${pct}%`} sub="Complete" tone="accent" />
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<ListChecks size={28} />}
          title="No items yet"
          sub="Add the first task to this tracker."
          action={<Button onClick={() => setEditing({ tracker, sort_order: 1 })}><Plus size={16} /> New item</Button>}
        />
      ) : (
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pb-2">
          {phases.map((phase) => (
            <div key={phase}>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-faint">{phase}</div>
              <div className="space-y-2">
                {shown.filter((i) => (i.phase ?? 'Other') === phase).map((i) => (
                  <div key={i.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 shadow-[var(--shadow-sm)]">
                    <button onClick={() => setEditing(i)} className="min-w-0 flex-1 text-left">
                      <div className="text-sm font-medium text-ink">{i.name}</div>
                      {i.details && <div className="mt-0.5 truncate text-xs text-muted">{i.details}</div>}
                    </button>
                    {i.owner && <Badge tone="neutral">{i.owner}</Badge>}
                    <select
                      value={i.status ?? ''}
                      onChange={(e) => setStatus(i.id, e.target.value)}
                      className="rounded-[8px] border border-border bg-surface-2 px-2 h-8 text-[12px] text-ink outline-none focus:border-accent"
                    >
                      <option value="">—</option>
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <span className="w-2.5">
                      <span className={`block h-2.5 w-2.5 rounded-full ${
                        tone(i.status) === 'good' ? 'bg-good' : tone(i.status) === 'accent' ? 'bg-accent' : tone(i.status) === 'warn' ? 'bg-warn' : tone(i.status) === 'danger' ? 'bg-danger' : 'bg-faint'
                      }`} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <ItemForm item={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}

function ItemForm({
  item,
  onClose,
  onSaved,
}: {
  item: Partial<TrackerItem>
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<TrackerItem>>(item)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !item.id
  const set = (k: keyof TrackerItem, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.name?.trim()) return setErr('Name is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      tracker: f.tracker,
      name: f.name,
      phase: f.phase || null,
      status: f.status || null,
      owner: f.owner || null,
      details: f.details || null,
      sort_order: f.sort_order ? Number(f.sort_order) : null,
    }
    const res = isNew
      ? await supabase.from('tracker_items').insert(payload)
      : await supabase.from('tracker_items').update(payload).eq('id', item.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const del = async () => {
    if (!item.id || !confirm('Delete this item?')) return
    setBusy(true)
    const { error } = await supabase.from('tracker_items').delete().eq('id', item.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'New item' : f.name || 'Item'}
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
      <div className="grid gap-4">
        <Field label="Task">
          <Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phase">
            <Input value={f.phase ?? ''} onChange={(e) => set('phase', e.target.value)} placeholder="Phase 1 — …" />
          </Field>
          <Field label="Status">
            <Select value={f.status ?? ''} onChange={(e) => set('status', e.target.value)}>
              <option value="">—</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label="Owner">
            <Input value={f.owner ?? ''} onChange={(e) => set('owner', e.target.value)} placeholder="Kinetic, Brooke, Web dev…" />
          </Field>
          <Field label="Order">
            <Input type="number" value={f.sort_order ?? ''} onChange={(e) => set('sort_order', e.target.value)} />
          </Field>
        </div>
        <Field label="Details">
          <Textarea rows={4} value={f.details ?? ''} onChange={(e) => set('details', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
