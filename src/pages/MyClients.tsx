import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { HeartHandshake, Phone, MessageSquare, Mail, AtSign, AlertTriangle, CalendarClock, Coins, ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { money, shortDate, relDays } from '../lib/format'
import {
  HEALTH,
  checkInDue,
  loadMyClients,
  loadTeam,
  memberName,
  type SalesClient,
  type TeamMember,
} from '../lib/sales'
import { ActivityLog } from '../components/ActivityLog'
import { Card, Badge, Spinner, Select, Modal, Avatar, Stat, EmptyState } from '../components/ui'

const residual = (c: SalesClient) => ((c.monthly ?? 0) * (c.residual_pct ?? 0)) / 100

export function HealthBadge({ health }: { health: string | null }) {
  const h = health ? HEALTH[health] : null
  if (!h) return <Badge>Not checked</Badge>
  return (
    <Badge tone={h.tone} dot>
      {h.label}
    </Badge>
  )
}

export function DueLabel({ c }: { c: SalesClient }) {
  const n = c.next_check_in ? relDays(c.next_check_in + 'T12:00:00') : null
  if (n == null) return <span className="text-[12px] font-semibold text-warn">Now</span>
  if (n < 0) return <span className="text-[12px] font-semibold text-danger">{-n}d late</span>
  if (n === 0) return <span className="text-[12px] font-semibold text-warn">Today</span>
  return <span className="text-[12px] text-faint">in {n}d</span>
}

// The full client card: how to reach them, what they pay, and the check in log.
export function ClientCare({ client, ownerName, onClose, onChanged }: { client: SalesClient; ownerName?: string; onClose: () => void; onChanged: () => void }) {
  const digits = (client.phone ?? '').replace(/[^0-9+]/g, '')
  const ig = (client.instagram ?? '').replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/$/, '')
  const contact = [
    digits && { href: `tel:${digits}`, icon: Phone, label: 'Call' },
    digits && { href: `sms:${digits}`, icon: MessageSquare, label: 'Text' },
    client.email && { href: `mailto:${client.email}`, icon: Mail, label: 'Email' },
    ig && { href: `https://instagram.com/${ig}`, icon: AtSign, label: 'Instagram' },
  ].filter(Boolean) as { href: string; icon: typeof Phone; label: string }[]

  return (
    <Modal open onClose={onClose} title={client.company || client.name} wide>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <HealthBadge health={client.last_health} />
          {client.package && <Badge tone="accent">{client.package}</Badge>}
          {client.status && <Badge>{client.status}</Badge>}
          {ownerName && <Badge tone="info">Rep: {ownerName}</Badge>}
        </div>

        <div className="grid gap-3 text-[13px] sm:grid-cols-4">
          <div>
            <div className="text-faint">Contact</div>
            <div className="font-semibold text-ink">{client.name}</div>
          </div>
          <div>
            <div className="text-faint">Client since</div>
            <div className="font-semibold text-ink">{shortDate(client.client_since)}</div>
          </div>
          <div>
            <div className="text-faint">Next check in</div>
            <div className="font-semibold text-ink">
              {client.next_check_in ? shortDate(client.next_check_in + 'T12:00:00') : 'Now'} <DueLabel c={client} />
            </div>
          </div>
          <div>
            <div className="text-faint">Your residual</div>
            <div className="font-semibold text-good">{money(residual(client))} / mo</div>
          </div>
        </div>

        {contact.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {contact.map((c) => (
              <a
                key={c.label}
                href={c.href}
                target={c.href.startsWith('http') ? '_blank' : undefined}
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink hover:border-accent hover:text-accent"
              >
                <c.icon size={14} /> {c.label}
              </a>
            ))}
          </div>
        ) : (
          <div className="text-[13px] text-muted">No phone or email on file. Ask Craig to add it.</div>
        )}

        {client.services && (
          <div className="rounded-[10px] bg-surface-2/60 px-4 py-3 text-[13px] text-muted">
            <b className="text-ink">What we do for them:</b> {client.services}
          </div>
        )}

        <div className="rounded-[10px] border border-info/30 bg-info-soft px-4 py-3 text-[13px] text-ink">
          <b>Check in recipe:</b> 1. Ask how things are going and listen. 2. Share one win from their content. 3. Ask "Is there anything you wish we were doing more of?" 4. Thank them. Every {client.cadence_days} days, never longer.{' '}
          <Link to="/scripts" className="font-semibold text-accent hover:underline">
            Check in scripts
          </Link>
        </div>

        <ActivityLog client={{ id: client.id, name: client.company || client.name }} onChanged={onChanged} />
      </div>
    </Modal>
  )
}

