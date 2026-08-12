import { useEffect, useMemo, useState } from 'react'
import { Plus, BookOpen, ExternalLink } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { type PlaybookStep } from '../lib/types'
import { Button, Spinner, Modal, Field, Input, Select, Textarea, Badge, EmptyState } from '../components/ui'

const BRANDS = ['Bank on Brooke', 'Optimal WorkLife', 'Kinetic Social'] as const
const STAGES = ['Intake', 'Plan', 'Create', 'Edit', 'Internal Review', 'Client Approval', 'Revisions', 'Schedule', 'Post', 'Report']
const TOOLS = ['Google Drive', 'HeyOrca', 'Canva', 'monday', 'Video Editing']
const CADENCES = ['Weekly', 'Monthly', 'As needed']

export function Playbook() {
  const [steps, setSteps] = useState<PlaybookStep[]>([])
  const [loading, setLoading] = useState(true)
  const [brand, setBrand] = useState<string>('Bank on Brooke')
  const [editing, setEditing] = useState<Partial<PlaybookStep> | null>(null)

  const load = () =>
    supabase
      .from('playbook_steps')
      .select('*')
      .order('step_order', { ascending: true, nullsFirst: false })
      .then(({ data }) => {
        setSteps((data as PlaybookStep[]) ?? [])
        setLoading(false)
      })
  useEffect(() => {
    load()
  }, [])

  const shown = useMemo(() => steps.filter((s) => s.brand === brand), [steps, brand])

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
          <h1 className="text-2xl font-semibold text-ink">Workflow Playbook</h1>
          <p className="mt-1 text-sm text-muted">
            The exact weekly process per client so anyone can run the work. One row per step.
          </p>
        </div>
        <Button onClick={() => setEditing({ brand, step_order: (shown.length + 1) })}>
          <Plus size={16} /> New step
        </Button>
      </div>

      <div className="mb-5 flex flex-wrap gap-1 rounded-[10px] border border-border bg-surface-2 p-1 w-fit">
        {BRANDS.map((b) => (
          <button
            key={b}
            onClick={() => setBrand(b)}
            className={`rounded-lg px-4 py-1.5 text-[13px] font-semibold transition-colors ${
              brand === b ? 'bg-surface text-ink shadow-[var(--shadow-sm)]' : 'text-muted hover:text-ink'
            }`}
          >
            {b}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={28} />}
          title="No steps yet"
          sub={`Document the ${brand} weekly workflow.`}
          action={<Button onClick={() => setEditing({ brand, step_order: 1 })}><Plus size={16} /> New step</Button>}
        />
      ) : (
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pb-2">
          {shown.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setEditing(s)}
              className="flex w-full items-start gap-3 rounded-xl border border-border bg-surface p-4 text-left shadow-[var(--shadow-sm)] transition-all hover:border-accent/50"
            >
              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-2 text-[13px] font-semibold text-muted">
                {s.step_order ?? i + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 text-sm font-semibold text-ink">{s.name}</div>
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  {s.stage && <Badge tone="accent">{s.stage}</Badge>}
                  {s.owner && <Badge tone="neutral">{s.owner}</Badge>}
                  {s.tool && <Badge tone="info">{s.tool}</Badge>}
                  {s.cadence && <Badge tone="warn">{s.cadence}</Badge>}
                </div>
                {s.how_to && <div className="text-[13px] text-muted">{s.how_to}</div>}
                {s.where_link && (
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-medium text-accent">
                    <ExternalLink size={12} /> {s.where_link}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {editing && (
        <StepForm step={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}

function StepForm({
  step,
  onClose,
  onSaved,
}: {
  step: Partial<PlaybookStep>
  onClose: () => void
  onSaved: () => void
}) {
  const [f, setF] = useState<Partial<PlaybookStep>>(step)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const isNew = !step.id
  const set = (k: keyof PlaybookStep, v: unknown) => setF((p) => ({ ...p, [k]: v }))

  const save = async () => {
    if (!f.name?.trim()) return setErr('Step name is required.')
    setBusy(true)
    setErr(null)
    const payload = {
      brand: f.brand || null,
      name: f.name,
      step_order: f.step_order ? Number(f.step_order) : null,
      stage: f.stage || null,
      owner: f.owner || null,
      tool: f.tool || null,
      cadence: f.cadence || null,
      where_link: f.where_link || null,
      how_to: f.how_to || null,
    }
    const res = isNew
      ? await supabase.from('playbook_steps').insert(payload)
      : await supabase.from('playbook_steps').update(payload).eq('id', step.id!)
    setBusy(false)
    if (res.error) return setErr(res.error.message)
    onSaved()
  }

  const del = async () => {
    if (!step.id || !confirm('Delete this step?')) return
    setBusy(true)
    const { error } = await supabase.from('playbook_steps').delete().eq('id', step.id)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={isNew ? 'New step' : f.name || 'Step'}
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
        <Field label="Step name">
          <Input value={f.name ?? ''} onChange={(e) => set('name', e.target.value)} />
        </Field>
        <Field label="Order">
          <Input type="number" value={f.step_order ?? ''} onChange={(e) => set('step_order', e.target.value)} />
        </Field>
        <Field label="Stage">
          <Select value={f.stage ?? ''} onChange={(e) => set('stage', e.target.value)}>
            <option value="">—</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Owner">
          <Input value={f.owner ?? ''} onChange={(e) => set('owner', e.target.value)} placeholder="Nick, Craig, D'Shea…" />
        </Field>
        <Field label="Tool">
          <Select value={f.tool ?? ''} onChange={(e) => set('tool', e.target.value)}>
            <option value="">—</option>
            {TOOLS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </Select>
        </Field>
        <Field label="Cadence">
          <Select value={f.cadence ?? ''} onChange={(e) => set('cadence', e.target.value)}>
            <option value="">—</option>
            {CADENCES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="mt-4 grid gap-4">
        <Field label="Where it lives (link)">
          <Input value={f.where_link ?? ''} onChange={(e) => set('where_link', e.target.value)} />
        </Field>
        <Field label="How-to">
          <Textarea rows={4} value={f.how_to ?? ''} onChange={(e) => set('how_to', e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
