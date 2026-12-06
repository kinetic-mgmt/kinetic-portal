import { useEffect, useMemo, useState } from 'react'
import { Search, Plus, Users } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Client } from '../lib/types'
import { loadTeam, type TeamMember } from '../lib/sales'
import { compact } from '../lib/format'
import { Card, Button, Badge, Avatar, Spinner, EmptyState, Modal, Field, Input, Select, Textarea } from '../components/ui'

const empty: Partial<Client> = {
  name: '',
  company: '',
  niche: '',
  status: 'active',
  commission_rate: 15,
}
export function Clients() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Partial<Client> | null>(null)

  const load = () =>
    supabase
      .from('clients')
      .select('*')
      .eq('is_demo', false)
      .neq('status', 'inactive')
      .order('name')
      .then(({ data }) => {
        setClients((data as Client[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return clients
    return clients.filter((c) =>
      [c.name, c.company, c.niche, c.email].some((f) => f?.toLowerCase().includes(s)),
    )
  }, [clients, q])

  return (
    <div className="anim-in mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Clients</h1>
          <p className="mt-1 text-sm text-muted">{clients.length} managed talent &amp; brands</p>
        </div>
        <Button onClick={() => setEditing({ ...empty })}>
          <Plus size={16} /> Add client
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients…" className="pl-9" />
      </div>

      {loading ? (
        <div className="grid h-64 place-items-center">
          <Spinner className="h-7 w-7" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users size={28} />}
          title={q ? 'No matches' : 'No clients yet'}
          sub={q ? 'Try a different search.' : 'Add your first managed client to get started.'}
          action={!q && <Button onClick={() => setEditing({ ...empty })}><Plus size={16} /> Add client</Button>}
        />
      ) : (
        <Card pad={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-faint">
                  <th className="px-5 py-3 font-semibold">Client</th>
                  <th className="px-3 py-3 font-semibold">Niche</th>
                  <th className="px-3 py-3 text-right font-semibold">TikTok</th>
                  <th className="px-3 py-3 text-right font-semibold">Instagram</th>
                  <th className="px-3 py-3 text-right font-semibold">Comm.</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setEditing(c)}
                    className="cursor-pointer transition-colors hover:bg-surface-2"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={c.name} size={34} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-medium text-ink">
                            {c.name}
                            {c.is_demo && <span className="text-[10px] font-semibold uppercase text-faint">demo</span>}
                          </div>
                          {c.company && <div className="truncate text-xs text-muted">{c.company}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-muted">{c.niche || '—'}</td>
                    <td className="px-3 py-3 text-right text-ink tnum">{c.tiktok_followers ? compact(c.tiktok_followers) : '—'}</td>
                    <td className="px-3 py-3 text-right text-ink tnum">{c.instagram_followers ? compact(c.instagram_followers) : '—'}</td>
                    <td className="px-3 py-3 text-right text-ink tnum">{c.commission_rate ?? 15}%</td>
                    <td className="px-5 py-3">
                      <Badge tone={c.status === 'active' ? 'good' : 'neutral'} dot>
                        {c.status || 'active'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {editing && <ClientForm client={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />}
    </div>
  )
}

function ClientForm({
  client,
  onClose,
  onSaved,
}: {
  client: Partial<Client>
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<Client>>(client)
  const [reps, setReps] = useState<TeamMember[]>([])
  useEffect(() => {
    loadTeam().then((t) => setReps(t.filter((m) => m.team === 'sales')))
  }, [])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !client.id
  const set = (k: keyof Client, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const archive = async () => {
    if (!client.id) return
    if (!confirm(`Remove ${client.name} from your client list?\n\nThey'll be hidden from your Portal (their data is kept and can be restored later).`))
      return
    setBusy(true)
    setErr(null)
    const { error } = await supabase.from('clients').update({ status: 'inactive' }).eq('id', client.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  const save = async () => {
    if (!f.name?.trim()) return setErr('Name is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      name: f.name,
      company: f.company || null,
      niche: f.niche || null,
      email: f.email || null,
      phone: f.phone || null,
      status: f.status || 'active',
      tiktok: f.tiktok || null,
      tiktok_followers: f.tiktok_followers ? Number(f.tiktok_followers) : null,
      instagram: f.instagram || null,
      instagram_followers: f.instagram_followers ? Number(f.instagram_followers) : null,
      youtube: f.youtube || null,
      youtube_subscribers: f.youtube_subscribers ? Number(f.youtube_subscribers) : null,
      commission_rate: f.commission_rate ? Number(f.commission_rate) : 15,
      billing_type: f.billing_type || null,
      retainer: f.retainer ? Number(f.retainer) : null,
      next_action: f.next_action || null,
      notes: f.notes || null,
      sales_owner_id: f.sales_owner_id || null,
    }
    const res = isNew
      ? await supabase.from('clients').insert(payload)
      : await supabase.from('clients').update(payload).eq('id', client.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={isNew ? 'Add client' : `Edit ${client.name}`}
      footer={
        <>
          {!isNew && (
            <Button variant="danger" size="sm" onClick={archive} disabled={busy} className="mr-auto">
              Remove
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? 'Saving…' : isNew ? 'Add client' : 'Save changes'}
          </Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} placeholder="Sarah Talks" />
        </Field>
        <Field label="Company / handle">
          <Input value={f.company ?? ''} onChange={(e) => set('company', e.target.value)} placeholder="Sarah Talks Reality" />
        </Field>
        <Field label="Niche">
          <Input value={f.niche ?? ''} onChange={(e) => set('niche', e.target.value)} placeholder="Reality TV commentary" />
        </Field>
        <Field label="Status">
          <Select value={f.status ?? 'active'} onChange={(e) => set('status', e.target.value)}>
            <option value="active">Active</option>
            <option value="prospect">Prospect</option>
            <option value="paused">Paused</option>
            <option value="inactive">Inactive</option>
          </Select>
        </Field>
        <Field label="Email">
          <Input value={f.email ?? ''} onChange={(e) => set('email', e.target.value)} placeholder="sarah@kinetic-mgmt.com" />
        </Field>
        <Field label="Phone">
          <Input value={f.phone ?? ''} onChange={(e) => set('phone', e.target.value)} />
        </Field>

        <Field label="TikTok handle">
          <Input value={f.tiktok ?? ''} onChange={(e) => set('tiktok', e.target.value)} placeholder="@sarahtalksreality" />
        </Field>
        <Field label="TikTok followers">
          <Input type="number" value={f.tiktok_followers ?? ''} onChange={(e) => set('tiktok_followers', e.target.value)} placeholder="25000" />
        </Field>
        <Field label="Instagram handle">
          <Input value={f.instagram ?? ''} onChange={(e) => set('instagram', e.target.value)} placeholder="@sarahtalksreality" />
        </Field>
        <Field label="Instagram followers">
          <Input type="number" value={f.instagram_followers ?? ''} onChange={(e) => set('instagram_followers', e.target.value)} placeholder="2376" />
        </Field>
        <Field label="YouTube handle">
          <Input value={f.youtube ?? ''} onChange={(e) => set('youtube', e.target.value)} placeholder="@SarahtalksBTE" />
        </Field>
        <Field label="Commission rate (%)">
          <Input type="number" value={f.commission_rate ?? 15} onChange={(e) => set('commission_rate', e.target.value)} />
        </Field>
        <Field label="Billing type">
          <Select value={f.billing_type ?? ''} onChange={(e) => set('billing_type', e.target.value)}>
            <option value="">—</option>
            <option value="retainer">Monthly retainer</option>
            <option value="commission">Commission only</option>
            <option value="hybrid">Retainer + commission</option>
            <option value="one_off">One-off / project</option>
          </Select>
        </Field>
        <Field label="Monthly retainer ($)" hint="What this client pays you each month">
          <Input type="number" value={f.retainer ?? ''} onChange={(e) => set('retainer', e.target.value)} placeholder="1500" />
        </Field>
        <Field label="Sales rep" hint="The rep who checks in on this client and earns the residual">
          <Select value={f.sales_owner_id ?? ''} onChange={(e) => set('sales_owner_id', e.target.value)}>
            <option value="">None (house account)</option>
            {reps.map((r) => (
              <option key={r.id} value={r.id}>{r.name || r.email}</option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="mt-4 grid gap-4">
        <Field label="Next action">
          <Input value={f.next_action ?? ''} onChange={(e) => set('next_action', e.target.value)} placeholder="Send media kit to…" />
        </Field>
        <Field label="Notes">
          <Textarea rows={3} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