export function MyClients() {
  const { profile } = useAuth()
  const isAdmin = profile?.role === 'admin'
  const [rows, setRows] = useState<SalesClient[] | null>(null)
  const [team, setTeam] = useState<TeamMember[]>([])
  const [owner, setOwner] = useState('')
  const [tab, setTab] = useState<'all' | 'due' | 'risk'>('all')
  const [open, setOpen] = useState<SalesClient | null>(null)

  const load = () => {
    loadMyClients(owner || null).then(setRows)
  }
  useEffect(load, [owner])
  useEffect(() => {
    loadTeam().then(setTeam)
  }, [])

  if (rows == null)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const due = rows.filter(checkInDue)
  const risk = rows.filter((c) => c.last_health === 'at_risk')
  const shown = tab === 'due' ? due : tab === 'risk' ? risk : rows
  const monthly = rows.reduce((s, c) => s + residual(c), 0)
  const reps = team.filter((t) => t.team === 'sales')

  return (
    <div className="anim-in mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-ink">
            <HeartHandshake size={24} className="text-accent" /> {isAdmin ? 'Rep client book' : 'My clients'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {isAdmin
              ? 'Every client a rep closed, with their health and when they were last checked on.'
              : 'Happy clients stay, and every month they stay pays your residual. Check in on time, listen, and flag trouble early.'}
          </p>
        </div>
        {isAdmin && (
          <Select value={owner} onChange={(e) => setOwner(e.target.value)} className="!w-52">
            <option value="">All reps</option>
            {reps.map((r) => (
              <option key={r.id} value={r.id}>
                {memberName(team, r.id)}
              </option>
            ))}
          </Select>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Clients" value={rows.length} />
        <Stat label="Check ins due" value={due.length} tone={due.length ? 'warn' : 'good'} />
        <Stat label="At risk" value={risk.length} tone={risk.length ? 'danger' : 'good'} />
        <Stat label={isAdmin ? 'Residuals owed / mo' : 'Your residual / mo'} value={money(monthly)} tone="good" />
      </div>

      {risk.length > 0 && (
        <div className="flex items-start gap-3 rounded-[12px] border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-ink">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-danger" />
          <span>
            <b>{risk.length} client{risk.length === 1 ? ' is' : 's are'} at risk.</b> Call them first, listen, and loop in Craig. Saving a client is worth more than closing a new one.
          </span>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState
          icon={<HeartHandshake size={28} />}
          title={isAdmin ? 'No clients linked to a rep yet' : 'No clients yet'}
          sub={
            isAdmin
              ? 'Open a Closed Won deal in the Pipeline and pick its client account, or set the Sales rep on a client.'
              : 'When a deal you closed becomes a client, it shows up here so you can keep them happy.'
          }
          action={
            !isAdmin && (
              <Link to="/lead-bank" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline">
                Go find your first one <ArrowRight size={14} />
              </Link>
            )
          }
        />
      ) : (
        <Card pad={false}>
          <div className="flex gap-1.5 px-5 py-4">
            {(
              [
                ['all', `All (${rows.length})`],
                ['due', `Due now (${due.length})`],
                ['risk', `At risk (${risk.length})`],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold ${
                  tab === k ? 'border-accent bg-accent-soft text-accent' : 'border-border text-muted hover:text-ink'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="divide-y divide-border border-t border-border">
            {shown.length === 0 && <div className="px-5 py-6 text-[13px] text-muted">Nothing here. Nice.</div>}
            {shown.map((c) => (
              <button key={c.id} onClick={() => setOpen(c)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-surface-2/60">
                <Avatar name={c.company || c.name} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-ink">{c.company || c.name}</div>
                  <div className="truncate text-[12px] text-muted">
                    {c.name}
                    {c.package ? ` · ${c.package}` : ''}
                    {isAdmin && c.owner_id ? ` · ${memberName(team, c.owner_id)}` : ''}
                    {' · '}
                    {c.last_check_in ? `last check in ${shortDate(c.last_check_in)}` : 'never checked in'}
                  </div>
                </div>
                <HealthBadge health={c.last_health} />
                <span className="hidden w-24 text-right text-[12px] font-semibold text-good sm:inline">
                  <Coins size={12} className="mr-1 inline" />
                  {money(residual(c))}
                </span>
                <span className="flex w-20 items-center justify-end gap-1">
                  <CalendarClock size={12} className="text-faint" />
                  <DueLabel c={c} />
                </span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {open && (
        <ClientCare
          client={open}
          ownerName={isAdmin ? memberName(team, open.owner_id) : undefined}
          onClose={() => {
            setOpen(null)
            load()
          }}
          onChanged={load}
        />
      )}
    </div>
  )
}
