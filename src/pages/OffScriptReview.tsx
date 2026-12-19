import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Spinner } from '../components/ui'

/**
 * Craig's admin view of the Off Script review: every piece, what each host decided, notes, history,
 * and the tools to add pieces, post new versions and archive. Same data and history as the
 * offscriptpodco.com/review admin link, reached through the signed in osr_admin_* functions.
 * Wears the Off Script look (cream, teal, raspberry), never the Kinetic dark theme.
 */

type Decision = 'approve' | 'revise' | 'reject' | null
type Version = { id: number; version_no: number; preview_url: string; note: string; created_at: string }
type Ev = { id: number; version_no: number | null; actor_role: string; actor_name: string; action: string; note: string; created_at: string }
type Item = {
  id: number; title: string; kind: string; description: string; created_at: string; archived: boolean
  status: 'approved' | 'changes' | 'waiting'; brooke: Decision; robin: Decision
  rounds_used: number; rounds_limit: number; over_limit: boolean; extra_rounds: number; extra_fee: number
  current: Version; versions: Version[]; events: Ev[]
}
type LogEv = Ev & { item_id: number | null; item_title: string | null }
type Data = { portal_enabled: boolean; revision_limit: number; extra_round_fee: number; items: Item[]; log: LogEv[] }

const KIND: Record<string, string> = { reel: 'Reel', cover: 'Cover', graphic: 'Graphic', episode: 'Full episode' }
const ACT: Record<string, string> = {
  upload: 'shared', approve: 'approved', revise: 'asked for revisions', reject: 'rejected',
  archive: 'archived', unarchive: 'brought back', setting: 'changed a setting',
}
const FILTERS = [
  { key: 'open', label: 'Open' },
  { key: 'changes', label: 'Revisions requested' },
  { key: 'waiting', label: 'Waiting on hosts' },
  { key: 'approved', label: 'Approved' },
  { key: 'all', label: 'All' },
  { key: 'archived', label: 'Archived' },
] as const
type FilterKey = (typeof FILTERS)[number]['key']

const when = (d: string) =>
  new Date(d).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

function matches(it: Item, f: FilterKey) {
  if (f === 'archived') return it.archived
  if (it.archived) return false
  if (f === 'open') return it.status !== 'approved'
  if (f === 'all') return true
  return it.status === f
}

function Decided({ who, d }: { who: 'brooke' | 'robin'; d: Decision }) {
  const label = d === 'approve' ? 'Approved' : d === 'revise' ? 'Asked for revisions' : d === 'reject' ? 'Rejected' : 'Not reviewed yet'
  return (
    <div className={`osa-host ${who}`}>
      <div className="osa-host-name">{who === 'brooke' ? 'Brooke' : 'Robin'}</div>
      <div className={`osa-dec ${d ?? 'none'}`}>{label}</div>
    </div>
  )
}

function StatusPill({ it }: { it: Item }) {
  if (it.archived) return <span className="osa-pill arch">Archived</span>
  if (it.status === 'approved') return <span className="osa-pill ok">Approved by both</span>
  if (it.status === 'changes') return <span className="osa-pill warn">Revisions requested</span>
  return <span className="osa-pill wait">Waiting on hosts</span>
}

