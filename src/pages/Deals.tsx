import { useEffect, useState } from 'react'
import { Plus, Handshake } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { BOOKING_STAGES, type Booking, type BookingStage, type Client } from '../lib/types'
import { money } from '../lib/format'
import { stageBar } from '../lib/stages'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Avatar, EmptyState } from '../components/ui'

const emptyDeal: Partial<Booking> = { brand: '', status: 'Prospecting', value: 0, comm_rate: 15 }

export function Deals() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<Booking> | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<BookingStage | null>(null)

  const load = () =>
    Promise.all([
      supabase.from('bookings').select('*').order('created_at', { ascending: false }),
      supabase.from('clients').select('id,name').order('name'),
    ]).then(([b, c]) => {
      setBookings((b.data as Booking[]) ?? [])
      setClients((c.data as Client[]) ?? [])
      setLoading(false)
    })
  useEffect(() => {
    load()
  }, [])

  const clientName = (id: string | null) => clients.find((c) => c.id === id)?.name ?? 'Unassigned'

  const moveTo = async (id: string, stage: BookingStage) => {
    const b = bookings.find((x) => x.id === id)
    if (!b || b.status === stage) return
    setBookings((prev) => prev.map((x) => (x.id === id ? { ...x, status: stage } : x))) // optimistic
    const { error } = await supabase.from('bookings').update({ status: stage }).eq('id', id)
    if (error) load() // revert on failure
  }

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  return (
    <div className="anim-in flex h-full flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Brand Deals</h1>
          <p className="mt-1 text-sm text-muted">Drag a deal between stages to update it.</p>
        </div>
        <Button onClick={() => setEditing({ ...emptyDeal })}>
          <Plus size={16} /> New deal
        </Button>
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          icon={<Handshake size={28} />}
          title="No deals yet"
          sub="Add your first brand deal to start tracking the pipeline."
          action={<Button onClick={() => setEditing({ ...emptyDeal })}><Plus size={16} /> New deal</Button>}
        />
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[repeat(5,minmax(220px,1fr))] gap-3 overflow-x-auto pb-2">
          {BOOKING_STAGES.map((stage) => {
            const items = bookings.filter((b) => b.status === stage)
            const total = items.reduce((s, b) => s + (b.value ?? 0), 0)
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
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: stageBar(stage) }} />
                    <span className="text-[13px] font-semibold text-ink">{stage}</span>
                    <span className="text-xs text-faint">{items.length}</span>
                  </div>
                  <span className="text-[12px] font-semibold text-muted tnum">{money(total)}</span>
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                  {items.map((b) => (
                    <button
                      key={b.id}
                      draggable
                      onDragStart={() => setDragId(b.id)}
                      onDragEnd={() => setDragId(null)}
                      onClick={() => setEditing(b)}
                      className={`group cursor-grab rounded-lg border border-border bg-surface p-3 text-left shadow-[var(--shadow-sm)] transition-all hover:border-accent/50 active:cursor-grabbing ${
                        dragId === b.id ? 'opacity-40' : ''
                      }`}
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold text-ink">{b.brand}</span>
                        <span className="shrink-0 text-sm font-semibold text-ink tnum">{money(b.value)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Avatar name={clientName(b.client_id)} size={18} />
                          <span className="truncate text-xs text-muted">{clientName(b.client_id)}</span>
                        </div>
                        <span className="shrink-0 text-[11px] font-medium text-good">
                          +{money(b.commission)} comm
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {editing && (
        <DealForm
          deal={editing}
          clients={clients}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
    </div>
  )
}

function DealForm({
  deal,
  clients,
  onClose,
  onSaved,
}: {
  deal: Partial<Booking>
  clients: Client[]
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<Booking>>(deal)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !deal.id
  const set = (k: keyof Booking, v: unknown) => setF((p) => ({ ...p, [k]: v }))
  const value = Number(f.value ?? 0)
  const rate = Number(f.comm_rate ?? 15)

  const save = async () => {
    if (!f.brand?.trim()) return setErr('Brand is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      brand: f.brand,
      client_id: f.client_id || null,
      type: f.type || null,
      status: f.status || 'Prospecting',
      value: value,
      comm_rate: rate,
      close_date: f.close_date || null,
      notes: f.notes || null,
    }
    const res = isNew
      ? await supabase.from('bookings').insert(payload)
      : await supabase.from('bookings').update(payload).eq('id', deal.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const del = async () => {
    if (!deal.id || !confirm('Delete this deal?')) return
    setBusy(true)
    const { error } = await supabase.from('bookings').delete().eq('id', deal.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'New deal' : `Edit deal`}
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
            {busy ? 'Saving…' : isNew ? 'Add deal' : 'Save'}
          </Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Brand">
          <Input value={f.brand ?? ''} onChange={(e) => set('brand', e.target.value)} placeholder="Headphone Co." />
        </Field>
        <Field label="Client">
          <Select value={f.client_id ?? ''} onChange={(e) => set('client_id', e.target.value)}>
            <option value="">Unassigned</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Deal type">
          <Input value={f.type ?? ''} onChange={(e) => set('type', e.target.value)} placeholder="1 Reel + 3 stories" />
        </Field>
        <Field label="Stage">
          <Select value={f.status ?? 'Prospecting'} onChange={(e) => set('status', e.target.value)}>
            {BOOKING_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Value ($)">
          <Input type="number" value={f.value ?? 0} onChange={(e) => set('value', e.target.value)} />
        </Field>
        <Field label="Commission rate (%)">
          <Input type="number" value={f.comm_rate ?? 15} onChange={(e) => set('comm_rate', e.target.value)} />
        </Field>
        <Field label="Expected close">
          <Input type="date" value={f.close_date ?? ''} onChange={(e) => set('close_date', e.target.value)} />
        </Field>
        <div className="flex items-end">
          <div className="w-full rounded-[10px] bg-good-soft px-3 py-2.5">
            <div className="text-xs text-good/80">Your commission</div>
            <div className="text-lg font-semibold text-good tnum">{money((value * rate) / 100)}</div>
          </div>
        </div>
      </div>
      <div className="mt-4">
        <Field label="Notes">
          <Textarea rows={3} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
