import { useEffect, useState } from 'react'
import { Plus, Clapperboard } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { PROMO_REEL_STATUSES, type PromoReel, type PromoReelStatus, type Episode } from '../lib/types'
import { shortDate } from '../lib/format'
import { uploadToMedia } from '../lib/storage'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, EmptyState, Stat } from '../components/ui'
import { FileSlot } from '../components/FileSlot'

const emptyReel: Partial<PromoReel> = { title: '', status: 'Not Started' }

export function PromoReels() {
  const [reels, setReels] = useState<PromoReel[]>([])
  const [episodes, setEpisodes] = useState<Episode[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<PromoReel> | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStatus, setOverStatus] = useState<PromoReelStatus | null>(null)

  const load = async () => {
    const [{ data: r }, { data: e }] = await Promise.all([
      supabase.from('promo_reels').select('*').order('due_by', { ascending: true, nullsFirst: false }),
      supabase.from('episodes').select('id, title, show').order('air_date', { ascending: false, nullsFirst: false }),
    ])
    setReels((r as PromoReel[]) ?? [])
    setEpisodes((e as Episode[]) ?? [])
    setLoading(false)
  }
  useEffect(() => {
    load()
  }, [])

  const epTitle = (id: string | null) => episodes.find((e) => e.id === id)?.title ?? null

  const moveTo = async (id: string, status: PromoReelStatus) => {
    const r = reels.find((x) => x.id === id)
    if (!r || r.status === status) return
    setReels((prev) => prev.map((x) => (x.id === id ? { ...x, status } : x)))
    const { error } = await supabase.from('promo_reels').update({ status }).eq('id', id)
    if (error) load()
  }

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const inApproval = reels.filter((r) => r.status === 'In Approval').length
  const stuck = reels.filter((r) => r.status === 'Stuck').length
  const done = reels.filter((r) => r.status === 'Done').length

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Promo Reels</h1>
          <p className="mt-1 text-sm text-muted">
            Promo clips tied to show episodes. Draft the script, film, approve, and post.
          </p>
        </div>
        <Button onClick={() => setEditing({ ...emptyReel })}>
          <Plus size={16} /> New reel
        </Button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="In Approval" value={inApproval} sub="Waiting on sign-off" tone="warn" />
        <Stat label="Stuck" value={stuck} sub="Blocked" tone="danger" />
        <Stat label="Done" value={done} sub="Posted" tone="good" />
        <Stat label="Total" value={reels.length} sub="All reels" />
      </div>

      {reels.length === 0 ? (
        <EmptyState
          icon={<Clapperboard size={28} />}
          title="No promo reels yet"
          sub="Add a reel and link it to an episode."
          action={<Button onClick={() => setEditing({ ...emptyReel })}><Plus size={16} /> New reel</Button>}
        />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[repeat(6,minmax(195px,1fr))] gap-3 overflow-x-auto pb-2">
          {PROMO_REEL_STATUSES.map((status) => {
            const col = reels.filter((r) => r.status === status)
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
                  {col.map((r) => (
                    <button
                      key={r.id}
                      draggable
                      onDragStart={() => setDragId(r.id)}
                      onDragEnd={() => setDragId(null)}
                      onClick={() => setEditing(r)}
                      className={`cursor-grab rounded-lg border border-border bg-surface p-3 text-left shadow-[var(--shadow-sm)] transition-all hover:border-accent/50 active:cursor-grabbing ${
                        dragId === r.id ? 'opacity-40' : ''
                      }`}
                    >
                      <div className="mb-1.5 text-sm font-semibold text-ink">{r.title}</div>
                      {epTitle(r.episode_id) && (
                        <div className="mb-1 text-[11px] font-medium text-faint truncate">{epTitle(r.episode_id)}</div>
                      )}
                      {r.due_by && <div className="text-[11px] text-muted">{shortDate(r.due_by)}</div>}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {editing && (
        <ReelForm
          reel={editing}
          episodes={episodes}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load() }}
        />
      )}
    </div>
  )
}

function ReelForm({
  reel,
  episodes,
  onClose,
  onSaved,
}: {
  reel: Partial<PromoReel>
  episodes: Episode[]
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<PromoReel>>(reel)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState<'script' | 'video' | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !reel.id
  const set = (k: keyof PromoReel, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const doUpload = async (which: 'script' | 'video', file: File | undefined) => {
    if (!file) return
    setUploading(which)
    setErr(null)
    try {
      const path = await uploadToMedia(file, which === 'script' ? 'reel-scripts' : 'reel-videos')
      set(which === 'script' ? 'script_card_url' : 'final_video_url', path)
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
      episode_id: f.episode_id || null,
      status: f.status || 'Not Started',
      priority: f.priority || null,
      due_by: f.due_by || null,
      caption: f.caption || null,
      script_card_url: f.script_card_url || null,
      final_video_url: f.final_video_url || null,
      posted_link: f.posted_link || null,
      asset_link: f.asset_link || null,
      notes: f.notes || null,
    }
    const res = isNew
      ? await supabase.from('promo_reels').insert(payload)
      : await supabase.from('promo_reels').update(payload).eq('id', reel.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const del = async () => {
    if (!reel.id || !confirm('Delete this reel?')) return
    setBusy(true)
    const { error } = await supabase.from('promo_reels').delete().eq('id', reel.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={isNew ? 'New reel' : f.title || 'Reel'}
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
          <Input value={f.title ?? ''} onChange={(e) => set('title', e.target.value)} placeholder="Jul 28 · Save the Date" />
        </Field>
        <Field label="Episode">
          <Select value={f.episode_id ?? ''} onChange={(e) => set('episode_id', e.target.value)}>
            <option value="">— none —</option>
            {episodes.map((ep) => (
              <option key={ep.id} value={ep.id}>{ep.show} · {ep.title}</option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={f.status ?? 'Not Started'} onChange={(e) => set('status', e.target.value as PromoReelStatus)}>
            {PROMO_REEL_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Priority">
          <Select value={f.priority ?? ''} onChange={(e) => set('priority', e.target.value)}>
            <option value="">—</option>
            {['High', 'Medium', 'Low'].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </Select>
        </Field>
        <Field label="Due by">
          <Input type="date" value={f.due_by ?? ''} onChange={(e) => set('due_by', e.target.value)} />
        </Field>
        <Field label="Posted link">
          <Input value={f.posted_link ?? ''} onChange={(e) => set('posted_link', e.target.value)} placeholder="https://…" />
        </Field>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <FileSlot label="Script card" path={f.script_card_url ?? null} uploading={uploading === 'script'} onPick={(file) => doUpload('script', file)} />
        <FileSlot label="Final video" path={f.final_video_url ?? null} uploading={uploading === 'video'} onPick={(file) => doUpload('video', file)} />
      </div>

      <div className="mt-4 grid gap-4">
        <Field label="Asset link (Drive)">
          <Input value={f.asset_link ?? ''} onChange={(e) => set('asset_link', e.target.value)} placeholder="https://drive.google.com/…" />
        </Field>
        <Field label="Caption">
          <Textarea rows={3} value={f.caption ?? ''} onChange={(e) => set('caption', e.target.value)} />
        </Field>
        <Field label="Notes">
          <Textarea rows={2} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
