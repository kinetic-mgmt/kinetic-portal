import { useEffect, useState } from 'react'
import { Plus, Clapperboard, Paperclip, Film, Upload } from 'lucide-react'
import { supabase } from '../lib/supabase'
import {
  CONTENT_STATUSES,
  CONTENT_BRANDS,
  CONTENT_PLATFORMS,
  type ContentItem,
  type ContentStatus,
} from '../lib/types'
import { shortDate } from '../lib/format'
import { contentStatusTone } from '../lib/stages'
import { uploadToMedia, openMediaFile } from '../lib/storage'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'

const emptyItem: Partial<ContentItem> = { title: '', status: 'Not Started', platforms: [] }

export function ContentProduction() {
  const [items, setItems] = useState<ContentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [brand, setBrand] = useState<string>('')
  const [editing, setEditing] = useState<Partial<ContentItem> | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStatus, setOverStatus] = useState<ContentStatus | null>(null)

  const load = () =>
    supabase
      .from('content_items')
      .select('*')
      .order('due_by', { ascending: true, nullsFirst: false })
      .then(({ data }) => {
        setItems((data as ContentItem[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
  }, [])

  const moveTo = async (id: string, status: ContentStatus) => {
    const it = items.find((x) => x.id === id)
    if (!it || it.status === status) return
    const is_done = status === 'Done'
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, status, is_done } : x)))
    const { error } = await supabase.from('content_items').update({ status, is_done }).eq('id', id)
    if (error) load()
  }

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const shown = brand ? items.filter((i) => i.brand === brand) : items
  const inFlight = shown.filter((i) => i.status !== 'Done').length
  const uploaded = shown.filter((i) => i.status === 'Uploaded').length
  const stuck = shown.filter((i) => i.status === 'Stuck' || i.status === 'refilm').length

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Content Production</h1>
          <p className="mt-1 text-sm text-muted">
            Reels and videos in production. Attach the script card, upload the clip, and drag through to posted.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={brand} onChange={(e) => setBrand(e.target.value)} className="!w-auto min-w-[170px]">
            <option value="">All brands</option>
            {CONTENT_BRANDS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </Select>
          <Button onClick={() => setEditing({ ...emptyItem, brand: brand || undefined })}>
            <Plus size={16} /> New
          </Button>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="In Production" value={inFlight} sub="Not yet posted" />
        <Stat label="Uploaded" value={uploaded} sub="Clip in, ready to schedule" tone="info" />
        <Stat label="Needs Attention" value={stuck} sub="Stuck or refilm" tone="danger" />
        <Stat label="Total" value={shown.length} sub={brand || 'All brands'} />
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<Clapperboard size={28} />}
          title="Nothing in production"
          sub="Add a reel or video to start the pipeline."
          action={<Button onClick={() => setEditing({ ...emptyItem, brand: brand || undefined })}><Plus size={16} /> New</Button>}
        />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[repeat(7,minmax(185px,1fr))] gap-3 overflow-x-auto pb-2">
          {CONTENT_STATUSES.map((status) => {
            const col = shown.filter((i) => i.status === status)
            return (
              <div
                key={status}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOverStatus(status)
                }}
                onDragLeave={() => setOverStatus((s) => (s === status ? null : s))}
                onDrop={() => {
                  if (dragId) moveTo(dragId, status)
                  setDragId(null)
                  setOverStatus(null)
                }}
                className={`flex min-h-0 flex-col rounded-xl border bg-surface-2/40 transition-colors ${
                  overStatus === status ? 'border-accent bg-accent-soft/40' : 'border-border'
                }`}
              >
                <div className="flex items-center gap-2 px-3 py-3">
                  <span className="text-[13px] font-semibold text-ink">{status}</span>
                  <span className="text-xs text-faint">{col.length}</span>
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                  {col.map((i) => (
                    <button
                      key={i.id}
                      draggable
                      onDragStart={() => setDragId(i.id)}
                      onDragEnd={() => setDragId(null)}
                      onClick={() => setEditing(i)}
                      className={`cursor-grab rounded-lg border border-border bg-surface p-3 text-left shadow-[var(--shadow-sm)] transition-all hover:border-accent/50 active:cursor-grabbing ${
                        dragId === i.id ? 'opacity-40' : ''
                      }`}
                    >
                      <div className="mb-1.5 text-sm font-semibold text-ink">{i.title}</div>
                      {i.brand && <div className="mb-1.5 text-[11px] font-medium text-faint">{i.brand}</div>}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {i.due_by && <span className="text-[11px] text-muted">{shortDate(i.due_by)}</span>}
                        {i.script_card_url && <Paperclip size={12} className="text-faint" />}
                        {i.clip_url && <Film size={12} className="text-info" />}
                      </div>
                      {i.platforms && i.platforms.length > 0 && (
                        <div className="mt-1.5 text-[11px] text-muted">{i.platforms.join(' · ')}</div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {editing && (
        <ContentForm item={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}

function ContentForm({
  item,
  onClose,
  onSaved,
}: {
  item: Partial<ContentItem>
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<ContentItem>>(item)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState<'script' | 'clip' | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !item.id
  const set = (k: keyof ContentItem, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const togglePlatform = (p: string) => {
    const cur = f.platforms ?? []
    set('platforms', cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p])
  }

  const doUpload = async (which: 'script' | 'clip', file: File | undefined) => {
    if (!file) return
    setUploading(which)
    setErr(null)
    try {
      const path = await uploadToMedia(file, which === 'script' ? 'script-cards' : 'clips')
      set(which === 'script' ? 'script_card_url' : 'clip_url', path)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed')
    }
    setUploading(null)
  }

  const save = async () => {
    if (!f.title?.trim()) return setErr('Title is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      title: f.title,
      brand: f.brand || null,
      status: f.status || 'Not Started',
      is_done: (f.status || 'Not Started') === 'Done',
      who_films_it: f.who_films_it || null,
      due_by: f.due_by || null,
      priority: f.priority || null,
      script_card_url: f.script_card_url || null,
      clip_url: f.clip_url || null,
      post_date: f.post_date || null,
      post_time: f.post_time || null,
      platforms: f.platforms && f.platforms.length ? f.platforms : null,
      notes: f.notes || null,
      posted_link: f.posted_link || null,
    }
    const res = isNew
      ? await supabase.from('content_items').insert(payload)
      : await supabase.from('content_items').update(payload).eq('id', item.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const del = async () => {
    if (!item.id || !confirm('Delete this item?')) return
    setBusy(true)
    const { error } = await supabase.from('content_items').delete().eq('id', item.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={isNew ? 'New content' : f.title || 'Content'}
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
          <Input value={f.title ?? ''} onChange={(e) => set('title', e.target.value)} placeholder="Aug W1 · Reel · …" />
        </Field>
        <Field label="Brand">
          <Select value={f.brand ?? ''} onChange={(e) => set('brand', e.target.value)}>
            <option value="">—</option>
            {CONTENT_BRANDS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={f.status ?? 'Not Started'} onChange={(e) => set('status', e.target.value as ContentStatus)}>
            {CONTENT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Who films it">
          <Input value={f.who_films_it ?? ''} onChange={(e) => set('who_films_it', e.target.value)} placeholder="D'Shea, Brooke…" />
        </Field>
        <Field label="Due by">
          <Input type="date" value={f.due_by ?? ''} onChange={(e) => set('due_by', e.target.value)} />
        </Field>
        <Field label="Post date">
          <Input type="date" value={f.post_date ?? ''} onChange={(e) => set('post_date', e.target.value)} />
        </Field>
        <Field label="Post time">
          <Input type="time" value={f.post_time ?? ''} onChange={(e) => set('post_time', e.target.value)} />
        </Field>
        <Field label="Posted link">
          <Input value={f.posted_link ?? ''} onChange={(e) => set('posted_link', e.target.value)} placeholder="https://…" />
        </Field>
      </div>

      <div className="mt-4">
        <span className="mb-1.5 block text-[13px] font-medium text-muted">Platforms</span>
        <div className="flex flex-wrap gap-2">
          {CONTENT_PLATFORMS.map((p) => {
            const on = (f.platforms ?? []).includes(p)
            return (
              <button
                key={p}
                type="button"
                onClick={() => togglePlatform(p)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  on ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-muted hover:text-ink'
                }`}
              >
                {p}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <FileSlot
          label="Script card"
          path={f.script_card_url ?? null}
          uploading={uploading === 'script'}
          onPick={(file) => doUpload('script', file)}
        />
        <FileSlot
          label="Clip"
          path={f.clip_url ?? null}
          uploading={uploading === 'clip'}
          onPick={(file) => doUpload('clip', file)}
        />
      </div>

      <div className="mt-4">
        <Field label="Notes">
          <Textarea rows={3} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}

function FileSlot({
  label,
  path,
  uploading,
  onPick,
}: {
  label: string
  path: string | null
  uploading: boolean
  onPick: (file: File | undefined) => void
}) {
  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-muted">{label}</span>
      <div className="flex items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-border bg-surface-2 px-3 h-10 text-[13px] text-ink hover:bg-surface">
          {uploading ? <Spinner className="h-4 w-4" /> : <Upload size={15} />}
          {uploading ? 'Uploading…' : path ? 'Replace' : 'Upload'}
          <input
            type="file"
            className="hidden"
            onChange={(e) => onPick(e.target.files?.[0])}
          />
        </label>
        {path && (
          <button
            type="button"
            onClick={() => openMediaFile(path)}
            className="text-[13px] font-medium text-accent hover:underline"
          >
            View
          </button>
        )}
        {!path && !uploading && <span className="text-xs text-faint">None</span>}
      </div>
    </div>
  )
}