export function OffScriptReview() {
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterKey>('open')
  const [open, setOpen] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)

  const load = async () => {
    const { data: d, error } = await supabase.rpc('osr_admin_load')
    if (error) setErr(error.message)
    else setData(d as Data)
  }
  useEffect(() => {
    load()
  }, [])

  const counts = useMemo(() => {
    const c: Record<FilterKey, number> = { open: 0, changes: 0, waiting: 0, approved: 0, all: 0, archived: 0 }
    for (const it of data?.items ?? []) for (const f of FILTERS) if (matches(it, f.key)) c[f.key]++
    return c
  }, [data])

  if (err) return <div className="p-8 text-sm text-red-400">{err}</div>
  if (!data)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const shown = data.items.filter((it) => matches(it, filter))
  const decided = data.log.filter((e) => ['approve', 'revise', 'reject'].includes(e.action)).slice(0, 12)

  return (
    <div className="osa">
      <style>{CSS}</style>
      <header className="osa-head">
        <div>
          <div className="osa-brand">Off Script</div>
          <div className="osa-sub">Review room, Kinetic admin</div>
        </div>
        <div className="osa-head-links">
          <a href={import.meta.env.BASE_URL + 'client/client.html?as=brooke'}>See Brooke's portal</a>
          <a href={import.meta.env.BASE_URL + 'client/client.html?as=robin'}>See Robin's portal</a>
        </div>
      </header>

      <div className="osa-wrap">
        <h1 className="osa-h1">Every piece, both hosts</h1>
        <p className="osa-lead">
          What Brooke and Robin have seen, decided and said. Their show page is{' '}
          <b>{data.portal_enabled ? 'open' : 'not open yet'}</b>. Nothing here is ever deleted.
        </p>

        <div className="osa-stats">
          <button onClick={() => setFilter('changes')}><b className="warn">{counts.changes}</b><span>Revisions requested</span></button>
          <button onClick={() => setFilter('waiting')}><b>{counts.waiting}</b><span>Waiting on hosts</span></button>
          <button onClick={() => setFilter('approved')}><b className="ok">{counts.approved}</b><span>Approved by both</span></button>
          <button onClick={() => setFilter('archived')}><b className="muted">{counts.archived}</b><span>Archived</span></button>
        </div>

        <div className="osa-filters">
          {FILTERS.map((f) => (
            <button key={f.key} className={filter === f.key ? 'on' : ''} onClick={() => setFilter(f.key)}>
              {f.label} <span>{counts[f.key]}</span>
            </button>
          ))}
          <button className="osa-add-btn" onClick={() => setAdding((a) => !a)}>{adding ? 'Close' : 'Add something for review'}</button>
        </div>

        {adding && <AddItem onDone={() => { setAdding(false); load() }} />}

        <div className="osa-grid">
          <div className="osa-list">
            {shown.length === 0 && <div className="osa-empty">Nothing here right now.</div>}
            {shown.map((it) => (
              <div key={it.id} className={`osa-card ${open === it.id ? 'is-open' : ''}`}>
                <button className="osa-card-top" onClick={() => setOpen(open === it.id ? null : it.id)}>
                  <div className="osa-card-main">
                    <div className="osa-kind">{KIND[it.kind] ?? it.kind} · Version {it.current.version_no}</div>
                    <div className="osa-title">{it.title}</div>
                    <div className="osa-meta">
                      <StatusPill it={it} />
                      <span>Revisions {it.rounds_used} of {it.rounds_limit}</span>
                      {it.extra_fee > 0 && <span className="osa-fee">Extra rounds: ${it.extra_fee}</span>}
                    </div>
                  </div>
                  <div className="osa-hosts">
                    <Decided who="brooke" d={it.brooke} />
                    <Decided who="robin" d={it.robin} />
                  </div>
                </button>
                {open === it.id && <ItemDetail it={it} onChanged={load} />}
              </div>
            ))}
          </div>

          <aside className="osa-side">
            <div className="osa-panel">
              <div className="osa-panel-h">Latest decisions</div>
              {decided.length === 0 && <div className="osa-muted">No decisions yet.</div>}
              {decided.map((e) => (
                <div key={e.id} className="osa-log">
                  <b className={e.actor_role}>{e.actor_name}</b> {ACT[e.action] ?? e.action}{' '}
                  <span className="osa-log-item">{e.item_title}</span>
                  {e.note && <div className="osa-note">"{e.note}"</div>}
                  <div className="osa-when">{when(e.created_at)}</div>
                </div>
              ))}
            </div>
            <Settings limit={data.revision_limit} fee={data.extra_round_fee} onChanged={load} />
          </aside>
        </div>
      </div>
    </div>
  )
}

