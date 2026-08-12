import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { BOOKING_STAGES, type Booking, type Client, type Task } from '../lib/types'
import { money, shortDate, relDays } from '../lib/format'
import { Card, Stat, Badge, Spinner, Avatar } from '../components/ui'
import { stageTone } from '../lib/stages'

export function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [clients, setClients] = useState<Client[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    Promise.all([
      supabase.from('clients').select('*').eq('is_demo', false).neq('status', 'inactive'),
      supabase.from('bookings').select('*').order('created_at', { ascending: false }),
      supabase.from('tasks').select('*').eq('status', 'open'),
    ]).then(([c, b, t]) => {
      setClients((c.data as Client[]) ?? [])
      setBookings((b.data as Booking[]) ?? [])
      setTasks((t.data as Task[]) ?? [])
      setLoading(false)
    })
  }, [])

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const open = bookings.filter((b) => b.status !== 'Closed Won' && b.status !== 'Closed Lost')
  const won = bookings.filter((b) => b.status === 'Closed Won')
  const pipelineValue = open.reduce((s, b) => s + (b.value ?? 0), 0)
  const wonValue = won.reduce((s, b) => s + (b.value ?? 0), 0)
  const wonCommission = won.reduce((s, b) => s + (b.commission ?? 0), 0)
  const mrr = clients.reduce((s, c) => s + (Number(c.retainer) || 0), 0)
  const overdue = tasks.filter((t) => t.due_date && (relDays(t.due_date) ?? 99) < 0)

  const byStage = BOOKING_STAGES.map((st) => ({
    stage: st,
    count: bookings.filter((b) => b.status === st).length,
    value: bookings.filter((b) => b.status === st).reduce((s, b) => s + (b.value ?? 0), 0),
  }))
  const maxStage = Math.max(1, ...byStage.map((s) => s.value))
  const clientName = (id: string | null) => clients.find((c) => c.id === id)?.name ?? 'Unassigned'

  return (
    <div className="anim-in mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">Your book of business at a glance.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Active Clients" value={clients.length} sub="Managed talent & brands" />
        <Stat label="Monthly Recurring" value={money(mrr)} sub="From retainers" tone="good" />
        <Stat label="Open Pipeline" value={money(pipelineValue)} sub={`${open.length} live deals`} tone="accent" />
        <Stat label="Closed Won" value={money(wonValue)} sub={`${won.length} deals`} tone="good" />
        <Stat label="Your Commission" value={money(wonCommission)} sub="Earned on won deals" tone="good" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Pipeline by stage */}
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Pipeline by stage</h2>
            <Link to="/deals" className="text-[13px] font-medium text-accent hover:underline">
              View board →
            </Link>
          </div>
          <div className="space-y-3">
            {byStage.map((s) => (
              <div key={s.stage} className="flex items-center gap-3">
                <div className="w-28 shrink-0 text-[13px] font-medium text-muted">{s.stage}</div>
                <div className="h-6 flex-1 overflow-hidden rounded-md bg-surface-2">
                  <div
                    className="flex h-full items-center rounded-md bg-accent/85 px-2 text-[11px] font-semibold text-accent-fg"
                    style={{ width: `${Math.max(6, (s.value / maxStage) * 100)}%` }}
                  >
                    {s.count > 0 && <span>{s.count}</span>}
                  </div>
                </div>
                <div className="w-24 shrink-0 text-right text-[13px] font-semibold text-ink tnum">
                  {money(s.value)}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Tasks */}
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Tasks</h2>
            <Link to="/tasks" className="text-[13px] font-medium text-accent hover:underline">
              All →
            </Link>
          </div>
          <div className="mb-4 flex gap-3">
            <div className="flex-1 rounded-[10px] bg-surface-2 px-3 py-2.5">
              <div className="text-xl font-semibold text-ink tnum">{tasks.length}</div>
              <div className="text-xs text-muted">Open</div>
            </div>
            <div className="flex-1 rounded-[10px] bg-danger-soft px-3 py-2.5">
              <div className="text-xl font-semibold text-danger tnum">{overdue.length}</div>
              <div className="text-xs text-danger/80">Overdue</div>
            </div>
          </div>
          <div className="space-y-2">
            {tasks.slice(0, 5).map((t) => {
              const d = relDays(t.due_date)
              return (
                <div key={t.id} className="flex items-center gap-2 text-[13px]">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span className="min-w-0 flex-1 truncate text-ink">{t.title}</span>
                  {t.due_date && (
                    <span className={d != null && d < 0 ? 'text-danger' : 'text-faint'}>
                      {d === 0 ? 'today' : d != null && d < 0 ? `${-d}d late` : shortDate(t.due_date)}
                    </span>
                  )}
                </div>
              )
            })}
            {tasks.length === 0 && <div className="text-[13px] text-muted">Nothing open. Nice.</div>}
          </div>
        </Card>
      </div>

      {/* Recent deals */}
      <Card pad={false}>
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="text-sm font-semibold text-ink">Recent deals</h2>
          <Link to="/deals" className="text-[13px] font-medium text-accent hover:underline">
            View all →
          </Link>
        </div>
        <div className="divide-y divide-border border-t border-border">
          {bookings.slice(0, 6).map((b) => (
            <div key={b.id} className="flex items-center gap-3 px-5 py-3">
              <Avatar name={clientName(b.client_id)} size={30} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-ink">{b.brand}</div>
                <div className="truncate text-xs text-muted">{clientName(b.client_id)}</div>
              </div>
              <Badge tone={stageTone(b.status)} dot>
                {b.status}
              </Badge>
              <div className="w-24 text-right text-sm font-semibold text-ink tnum">{money(b.value)}</div>
            </div>
          ))}
          {bookings.length === 0 && <div className="px-5 py-6 text-[13px] text-muted">No deals yet.</div>}
        </div>
      </Card>
    </div>
  )
}
