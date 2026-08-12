import { useEffect, useState } from 'react'
import { Plus, CheckCircle2, ExternalLink } from 'lucide-react'
import { supabase } from '../lib/supabase'
import {
  APPROVAL_STATUSES,
  CONTENT_BRANDS,
  type ContentApproval,
  type ApprovalStatus,
} from '../lib/types'
import { shortDate, relDays } from '../lib/format'
import { approvalTone } from '../lib/stages'
import { onApprovalStatusChange } from '../lib/notify'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Stat } from '../components/ui'

const emptyApproval: Partial<ContentApproval> = { title: '', status: 'Draft' }

export function ContentApprovals() {
  const [rows, setRows] = useState<ContentApproval[]>([])
  const [loading, setLoading] = useState(true)
  const [brand, setBrand] = useState<string>('')
  const [editing, setEditing] = useState<Partial<ContentApproval> | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStatus, setOverStatus] = useState<ApprovalStatus | null>(null)

  const load = () =>
    supabase
      .from('content_approvals')
      .select('*')
      .order('approve_by', { ascending: true, nullsFirst: false })
      .then(({ data }) => {
        setRows((data as ContentApproval[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
  }, [])

  const moveTo = async (id: string, status: ApprovalStatus) => {
    const r = rows.find((x) => x.id === id)
    if (!r || r.status === status) return
    const approved_at = status === 'Approved' ? new Date().toISOString() : r.approved_at
    setRows((prev) => prev.map((x) => (x.id === id ? { ...x, status, approved_at } : x)))
    const { error } = await supabase.from('content_approvals').update({ status, approved_at }).eq('id', id)
    if (error) { load(); return }
    onApprovalStatusChange(r, status)
  }

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const shown = brand ? rows.filter((r) => r.brand === brand) : rows
  const awaiting = shown.filter((r) => r.status === 'Awaiting Approval').length
  const revise = shown.filter((r) => r.status === 'Revise').length
  const dueSoon = shown.filter((r) => {
    if (r.status === 'Approved') return false
    const d = relDays(r.approve_by)
    return d != null && d <= 2
  }).length

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Content Approvals</h1>
          <p className="mt-1 text-sm text-muted">
            Weekly client approval batches. Send for approval, track the HeyOrca link, and clear revisions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={brand} onChange={(e) => setBrand(e.target.value)} className="!w-auto min-w-[170px]">
            <option value="">All brands</option>
            {CONTENT_BRANDS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </Select>
          <Button onClick={() => setEditing({ ...emptyApproval, brand: brand || undefined })}>
            <Plus size={16} /> New
          </Button>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Awaiting Approval" value={awaiting} sub="With the client now" tone="warn" />
        <Stat label="Revisions" value={revise} sub="Changes requested" tone="danger" />
        <Stat label="Due Soon" value={dueSoon} sub="Within 2 days" tone="accent" />
        <Stat label="Total" value={shown.length} sub={brand || 'All brands'} />
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 size={28} />}
          title="No approval batches"
          sub="Add a week's batch to send for client approval."
          action={<Button onClick={() => setEditing({ ...emptyApproval, brand: brand || undefined })}><Plus size={16} /> New</Button>}
        />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[repeat(4,minmax(220px,1fr))] gap-3 overflow-x-auto pb-2">
          {APPROVAL_STATUSES.map((status) => {
            const col = shown.filter((r) => r.status === status)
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
                  <Badge tone={approvalTone(status)} dot>{status}</Badge>
                  <span className="text-xs text-faint">{col.length}</span>
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                  {col.map((r) => {
                    const d = relDays(r.approve_by)
                    const due = r.status !== 'Approved' && d != null && d <= 2
                    return (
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
                        {r.brand && <div className="mb-1.5 text-[11px] font-medium text-faint">{r.brand}</div>}
                        <div className="flex items-center justify-between gap-2">
                          {r.approve_by && (
                            <span className={`text-[11px] font-medium ${due ? 'text-warn' : 'text-faint'}`}>
                              due {shortDate(r.approve_by)}
                            </span>
                          )}
                          {r.heyorca_link && (
                            <span onClick={(e) => { e.stopPropagation(); window.open(r.heyorca_link!, '_blank', 'noopener') }} className="text-muted hover:text-accent">
                              <ExternalLink size={13} />
                            </span>
                          )}
                        </div>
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
        <ApprovalForm row={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}

function ApprovalForm({
  row,
  onClose,
  onSaved,
}: {
  row: Partial<ContentApproval>
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<ContentApproval>>(row)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !row.id
  const set = (k: keyof ContentApproval, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.title?.trim()) return setErr('Title is required.')
    setBusy(true)
    setErr(null)
    const status = (f.status || 'Draft') as ApprovalStatus
    const payload = {
      title: f.title,
      brand: f.brand || null,
      status,
      approve_by: f.approve_by || null,
      heyorca_link: f.heyorca_link || null,
      notes: f.notes || null,
      approved_at: status === 'Approved' ? (f.approved_at || new Date().toISOString()) : null,
    }
    const res = isNew
      ? await supabase.from('content_approvals').insert(payload)
      : await supabase.from('content_approvals').update(payload).eq('id', row.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    if (status !== row.status) {
      onApprovalStatusChange(
        { client_id: f.client_id ?? null, brand: f.brand ?? null, title: f.title!, heyorca_link: f.heyorca_link ?? null },
        status,
      )
    }
    onSaved()
  }

  const del = async () => {
    if (!row.id || !confirm('Delete this batch?')) return
    setBusy(true)
    const { error } = await supabase.from('content_approvals').delete().eq('id', row.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'New approval batch' : f.title || 'Approval'}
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
        <Field label="Title / week">
          <Input value={f.title ?? ''} onChange={(e) => set('title', e.target.value)} placeholder="August Week 2" />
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
          <Select value={f.status ?? 'Draft'} onChange={(e) => set('status', e.target.value as ApprovalStatus)}>
            {APPROVAL_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Approve by">
          <Input type="date" value={f.approve_by ?? ''} onChange={(e) => set('approve_by', e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 grid gap-4">
        <Field label="HeyOrca link">
          <Input value={f.heyorca_link ?? ''} onChange={(e) => set('heyorca_link', e.target.value)} placeholder="https://app.heyorca.com/sharing?token=…" />
        </Field>
        <Field label="Notes">
          <Textarea rows={3} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