function ItemDetail({ it, onChanged }: { it: Item; onChanged: () => void }) {
  const [url, setUrl] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const addVersion = async () => {
    setBusy(true); setMsg(null)
    const { error } = await supabase.rpc('osr_admin_add_version', { p_item: it.id, p_preview_url: url.trim(), p_note: note.trim() })
    setBusy(false)
    if (error) return setMsg(error.message)
    setUrl(''); setNote(''); onChanged()
  }
  const archive = async (v: boolean) => {
    if (!confirm(v ? 'Archive this piece? The hosts will stop seeing it. History is kept.' : 'Bring this piece back for the hosts?')) return
    setBusy(true)
    const { error } = await supabase.rpc('osr_admin_set_archived', { p_item: it.id, p_archived: v })
    setBusy(false)
    if (error) return setMsg(error.message)
    onChanged()
  }

  return (
    <div className="osa-detail">
      {it.description && <p className="osa-desc">{it.description}</p>}
      <a className="osa-link" href={it.current.preview_url} target="_blank" rel="noopener">
        Open version {it.current.version_no}
      </a>
      {it.current.note && <div className="osa-from"><b>Your note:</b> {it.current.note}</div>}

      <div className="osa-panel-h">History</div>
      <div className="osa-hist">
        {it.events.map((e) => (
          <div key={e.id} className="osa-log">
            <b className={e.actor_role}>{e.actor_name}</b> {ACT[e.action] ?? e.action}
            {e.version_no ? ` version ${e.version_no}` : ''}
            {e.note && <div className="osa-note">"{e.note}"</div>}
            <div className="osa-when">{when(e.created_at)}</div>
          </div>
        ))}
      </div>

      {!it.archived && (
        <div className="osa-form">
          <div className="osa-panel-h">Post a new version</div>
          <input placeholder="Preview link (Google Drive or https link)" value={url} onChange={(e) => setUrl(e.target.value)} />
          <input placeholder="Note to Brooke and Robin (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="osa-row">
            <button className="osa-primary" disabled={busy || !url.trim()} onClick={addVersion}>Post version {it.versions.length + 1}</button>
            <button className="osa-quiet" disabled={busy} onClick={() => archive(true)}>Archive</button>
          </div>
        </div>
      )}
      {it.archived && (
        <div className="osa-row"><button className="osa-quiet" disabled={busy} onClick={() => archive(false)}>Bring back</button></div>
      )}
      {msg && <div className="osa-err">{msg}</div>}
    </div>
  )
}

