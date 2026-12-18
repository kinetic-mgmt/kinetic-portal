import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { CalendarDays, Check, ExternalLink, FolderOpen, History, Mic, Play, RotateCcw, X } from 'lucide-react'
import {
  bucket,
  decide,
  HOSTS,
  LISTEN,
  loadShow,
  OS,
  setShowStatus,
  SOCIALS,
  STATUS_STEPS,
  type Decision,
  type Host,
  type OsrItem,
  type OsrLoad,
  type ShowStatus,
} from '../lib/offscript'
import { Spinner } from '../components/ui'

// Off Script brand type. Loaded once, only on this page.
function useShowFonts() {
  useEffect(() => {
    const id = 'offscript-fonts'
    if (document.getElementById(id)) return
    const l = document.createElement('link')
    l.id = id
    l.rel = 'stylesheet'
    l.href =
      'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@1,700&family=Poppins:wght@400;500;600&display=swap'
    document.head.appendChild(l)
  }, [])
}

const TITLE = { fontFamily: '"Playfair Display", Georgia, serif', fontStyle: 'italic', fontWeight: 700 } as const
const BODY = { fontFamily: 'Poppins, "Inter Variable", system-ui, sans-serif' } as const

type Tab = 'approvals' | 'episodes' | 'files' | 'schedule' | 'socials'
const TABS: { key: Tab; label: string }[] = [
  { key: 'approvals', label: 'Approvals' },
  { key: 'episodes', label: 'Episodes' },
  { key: 'files', label: 'Files' },
  { key: 'schedule', label: 'Schedule' },
  { key: 'socials', label: 'Socials' },
]

const KIND_LABEL: Record<string, string> = { reel: 'Reel', graphic: 'Graphic', cover: 'Cover', episode: 'Episode', logo: 'Logo' }
const ACTION_LABEL: Record<string, string> = {
  approve: 'Approved',
  revise: 'Asked for revisions',
  reject: 'Rejected',
  upload: 'Shared',
  archive: 'Archived',
  unarchive: 'Restored',
}

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
function fmtWhen(s: string) {
  return new Date(s).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  })
}

