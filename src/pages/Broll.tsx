import { useEffect, useState } from 'react'
import { Plus, Film, Eye } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { BROLL_STATUSES, BROLL_SETTINGS, type BrollAsset, type BrollStatus } from '../lib/types'
import { shortDate } from '../lib/format'
import { uploadToMedia, openMediaFile } from '../lib/storage'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'
import { FileSlot } from '../components/FileSlot'

type ClientLite = { id: string; name: string }

const emptyAsset: Partial<BrollAsset> = { title: '', status: 'New' }

const tone = (s: BrollStatus | null): 'neutral' | 'good' | 'info' =>
  s === 'Good To Use' ? 'good' : s === 'Used' ? 'info' : 'neutral'

export function Broll() {
  const [rows, setRows] = useState<BrollAsset[]>([])
  const [clients, setClients] = useState<ClientLite[]>([])
  const [clientFilter, setClientFilter] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<BrollAsset> | null>(null)

  const load = async () => {
    const [{ data: a }, { data: c }] = await Promise.all([
      supabase.from('broll_assets').select('*').order('date_filmed', { ascending: false, nullsFirst: false }),
      supabase.from('clients').select('id, name').eq('is_demo', false).neq('status', 'inactive').order('name'),
    ])
    setRows((a as BrollAsset[]) ?? [])
    setClients((c as ClientLite[]) ?? [])
    setLoading(false)
  }
  useEffect(() => {
    load()
  }, [])

  const clientName = (id: string | null) => (id ? clients.find((c) => c.id === id)?.name ?? null : null)

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const shown = clientFilter
    ? rows.filter((r) => (clientFilter === 'none' ? !r.client_id : r.client_id === clientFilter))
    : rows
  const good = shown.filter((r) => r.status === 'Good To Use').length
  const used = shown.filter((r) => r.status === 'Used').length

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">B-Roll Library</h1>
          <p className="mt-1 text-sm text-muted">
            Raw footage drops by client. Upload clips so the team can grab them for reels and stories.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} className="!w-auto min-w-[170px]">
            <option value="">All clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
            <option value="none">Unassigned</option>
          </Select>
          <Button onClick={() => setEditing({ ...emptyAsset, client_id: clientFilter && clientFilter !== 'none' ? clientFilter : undefined })}>
            <Plus size={16} /> Add clip
          </Button>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-4">
        <Stat label="Clips" value={shown.length} sub={clientFilter ? clientName(clientFilter) ?? 'Unassigned' : 'All clients'} />
        <Stat label="Good To Use" value={good} sub="Cleared for reels" tone="good" />
        <Stat label="Used" value={used} sub="Already in content" />
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<Film size={28} />}
          title="No B-roll here"
          sub="Upload a clip to start the library."
          action={<Button onClick={() => setEditing({ ...emptyAsset, client_id: clientFilter && clientFilter !== 'none' ? clientFilter : undefined })}><Plus size={16} /> Add clip</Button>}
        />
      ) : (
        <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto pb-2 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-surface p-4 shadow-[var(--shadow-sm)]">
              <div className="mb-2 flex items-start justify-between gap-2">
                <button onClick={() => setEditing(r)} className="text-left text-sm font-semibold text-ink hover:text-accent">{r.title}</button>
                <Badge tone={tone(r.status)} dot>{r.status ?? 'New'}</Badge>
              </div>
              <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                {clientName(r.client_id) && <span className="font-medium text-ink">{clientName(r.client_id)}</span>}
                {r.setting_vibe && <span>{r.setting_vibe}</span>}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-faint">{r.date_filmed ? shortDate(r.date_filmed) : 'undated'}</span>
                {r.file_url && (
                  <button onClick={() => openMediaFile(r.file_url!)} className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline">
                    <Eye size={13} /> View
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <AssetForm asset={editing} clients={clients} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}

function AssetForm({
  asset,
  clients,
  onClose,
  onSaved,
}: {
  asset: Partial<BrollAsset>
  clients: ClientLite[]
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<BrollAsset>>(asset)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !asset.id
  const set = (k: keyof BrollAsset, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const doUpload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    setErr(null)
    try {
      const path = await uploadToMedia(file, 'broll')
      set('file_url', path)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed')
    }
    setUploading(false)
  }

  const save = async () => {
    if (!f.title?.trim()) return setErr('Title is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      title: f.title,
      client_id: f.client_id || null,
      status: f.status || 'New',
      setting_vibe: f.setting_vibe || null,
      date_filmed: f.date_filmed || null,
      file_url: f.file_url || null,
      notes: f.notes || null,
    }
    const res = isNew
      ? await supabase.from('broll_assets').insert(payload)
      : await supabase.from('broll_assets').update(payload).eq('id', asset.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const del = async () => {
    if (!asset.id || !confirm('Delete this clip?')) return
    setBusy(true)
    const { error } = await supabase.from('broll_assets').delete().eq('id', asset.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'Add B-roll' : f.title || 'B-roll'}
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
        <Field label="Title / what's in the clip">
          <Input value={f.title ?? ''} onChange={(e) => set('title', e.target.value)} />
        </Field>
        <Field label="Client">
          <Select value={f.client_id ?? ''} onChange={(e) => set('client_id', e.target.value)}>
            <option value="">— Unassigned —</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={f.status ?? 'New'} onChange={(e) => set('status', e.target.value as BrollStatus)}>
            {BROLL_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Setting / vibe">
          <Select value={f.setting_vibe ?? ''} onChange={(e) => set('setting_vibe', e.target.value)}>
            <option value="">—</option>
            {BROLL_SETTINGS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Date filmed">
          <Input type="date" value={f.date_filmed ?? ''} onChange={(e) => set('date_filmed', e.target.value)} />
        </Field>
      </div>
      <div className="mt-4">
        <FileSlot label="B-roll file" path={f.file_url ?? null} uploading={uploading} onPick={doUpload} />
      </div>
      <div className="mt-4">
        <Field label="Notes">
          <Textarea rows={3} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