function AddItem({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ title: '', kind: 'reel', url: '', desc: '', note: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const save = async () => {
    setBusy(true); setMsg(null)
    const { error } = await supabase.rpc('osr_admin_add_item', {
      p_title: f.title.trim(), p_kind: f.kind, p_preview_url: f.url.trim(), p_description: f.desc.trim(), p_note: f.note.trim(),
    })
    setBusy(false)
    if (error) return setMsg(error.message)
    onDone()
  }
  return (
    <div className="osa-panel osa-form">
      <div className="osa-panel-h">Add something for review</div>
      <div className="osa-two">
        <input placeholder="Title" value={f.title} onChange={set('title')} />
        <select value={f.kind} onChange={set('kind')}>
          <option value="reel">Reel</option>
          <option value="cover">Cover</option>
          <option value="graphic">Graphic</option>
          <option value="episode">Full episode</option>
        </select>
      </div>
      <input placeholder="Preview link (Google Drive or https link)" value={f.url} onChange={set('url')} />
      <div className="osa-two">
        <input placeholder="Short description (optional)" value={f.desc} onChange={set('desc')} />
        <input placeholder="Note to Brooke and Robin (optional)" value={f.note} onChange={set('note')} />
      </div>
      <div className="osa-row">
        <button className="osa-primary" disabled={busy || !f.title.trim() || !f.url.trim()} onClick={save}>Add for review</button>
      </div>
      {msg && <div className="osa-err">{msg}</div>}
    </div>
  )
}

function Settings({ limit, fee, onChanged }: { limit: number; fee: number; onChanged: () => void }) {
  const [l, setL] = useState(String(limit))
  const [f, setFee] = useState(String(fee))
  const [msg, setMsg] = useState<string | null>(null)
  const save = async (which: 'limit' | 'fee') => {
    setMsg(null)
    const { error } = which === 'limit'
      ? await supabase.rpc('osr_admin_set_limit', { p_limit: Number(l) })
      : await supabase.rpc('osr_admin_set_fee', { p_fee: Number(f) })
    if (error) return setMsg(error.message)
    setMsg('Saved.'); onChanged()
  }
  return (
    <div className="osa-panel osa-form">
      <div className="osa-panel-h">Settings</div>
      <label>Included revision rounds per piece</label>
      <div className="osa-row"><input type="number" value={l} onChange={(e) => setL(e.target.value)} /><button className="osa-quiet" onClick={() => save('limit')}>Save</button></div>
      <label>Fee per extra round ($)</label>
      <div className="osa-row"><input type="number" value={f} onChange={(e) => setFee(e.target.value)} /><button className="osa-quiet" onClick={() => save('fee')}>Save</button></div>
      {msg && <div className="osa-muted">{msg}</div>}
    </div>
  )
}

const CSS = `
.osa{min-height:100%;background:#F7F0E4;color:#1F2A2C;font-family:Poppins,system-ui,sans-serif}
.osa-head{background:#0E4F55;border-bottom:5px solid #C0275F;padding:18px 28px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
.osa-brand{font-family:'Playfair Display',Georgia,serif;font-style:italic;font-weight:700;font-size:28px;color:#F7F0E4;line-height:1}
.osa-sub{font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#cfe1df;margin-top:4px}
.osa-head-links{display:flex;gap:10px;flex-wrap:wrap}
.osa-head-links a{color:#F7F0E4;border:1px solid rgba(247,240,228,.45);border-radius:22px;padding:7px 14px;font-size:13px;text-decoration:none}
.osa-head-links a:hover{background:rgba(247,240,228,.12)}
.osa-wrap{max-width:1200px;margin:0 auto;padding:26px 28px 60px}
.osa-h1{font-family:'Playfair Display',Georgia,serif;font-style:italic;font-weight:700;font-size:32px;color:#C0275F;margin:0}
.osa-lead{margin:6px 0 20px;color:#4a5658;font-size:14px}
.osa-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:18px}
.osa-stats button{background:#FFFDF8;border:1px solid #E6DCCB;border-radius:18px;padding:14px 16px;text-align:left;cursor:pointer}
.osa-stats b{display:block;font-family:'Playfair Display',Georgia,serif;font-size:30px;color:#0E4F55}
.osa-stats b.warn{color:#C0275F}.osa-stats b.ok{color:#2f7d4f}.osa-stats b.muted{color:#8a8f8f}
.osa-stats span{font-size:12px;color:#4a5658}
.osa-filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;align-items:center}
.osa-filters button{border:1.5px solid #0E4F55;color:#0E4F55;background:transparent;border-radius:22px;padding:6px 14px;font-size:13px;cursor:pointer}
.osa-filters button span{opacity:.7;margin-left:4px}
.osa-filters button.on{background:#0E4F55;color:#F7F0E4}
.osa-filters .osa-add-btn{margin-left:auto;background:#C0275F;border-color:#C0275F;color:#fff}
.osa-grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:18px;align-items:start}
@media (max-width:960px){.osa-grid{grid-template-columns:1fr}.osa-stats{grid-template-columns:repeat(2,1fr)}}
.osa-card{background:#FFFDF8;border:1px solid #E6DCCB;border-radius:20px;margin-bottom:12px;overflow:hidden}
.osa-card.is-open{border-color:#0E4F55}
.osa-card-top{all:unset;box-sizing:border-box;display:flex;gap:16px;width:100%;padding:16px 18px;cursor:pointer;flex-wrap:wrap}
.osa-card-main{flex:1;min-width:220px}
.osa-kind{font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#0E4F55;font-weight:600}
.osa-title{font-family:'Playfair Display',Georgia,serif;font-style:italic;font-weight:700;font-size:20px;color:#0E4F55;margin:2px 0 8px}
.osa-meta{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12px;color:#4a5658}
.osa-fee{color:#C0275F;font-weight:600}
.osa-pill{border-radius:20px;padding:3px 10px;font-size:12px;font-weight:600}
.osa-pill.ok{background:#e3f1e8;color:#2f7d4f}.osa-pill.warn{background:#f8e1ea;color:#C0275F}
.osa-pill.wait{background:#efe7d8;color:#6b5a3a}.osa-pill.arch{background:#e9e9e9;color:#666}
.osa-hosts{display:grid;grid-template-columns:1fr 1fr;gap:8px;min-width:300px}
.osa-host{border-radius:14px;padding:8px 12px;border:1.5px solid}
.osa-host.brooke{border-color:#C0275F;background:#fbeef2}.osa-host.robin{border-color:#0E4F55;background:#e8f1f0}
.osa-host-name{font-family:'Playfair Display',Georgia,serif;font-style:italic;font-weight:700;font-size:15px}
.osa-host.brooke .osa-host-name{color:#C0275F}.osa-host.robin .osa-host-name{color:#0E4F55}
.osa-dec{font-size:12px;color:#4a5658}.osa-dec.approve{color:#2f7d4f;font-weight:600}
.osa-dec.revise,.osa-dec.reject{color:#C0275F;font-weight:600}
.osa-detail{border-top:1px solid #E6DCCB;padding:16px 18px 18px}
.osa-desc{margin:0 0 10px;font-size:14px}
.osa-link{display:inline-block;color:#0E4F55;font-weight:600;font-size:14px;margin-bottom:10px}
.osa-from{border-left:3px solid #F2805F;padding:6px 12px;background:#fbf4ea;font-size:13px;margin-bottom:12px}
.osa-panel{background:#FFFDF8;border:1px solid #E6DCCB;border-radius:20px;padding:16px 18px;margin-bottom:14px}
.osa-panel-h{font-family:'Playfair Display',Georgia,serif;font-style:italic;font-weight:700;font-size:17px;color:#0E4F55;margin:10px 0 8px}
.osa-panel>.osa-panel-h:first-child{margin-top:0}
.osa-hist{max-height:280px;overflow:auto}
.osa-log{font-size:13px;padding:7px 0;border-bottom:1px solid #f0e8da}
.osa-log b.brooke{color:#C0275F}.osa-log b.robin{color:#0E4F55}.osa-log b.admin{color:#1F2A2C}
.osa-log-item{font-weight:600}
.osa-note{font-style:italic;color:#4a5658;margin-top:2px}
.osa-when{font-size:11px;color:#8a8f8f;margin-top:2px}
.osa-muted{font-size:13px;color:#8a8f8f}
.osa-empty{padding:30px;text-align:center;color:#8a8f8f}
.osa-form input,.osa-form select{width:100%;box-sizing:border-box;border:1px solid #d9cdb8;background:#fff;border-radius:12px;padding:9px 12px;font:inherit;font-size:13px;color:#1F2A2C;margin-bottom:8px}
.osa-form label{display:block;font-size:12px;color:#4a5658;margin:6px 0 4px}
.osa-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.osa-row{display:flex;gap:8px;align-items:center}
.osa-row input{margin-bottom:0}
.osa-primary{background:#0E4F55;color:#F7F0E4;border:0;border-radius:22px;padding:9px 18px;font-weight:600;font-size:13px;cursor:pointer}
.osa-quiet{background:transparent;color:#0E4F55;border:1.5px solid #0E4F55;border-radius:22px;padding:8px 16px;font-size:13px;cursor:pointer;white-space:nowrap}
.osa-primary:disabled,.osa-quiet:disabled{opacity:.45;cursor:default}
.osa-err{color:#C0275F;font-size:13px;margin-top:8px}
`
