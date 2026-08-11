import { useEffect, useState } from 'react'
import { Plus, CheckSquare } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Client, Task } from '../lib/types'
import { shortDate, relDays } from '../lib/format'
import { Card, Button, Badge, Spinner, EmptyState, Modal, Field, Input, Select } from '../components/ui'

export function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [showDone, setShowDone] = useState(false)
  const [adding, setAdding] = useState(false)

  const load = () =>
    Promise.all([
      supabase.from('tasks').select('*').order('due_date', { nullsFirst: false }),
      supabase.from('clients').select('id,name').order('name'),
    ]).then(([t, c]) => {
      setTasks((t.data as Task[]) ?? [])
      setClients((c.data as Client[]) ?? [])
      setLoading(false)
    })
  useEffect(() => {
    load()
  }, [])

  const toggle = async (t: Task) => {
    const done = t.status === 'done'
    setTasks((prev) =>
      prev.map((x) => (x.id === t.id ? { ...x, status: done ? 'open' : 'done' } : x)),
    )
    await supabase
      .from('tasks')
      .update({ status: done ? 'open' : 'done', done_at: done ? null : new Date().toISOString() })
      .eq('id', t.id)
  }

  const clientName = (id: string | null) => clients.find((c) => c.id === id)?.name
  const visible = tasks.filter((t) => (showDone ? true : t.status === 'open'))

  const priorityTone = (p: string | null) => (p === 'High' ? 'danger' : p === 'Low' ? 'neutral' : 'warn')

  return (
    <div className="anim-in mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Tasks</h1>
          <p className="mt-1 text-sm text-muted">
            {tasks.filter((t) => t.status === 'open').length} open
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowDone((v) => !v)}>
            {showDone ? 'Hide done' : 'Show done'}
          </Button>
          <Button onClick={() => setAdding(true)}>
            <Plus size={16} /> New task
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid h-64 place-items-center">
          <Spinner className="h-7 w-7" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState icon={<CheckSquare size={28} />} title="No tasks" sub="You're all caught up." />
      ) : (
        <Card pad={false}>
          <div className="divide-y divide-border">
            {visible.map((t) => {
              const d = relDays(t.due_date)
              const done = t.status === 'done'
              return (
                <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <button
                    onClick={() => toggle(t)}
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition-colors ${
                      done ? 'border-good bg-good text-white' : 'border-faint hover:border-accent'
                    }`}
                  >
                    {done && '✓'}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm ${done ? 'text-faint line-through' : 'font-medium text-ink'}`}>
                      {t.title}
                    </div>
                    {clientName(t.client_id) && (
                      <div className="text-xs text-muted">{clientName(t.client_id)}</div>
                    )}
                  </div>
                  {t.priority && !done && <Badge tone={priorityTone(t.priority)}>{t.priority}</Badge>}
                  {t.due_date && (
                    <span
                      className={`w-20 text-right text-[13px] ${
                        !done && d != null && d < 0 ? 'font-medium text-danger' : 'text-faint'
                      }`}
                    >
                      {done ? '' : d === 0 ? 'Today' : d != null && d < 0 ? `${-d}d late` : shortDate(t.due_date)}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {adding && (
        <TaskForm clients={clients} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load() }} />
      )}
    </div>
  )
}

function TaskForm({ clients, onClose, onSaved }: { clients: Client[]; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState('')
  const [clientId, setClientId] = useState('')
  const [priority, setPriority] = useState('Medium')
  const [due, setDue] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const save = async () => {
    if (!title.trim()) return setErr('Title is required.')
    setBusy(true)
    const { error } = await supabase.from('tasks').insert({
      title,
      client_id: clientId || null,
      priority,
      due_date: due || null,
      status: 'open',
      type: 'To-Do',
    })
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="New task"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? 'Saving…' : 'Add task'}
          </Button>
        </>
      }
    >
      {err && <div className="mb-4 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">{err}</div>}
      <div className="space-y-4">
        <Field label="Task">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Send media kit to brand…" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Client">
            <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">None</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </Select>
          </Field>
          <Field label="Due date">
            <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
        </div>
      </div>
    </Modal>
  )
}