/** The whole Off Script area. `previewAs` is for Craig: shows exactly what one host sees, read only. */
export function OffScript({ previewAs, fixture }: { previewAs?: Host; fixture?: Host }) {
  useShowFonts()
  const [data, setData] = useState<OsrLoad | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('approvals')

  const load = () =>
    (import.meta.env.DEV && fixture
      ? fetch(`${import.meta.env.BASE_URL}__fixtures/osr_${fixture}.json`).then((r) => r.json() as Promise<OsrLoad>)
      : loadShow(previewAs)
    )
      .then((d) => {
        setData(d)
        setErr(null)
      })
      .catch((e: Error) => setErr(e.message))

  useEffect(() => {
    setData(null)
    load()
  }, [previewAs, fixture])

  if (err)
    return (
      <Shell>
        <div className="mx-auto max-w-md py-16 text-center">
          <h2 style={TITLE} className="text-[26px]">
            Off Script
          </h2>
          <p className="mt-3 text-[15px]" style={{ color: OS.muted }}>
            {err}
          </p>
        </div>
      </Shell>
    )
  if (!data)
    return (
      <Shell>
        <div className="grid place-items-center py-24">
          <Spinner className="h-7 w-7" />
        </div>
      </Shell>
    )

  const me = data.me.role === 'admin' ? null : (data.me.role as Host)
  const readOnly = data.me.previewing || !me

  const replace = (it: OsrItem) => setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === it.id ? it : x)) } : d))

  return (
    <Shell>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-[0.14em]" style={{ color: OS.coral }}>
            Your show
          </div>
          <h1 style={TITLE} className="mt-1 text-[34px] leading-tight sm:text-[40px]">
            Off Script
          </h1>
        </div>
        <HostPair />
      </header>

      {data.me.previewing && (
        <div className="mt-4 rounded-xl border px-4 py-2.5 text-[13px]" style={{ borderColor: OS.line, background: OS.card }}>
          Preview: this is exactly what {data.me.name} sees. Buttons are turned off.
          {!data.portal_enabled && ' The hosts cannot open this page yet.'}
        </div>
      )}

      <nav className="mt-6 flex gap-1 overflow-x-auto border-b" style={{ borderColor: OS.line }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className="-mb-px whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[14px] font-medium transition-colors"
            style={{
              borderColor: tab === t.key ? OS.coral : 'transparent',
              color: tab === t.key ? OS.ink : OS.muted,
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        {tab === 'approvals' && <Approvals data={data} me={me} readOnly={readOnly} onChange={replace} />}
        {tab === 'episodes' && <Episodes data={data} canEdit={data.me.is_admin && !data.me.previewing} onChange={load} />}
        {tab === 'files' && <Files data={data} />}
        {tab === 'schedule' && <Schedule data={data} />}
        {tab === 'socials' && <Socials />}
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-full px-4 py-6 sm:px-8 sm:py-8" style={{ ...BODY, background: OS.cream, color: OS.ink }}>
      <div className="mx-auto max-w-5xl">{children}</div>
    </div>
  )
}

function HostPair() {
  return (
    <div className="flex items-center gap-2">
      {HOSTS.map((h) => (
        <span
          key={h.key}
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold text-white"
          style={{ background: h.color }}
        >
          <Mic size={13} /> {h.name}
        </span>
      ))}
    </div>
  )
}

/* ---------------- Approvals ---------------- */

type Filter = 'mine' | 'hers' | 'kinetic' | 'approved' | 'all'

function Approvals({
  data,
  me,
  readOnly,
  onChange,
}: {
  data: OsrLoad
  me: Host | null
  readOnly: boolean
  onChange: (it: OsrItem) => void
}) {
  const viewer: Host = me ?? 'brooke'
  const other = HOSTS.find((h) => h.key !== viewer)!
  const counts = useMemo(() => {
    const c = { mine: 0, hers: 0, kinetic: 0, approved: 0 }
    data.items.forEach((it) => c[bucket(it, viewer)]++)
    return c
  }, [data.items, viewer])
  const [filter, setFilter] = useState<Filter>(counts.mine ? 'mine' : 'all')
  const shown = data.items.filter((it) => filter === 'all' || bucket(it, viewer) === filter)

  const chips: { key: Filter; label: string; n: number }[] = [
    { key: 'mine', label: 'Waiting on you', n: counts.mine },
    { key: 'hers', label: `Waiting on ${other.name}`, n: counts.hers },
    { key: 'kinetic', label: 'With Kinetic', n: counts.kinetic },
    { key: 'approved', label: 'Approved', n: counts.approved },
    { key: 'all', label: 'Everything', n: data.items.length },
  ]

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {chips.slice(0, 4).map((c) => (
          <button
            key={c.key}
            onClick={() => setFilter(c.key)}
            className="rounded-2xl border p-4 text-left transition-shadow hover:shadow-sm"
            style={{ background: OS.card, borderColor: filter === c.key ? OS.coral : OS.line }}
          >
            <div className="text-[28px] font-semibold leading-none tnum">{c.n}</div>
            <div className="mt-1.5 text-[13px]" style={{ color: OS.muted }}>
              {c.label}
            </div>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]" style={{ color: OS.muted }}>
        <span>
          Each piece includes {data.revision_limit} revision rounds. Extra rounds are ${data.extra_round_fee} each.
        </span>
        <button className="ml-auto underline underline-offset-2" onClick={() => setFilter('all')}>
          Show everything ({data.items.length})
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {shown.length === 0 ? (
          <div className="rounded-2xl border px-5 py-10 text-center text-[14px]" style={{ background: OS.card, borderColor: OS.line, color: OS.muted }}>
            {filter === 'mine' ? 'Nothing is waiting on you right now.' : 'Nothing here right now.'}
          </div>
        ) : (
          shown.map((it) => <ItemCard key={it.id} it={it} me={me} readOnly={readOnly} fee={data.extra_round_fee} onChange={onChange} />)
        )}
      </div>
    </div>
  )
}

function DecisionPill({ d }: { d: Decision }) {
  const map: Record<string, { label: string; bg: string; fg: string }> = {
    approve: { label: 'Approved', bg: '#DDEFE3', fg: '#1F6B3D' },
    revise: { label: 'Asked for revisions', bg: '#FBE7D9', fg: '#A24A1E' },
    reject: { label: 'Rejected', bg: '#F6DADA', fg: '#9B1C1C' },
  }
  const m = d ? map[d] : { label: 'Not yet', bg: '#EFE7DA', fg: OS.muted }
  return (
    <span className="inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: m.bg, color: m.fg }}>
      {m.label}
    </span>
  )
}

function ItemCard({ it, me, readOnly, fee, onChange }: { it: OsrItem; me: Host | null; readOnly: boolean; fee: number; onChange: (it: OsrItem) => void }) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<null | 'revise' | 'reject'>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const locked = it.status === 'approved'

  const act = async (action: 'approve' | 'revise' | 'reject') => {
    setBusy(true)
    setErr(null)
    try {
      const next = await decide(it.id, it.current.id, action, action === 'approve' ? '' : note)
      onChange(next)
      setMode(null)
      setNote('')
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const statusLine =
    it.status === 'approved'
      ? { text: 'Approved by both of you', color: '#1F6B3D' }
      : it.status === 'changes'
        ? { text: 'Kinetic is making changes', color: '#A24A1E' }
        : { text: 'Waiting on approval', color: OS.muted }

  return (
    <div
      className="rounded-2xl border"
      style={{ background: OS.card, borderColor: it.over_limit ? '#D9534F' : OS.line }}
    >
      <div className="flex flex-wrap items-start gap-4 p-4 sm:p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[12px]" style={{ color: OS.muted }}>
            <span className="font-semibold uppercase tracking-wider">{KIND_LABEL[it.kind] ?? it.kind}</span>
            <span>Version {it.current.version_no}</span>
            <span>Shared {fmtDate(it.current.created_at)}</span>
          </div>
          <div className="mt-1 text-[17px] font-semibold">{it.title}</div>
          {it.description && (
            <div className="mt-1 text-[13px]" style={{ color: OS.muted }}>
              {it.description}
            </div>
          )}
          <div className="mt-2 text-[13px] font-medium" style={{ color: statusLine.color }}>
            {statusLine.text}
          </div>
        </div>
        <a
          href={it.current.preview_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold text-white"
          style={{ background: OS.coral }}
        >
          <Play size={14} /> Open preview
        </a>
      </div>

      {/* Both hosts, side by side, always the same size. */}
      <div className="grid grid-cols-2 border-t" style={{ borderColor: OS.line }}>
        {HOSTS.map((h, i) => (
          <div key={h.key} className={`p-4 sm:px-5 ${i === 0 ? 'border-r' : ''}`} style={{ borderColor: OS.line }}>
            <div className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: h.color }}>
              {h.name}
            </div>
            <div className="mt-1.5">
              <DecisionPill d={it[h.key]} />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t px-4 py-3 sm:px-5" style={{ borderColor: OS.line }}>
        <span className="text-[13px]" style={{ color: it.over_limit ? '#B42318' : OS.muted }}>
          Revisions used: {it.rounds_used} of {it.rounds_limit}
          {it.extra_rounds > 0 && `, ${it.extra_rounds} extra round${it.extra_rounds > 1 ? 's' : ''} at $${it.extra_fee} total`}
        </span>
        <button className="ml-auto inline-flex items-center gap-1.5 text-[13px] font-medium" style={{ color: OS.muted }} onClick={() => setOpen((o) => !o)}>
          <History size={14} /> {open ? 'Hide history' : 'History'}
        </button>
        {me && !readOnly && !locked && !mode && (
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <HostButton color="#1F6B3D" onClick={() => act('approve')} disabled={busy || it[me] === 'approve'}>
              <Check size={14} /> {it[me] === 'approve' ? 'You approved' : 'Approve'}
            </HostButton>
            <HostButton color="#A24A1E" outline onClick={() => setMode('revise')} disabled={busy}>
              <RotateCcw size={14} /> Request revisions
            </HostButton>
            <HostButton color="#9B1C1C" outline onClick={() => setMode('reject')} disabled={busy}>
              <X size={14} /> Reject
            </HostButton>
          </div>
        )}
        {readOnly && !locked && (
          <span className="w-full text-[12px] sm:w-auto" style={{ color: OS.muted }}>
            Approve, Request revisions and Reject appear here for each host.
          </span>
        )}
      </div>

      {mode && (
        <div className="border-t px-4 py-4 sm:px-5" style={{ borderColor: OS.line }}>
          <label className="text-[13px] font-medium">
            {mode === 'revise' ? 'What should we change?' : 'Why are you rejecting this?'}
          </label>
          <textarea
            className="mt-2 w-full rounded-xl border bg-white p-3 text-[14px] outline-none"
            style={{ borderColor: OS.line }}
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Your note goes straight to Kinetic"
          />
          {it.rounds_used >= it.rounds_limit && !it.current_has_changes && (
            <div className="mt-2 text-[13px]" style={{ color: '#B42318' }}>
              Heads up: this would be round {it.rounds_used + 1}, past the {it.rounds_limit} included. Extra rounds are ${fee} each.
            </div>
          )}
          <div className="mt-3 flex gap-2">
            <HostButton color={mode === 'revise' ? '#A24A1E' : '#9B1C1C'} onClick={() => act(mode)} disabled={busy || !note.trim()}>
              {mode === 'revise' ? 'Send revision request' : 'Reject'}
            </HostButton>
            <HostButton color={OS.muted} outline onClick={() => setMode(null)} disabled={busy}>
              Cancel
            </HostButton>
          </div>
        </div>
      )}
      {err && (
        <div className="border-t px-4 py-3 text-[13px] sm:px-5" style={{ borderColor: OS.line, color: '#B42318' }}>
          {err}
        </div>
      )}

      {open && (
        <div className="border-t px-4 py-4 sm:px-5" style={{ borderColor: OS.line }}>
          <ul className="space-y-2.5">
            {it.events.map((e) => {
              const host = HOSTS.find((h) => h.key === e.actor_role)
              return (
                <li key={e.id} className="text-[13px]">
                  <span className="font-semibold" style={{ color: host?.color ?? OS.ink }}>
                    {host ? host.name : 'Kinetic'}
                  </span>{' '}
                  <span>{(ACTION_LABEL[e.action] ?? e.action).toLowerCase()}</span>
                  {e.version_no != null && (
                    <span style={{ color: OS.muted }}>
                      {e.action === 'upload' ? ' ' : ' on '}version {e.version_no}
                    </span>
                  )}
                  <span style={{ color: OS.muted }}>, {fmtWhen(e.created_at)}</span>
                  {e.note && (
                    <div className="mt-0.5 rounded-lg px-3 py-1.5" style={{ background: OS.cream }}>
                      {e.note}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {it.versions.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
              {it.versions.map((v) => (
                <a key={v.id} href={v.preview_url} target="_blank" rel="noreferrer" className="underline underline-offset-2" style={{ color: OS.muted }}>
                  Version {v.version_no}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function HostButton({
  children,
  color,
  outline,
  ...p
}: { children: ReactNode; color: string; outline?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-opacity disabled:opacity-50"
      style={outline ? { color, border: `1.5px solid ${color}`, background: 'transparent' } : { background: color, color: '#fff' }}
    >
      {children}
    </button>
  )
}

/* ---------------- Episodes ---------------- */

function Steps({ status }: { status: ShowStatus }) {
  const at = STATUS_STEPS.findIndex((s) => s.key === status)
  return (
    <ol className="mt-4 grid grid-cols-5 gap-2">
      {STATUS_STEPS.map((s, i) => (
        <li key={s.key}>
          <div className="h-1.5 rounded-full" style={{ background: i <= at ? OS.coral : OS.line }} />
          <div className="mt-2 text-[12px] leading-tight" style={{ color: i === at ? OS.ink : OS.muted, fontWeight: i === at ? 600 : 400 }}>
            {s.label}
          </div>
        </li>
      ))}
    </ol>
  )
}

function Episodes({ data, canEdit, onChange }: { data: OsrLoad; canEdit: boolean; onChange: () => void }) {
  const rows: { key: 'ep1_status' | 'trailer_status'; title: string; sub: string }[] = [
    { key: 'ep1_status', title: 'Episode 1', sub: 'The full first episode' },
    { key: 'trailer_status', title: 'Trailer', sub: 'The show trailer' },
  ]
  return (
    <div className="space-y-4">
      {rows.map((r) => (
        <div key={r.key} className="rounded-2xl border p-5" style={{ background: OS.card, borderColor: OS.line }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div style={TITLE} className="text-[22px]">
                {r.title}
              </div>
              <div className="text-[13px]" style={{ color: OS.muted }}>
                {r.sub}
              </div>
            </div>
            {canEdit && (
              <select
                className="rounded-full border bg-white px-3 py-1.5 text-[13px]"
                style={{ borderColor: OS.line }}
                value={data.show[r.key]}
                onChange={(e) => setShowStatus(r.key, e.target.value as ShowStatus).then(onChange)}
              >
                {STATUS_STEPS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            )}
          </div>
          <Steps status={data.show[r.key]} />
        </div>
      ))}

      <div className="rounded-2xl border p-5" style={{ background: OS.card, borderColor: OS.line }}>
        <div style={TITLE} className="text-[22px]">
          Where to listen
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {LISTEN.map((l) => (
            <LinkRow key={l.name} href={l.url} label={l.name} />
          ))}
        </div>
      </div>
    </div>
  )
}

function LinkRow({ href, label, sub, icon }: { href: string; label: string; sub?: string; icon?: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3 transition-shadow hover:shadow-sm"
      style={{ borderColor: OS.line }}
    >
      {icon}
      <div className="min-w-0 flex-1">
        <div className="text-[14px] font-semibold">{label}</div>
        {sub && (
          <div className="truncate text-[12px]" style={{ color: OS.muted }}>
            {sub}
          </div>
        )}
      </div>
      <ExternalLink size={15} style={{ color: OS.muted }} />
    </a>
  )
}

/* ---------------- Files, Schedule, Socials ---------------- */

function Files({ data }: { data: OsrLoad }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {data.show.files.map((f) => (
        <LinkRow key={f.url} href={f.url} label={f.name} sub={f.note} icon={<FolderOpen size={18} style={{ color: OS.coral }} />} />
      ))}
      <div className="text-[12px] sm:col-span-2" style={{ color: OS.muted }}>
        Files open in the shared Google Drive folder for the show.
      </div>
    </div>
  )
}

function Schedule({ data }: { data: OsrLoad }) {
  const now = Date.now()
  const upcoming = data.show.schedule
    .filter((s) => new Date(s.starts_at).getTime() > now - 2 * 3600_000)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  if (!upcoming.length)
    return (
      <div className="rounded-2xl border px-5 py-10 text-center text-[14px]" style={{ background: OS.card, borderColor: OS.line, color: OS.muted }}>
        Nothing on the calendar yet. Kinetic adds recording days and meetings here.
      </div>
    )
  return (
    <div className="space-y-3">
      {upcoming.map((s) => (
        <div key={s.starts_at + s.title} className="flex items-center gap-4 rounded-2xl border p-5" style={{ background: OS.card, borderColor: OS.line }}>
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white" style={{ background: OS.coral }}>
            <CalendarDays size={20} />
          </div>
          <div>
            <div className="text-[16px] font-semibold">{s.title}</div>
            <div className="text-[13px]" style={{ color: OS.muted }}>
              {fmtWhen(s.starts_at)}
              {s.where ? `, ${s.where}` : ''}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function Socials() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {SOCIALS.map((s) => (
        <LinkRow key={s.name} href={s.url} label={s.name} sub={s.handle} />
      ))}
    </div>
  )
}

/** Craig's view inside the staff portal: preview each host's page, set episode status. */
export function OffScriptAdmin() {
  const [as, setAs] = useState<Host>('brooke')
  return (
    <div className="-m-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-6 py-3 text-[13px]">
        <span className="font-medium text-ink">Preview as</span>
        {HOSTS.map((h) => (
          <button
            key={h.key}
            onClick={() => setAs(h.key)}
            className="rounded-full px-3 py-1 font-semibold"
            style={as === h.key ? { background: h.color, color: '#fff' } : { border: `1px solid ${h.color}`, color: h.color }}
          >
            {h.name}
          </button>
        ))}
        <span className="ml-auto text-muted">Hosts sign in to the portal and land on this page.</span>
      </div>
      <OffScript previewAs={as} />
    </div>
  )
}
