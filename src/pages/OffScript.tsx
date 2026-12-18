import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { LogOut } from 'lucide-react'
import {
  decide,
  HOSTS,
  LISTEN,
  loadShow,
  setShowStatus,
  SOCIALS,
  STATUS_STEPS,
  type Host,
  type OsrItem,
  type OsrLoad,
  type ShowStatus,
} from '../lib/offscript'

// The Off Script look, taken from the review room page (offscriptpodco.com/review) so the hosts
// see one design everywhere. Scoped under .osr so it never touches the rest of the portal.
const CSS = `
.osr{--teal:#0E4F55;--teal-soft:#e3eeee;--rasp:#C0275F;--rasp-soft:#f6e1e8;--cream:#F7F0E4;--card:#fffdf9;--coral:#F2805F;--ink:#1d1a1c;--soft:#6b6366;--line:#e6dccb;--ok:#1f7a4d;--ok-soft:#e2f2e8;--warn:#b3261e;--warn-soft:#fbe4e1;--serif:'Playfair Display',Georgia,serif;--sans:'Poppins',system-ui,-apple-system,sans-serif;
  font-family:var(--sans);color:var(--ink);background:var(--cream);line-height:1.55;-webkit-font-smoothing:antialiased;font-size:15px;min-height:100%}
.osr *{box-sizing:border-box}
.osr a{color:var(--teal)}
.osr button,.osr textarea,.osr select{font:inherit;color:inherit}
.osr .wrap{max-width:1080px;margin:0 auto;padding:0 20px}
.osr header.top{background:var(--teal);color:var(--cream);border-bottom:6px solid var(--rasp)}
.osr header.top .bar{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:84px;flex-wrap:wrap;padding-top:12px;padding-bottom:12px}
.osr .brand{font-family:var(--serif);font-style:italic;font-weight:700;font-size:30px;line-height:1}
.osr .brand small{display:block;font-family:var(--sans);font-style:normal;font-weight:600;font-size:11.5px;letter-spacing:.18em;text-transform:uppercase;opacity:.8;margin-top:6px}
.osr .me{display:flex;align-items:center;gap:10px;font-weight:600;font-size:14px}
.osr .me .dot{width:12px;height:12px;border-radius:50%;background:var(--cream)}
.osr .me.as-brooke .dot{background:var(--rasp);box-shadow:0 0 0 2px var(--cream)}
.osr .me.as-robin .dot{background:#2fa3a8;box-shadow:0 0 0 2px var(--cream)}
.osr .me .out{display:grid;place-items:center;width:34px;height:34px;border-radius:999px;border:0;background:transparent;color:var(--cream);cursor:pointer;opacity:.8}
.osr .me .out:hover{opacity:1;background:rgba(255,255,255,.1)}
.osr nav.sections{display:flex;gap:4px;flex-wrap:wrap;padding-bottom:10px}
.osr nav.sections button{border:0;background:transparent;color:var(--cream);opacity:.75;font-weight:600;font-size:14px;padding:6px 12px;border-radius:999px;cursor:pointer}
.osr nav.sections button.on{opacity:1;background:rgba(247,240,228,.16)}
.osr main{padding:28px 0 80px}
.osr .intro{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap;margin-bottom:18px}
.osr .intro h1{font-family:var(--serif);font-style:italic;font-weight:700;font-size:clamp(30px,4vw,42px);color:var(--teal);line-height:1.1;margin:0}
.osr .intro p{color:var(--soft);max-width:560px;margin-top:6px}
.osr .tabs{display:flex;gap:6px;flex-wrap:wrap}
.osr .tabs button{border:1.5px solid var(--teal);background:transparent;color:var(--teal);border-radius:999px;padding:6px 14px;font-weight:600;font-size:13px;cursor:pointer}
.osr .tabs button.on{background:var(--teal);color:var(--cream)}
.osr .tabs .n{opacity:.7;margin-left:4px}
.osr .msg{padding:14px 18px;border-radius:10px;background:var(--card);border:1px solid var(--line);margin:16px 0}
.osr .msg.err{background:var(--warn-soft);border-color:#f0b8b2;color:var(--warn)}
.osr .toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:var(--cream);padding:10px 18px;border-radius:999px;font-weight:500;font-size:14px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:20}
.osr .toast.show{opacity:1}
.osr .item{background:var(--card);border:1px solid var(--line);border-radius:14px;margin:18px 0;overflow:hidden}
.osr .item.over{border:2px solid var(--warn)}
.osr .item .head{display:flex;justify-content:space-between;gap:16px;padding:18px 20px 12px;flex-wrap:wrap}
.osr .item h2{font-family:var(--serif);font-style:italic;font-weight:700;font-size:24px;color:var(--teal);line-height:1.15;margin:0}
.osr .meta{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px;font-size:13px;color:var(--soft)}
.osr .tag{display:inline-block;border-radius:999px;padding:2px 10px;font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;background:var(--cream);color:var(--teal);border:1px solid var(--line)}
.osr .status{align-self:flex-start;border-radius:999px;padding:6px 14px;font-weight:600;font-size:13px;white-space:nowrap}
.osr .status.approved{background:var(--ok-soft);color:var(--ok)}
.osr .status.changes{background:#fdeadf;color:#a5431f}
.osr .status.waiting{background:var(--cream);color:var(--soft);border:1px solid var(--line)}
.osr .rounds{font-weight:600;color:var(--ink)}
.osr .overflag{margin:0 20px 12px;background:var(--warn-soft);color:var(--warn);border-radius:10px;padding:10px 14px;font-weight:600;font-size:14px}
.osr .desc{padding:0 20px 12px;color:var(--soft)}
.osr .vnote{margin:0 20px 12px;padding:10px 14px;border-left:3px solid var(--coral);background:var(--cream);border-radius:4px;font-size:14px}
.osr .preview{margin:0 20px;border-radius:10px;overflow:hidden;background:#1d1a1c;position:relative}
.osr .preview iframe,.osr .preview video{display:block;width:100%;aspect-ratio:16/9;border:0;background:#1d1a1c}
.osr .preview img{display:block;max-width:100%;max-height:520px;margin:0 auto}
.osr .preview.tall iframe,.osr .preview.tall video{aspect-ratio:auto;height:min(78vh,760px);width:calc(min(78vh,760px) * 9 / 16);max-width:100%;margin:0 auto}
.osr .preview .plain{padding:36px 20px;text-align:center;color:var(--cream)}
.osr .openlink{display:inline-block;margin:8px 20px 0;font-size:13px;font-weight:600}
.osr .hosts{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:16px 20px 18px}
.osr .host{border-radius:12px;padding:14px 16px;border:1.5px solid}
.osr .host.brooke{border-color:var(--rasp);background:var(--rasp-soft)}
.osr .host.robin{border-color:var(--teal);background:var(--teal-soft)}
.osr .host .who{font-family:var(--serif);font-style:italic;font-weight:700;font-size:20px}
.osr .host.brooke .who{color:var(--rasp)} .osr .host.robin .who{color:var(--teal)}
.osr .host .state{font-weight:600;margin-top:2px}
.osr .host .state.approve{color:var(--ok)} .osr .host .state.revise{color:#a5431f} .osr .host .state.reject{color:var(--warn)} .osr .host .state.none{color:var(--soft)}
.osr .host .lastnote{margin-top:6px;font-size:14px;white-space:pre-wrap}
.osr .when{color:var(--soft);font-size:12.5px}
.osr .actions{margin-top:12px;display:flex;gap:8px;flex-wrap:wrap}
.osr .actions button,.osr .btn{border:0;border-radius:999px;padding:8px 16px;font-weight:600;font-size:14px;cursor:pointer}
.osr .b-approve{background:var(--ok);color:#fff}
.osr .b-revise{background:var(--coral);color:#fff}
.osr .b-reject{background:transparent;color:var(--warn);border:1.5px solid var(--warn)!important}
.osr .b-main{background:var(--teal);color:var(--cream)}
.osr .b-ghost{background:transparent;color:var(--teal);border:1.5px solid var(--teal)!important}
.osr button:disabled{opacity:.5;cursor:default}
.osr .notebox{margin-top:10px}
.osr .notebox textarea{width:100%;min-height:84px;border:1.5px solid var(--line);border-radius:8px;padding:8px 10px;background:#fff;resize:vertical}
.osr .notebox .row{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
.osr .notebox .hint{font-size:13px;color:var(--soft);margin-bottom:6px}
.osr details.hist{border-top:1px solid var(--line);padding:12px 20px}
.osr details.hist summary{cursor:pointer;font-weight:600;color:var(--teal);font-size:14px}
.osr .log{list-style:none;margin:10px 0 0;padding:0}
.osr .log li{padding:8px 0;border-bottom:1px dashed var(--line);font-size:14px}
.osr .log li:last-child{border-bottom:0}
.osr .log .n{white-space:pre-wrap;margin-top:2px}
.osr .who-b{color:var(--rasp);font-weight:600} .osr .who-r{color:var(--teal);font-weight:600} .osr .who-a{color:var(--ink);font-weight:600}
.osr .panel{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px 20px;margin:18px 0}
.osr .panel h3{font-family:var(--serif);font-style:italic;font-weight:700;font-size:22px;color:var(--teal);margin:0 0 10px}
.osr .panel .sub{color:var(--soft);font-size:14px;margin-top:-6px;margin-bottom:12px}
.osr .steps{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:6px}
.osr .steps .bar{height:6px;border-radius:999px;background:var(--line)}
.osr .steps .on .bar{background:var(--teal)}
.osr .steps .at .bar{background:var(--rasp)}
.osr .steps .lbl{margin-top:6px;font-size:12.5px;color:var(--soft);line-height:1.3}
.osr .steps .at .lbl{color:var(--ink);font-weight:600}
.osr .links{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.osr .link{display:block;border:1.5px solid var(--line);border-radius:12px;padding:12px 14px;background:#fff;text-decoration:none;color:var(--ink)}
.osr .link:hover{border-color:var(--teal)}
.osr .link b{display:block;color:var(--teal);font-weight:600}
.osr .link span{font-size:13px;color:var(--soft)}
.osr .event{display:flex;gap:16px;align-items:baseline;flex-wrap:wrap}
.osr .event .date{font-family:var(--serif);font-style:italic;font-weight:700;font-size:20px;color:var(--rasp);min-width:140px}
.osr .preview-banner{background:var(--card);border:1px dashed var(--teal);border-radius:10px;padding:10px 14px;font-size:14px;margin-bottom:16px;color:var(--teal)}
.osr select.st{border:1.5px solid var(--line);border-radius:8px;padding:6px 10px;background:#fff}

.osr.auth{display:flex;flex-direction:column;min-height:100vh}
.osr .authtop{background:var(--teal);border-bottom:6px solid var(--rasp);height:14px}
.osr .authwrap{flex:1;display:grid;place-items:center;padding:40px 20px}
.osr .authcard{width:100%;max-width:400px}
.osr .authbrand{text-align:center;margin-bottom:22px}
.osr .authbrand .mark{font-family:var(--serif);font-style:italic;font-weight:700;font-size:46px;line-height:1;color:var(--teal)}
.osr .authbrand .with{display:inline-block;margin-top:10px;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:4px 14px;font-weight:600;font-size:13px;color:var(--teal)}
.osr .authbrand .with b{color:var(--rasp)}
.osr .authbrand h1{font-family:var(--serif);font-style:italic;font-weight:700;font-size:26px;color:var(--teal);margin:22px 0 4px}
.osr .authbrand p{color:var(--soft);font-size:14px;margin:0}
.osr .authform{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:22px}
.osr .authform label{display:block;font-size:13px;font-weight:600;color:var(--soft);margin:0 0 4px}
.osr .authform input{width:100%;border:1.5px solid var(--line);border-radius:10px;padding:10px 12px;background:#fff;font:inherit;color:var(--ink);margin-bottom:14px;outline:none}
.osr .authform input:focus{border-color:var(--teal)}
.osr .authform .go{width:100%;border:0;border-radius:999px;padding:11px 16px;background:var(--teal);color:var(--cream);font-weight:600;font-size:15px;cursor:pointer}
.osr .authform .link2{display:block;width:100%;margin-top:12px;border:0;background:transparent;color:var(--teal);font-weight:600;font-size:13px;cursor:pointer}
.osr .authform .bad{background:var(--warn-soft);color:var(--warn);border-radius:10px;padding:8px 12px;font-size:13px;margin-bottom:12px}
.osr .authform .good{background:var(--ok-soft);color:var(--ok);border-radius:10px;padding:8px 12px;font-size:13px;margin-bottom:12px}
.osr .authfoot{text-align:center;margin-top:18px;font-size:12px;color:var(--soft)}
@media (max-width:720px){.osr .hosts,.osr .links{grid-template-columns:1fr} .osr .item h2{font-size:21px} .osr .steps .lbl{font-size:11px}}
`

export function useShowStyle() {
  useEffect(() => {
    if (!document.getElementById('osr-fonts')) {
      const l = document.createElement('link')
      l.id = 'osr-fonts'
      l.rel = 'stylesheet'
      l.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&family=Playfair+Display:ital,wght@1,700&display=swap'
      document.head.appendChild(l)
    }
    let s = document.getElementById('osr-css')
    if (!s) {
      s = document.createElement('style')
      s.id = 'osr-css'
      document.head.appendChild(s)
    }
    if (s.textContent !== CSS) s.textContent = CSS
  }, [])
}

const KIND: Record<string, string> = { episode: 'Full episode', reel: 'Reel', cover: 'Cover', graphic: 'Graphic', other: 'Other' }
const STATE: Record<string, string> = { approve: 'Approved', revise: 'Asked for revisions', reject: 'Rejected', none: 'Not reviewed yet' }
const STATUS: Record<string, string> = { approved: 'Approved by both', changes: 'Revisions requested', waiting: 'Waiting for review' }
const ACT: Record<string, string> = {
  upload: 'shared a new version',
  approve: 'approved',
  revise: 'asked for revisions',
  reject: 'rejected',
  archive: 'archived this item',
  unarchive: 'restored this item',
  setting: 'changed a setting',
}
const when = (t: string) =>
  new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
const whoClass = (r: string) => (r === 'brooke' ? 'who-b' : r === 'robin' ? 'who-r' : 'who-a')
const whoName = (r: string, n: string) => (r === 'admin' ? `${n} (Kinetic)` : n)

function Preview({ url, tall }: { url: string; tall: boolean }) {
  const m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/) || url.match(/drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([\w-]+)/)
  let body: ReactNode = <div className="plain">Preview opens in a new tab.</div>
  if (m) body = <iframe src={`https://drive.google.com/file/d/${m[1]}/preview`} allow="autoplay; fullscreen" allowFullScreen loading="lazy" title="Preview" />
  else if (/^https:\/\/[^ ]+\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url)) body = <img src={url} alt="" loading="lazy" />
  else if (/^https:\/\/[^ ]+\.(mp4|mov|webm)(\?.*)?$/i.test(url)) body = <video src={url} controls preload="metadata" />
  return <div className={`preview${tall ? ' tall' : ''}`}>{body}</div>
}

type Section = 'review' | 'episodes' | 'files' | 'schedule' | 'socials'
const SECTIONS: { key: Section; label: string }[] = [
  { key: 'review', label: 'Review' },
  { key: 'episodes', label: 'Episodes' },
  { key: 'files', label: 'Files' },
  { key: 'schedule', label: 'Schedule' },
  { key: 'socials', label: 'Socials' },
]

/** The Off Script area. `previewAs` is Craig's read only view of one host. `onSignOut` shows a sign out button. */
export function OffScript({ previewAs, fixture, onSignOut }: { previewAs?: Host; fixture?: Host; onSignOut?: () => void }) {
  useShowStyle()
  const [data, setData] = useState<OsrLoad | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [section, setSection] = useState<Section>('review')
  const [toastMsg, setToastMsg] = useState('')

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewAs, fixture])

  // A host's browser remembers the show, so her sign in page is the Off Script one next time.
  useEffect(() => {
    if (data && !data.me.previewing && !data.me.is_admin && !fixture) localStorage.setItem('kp-brand', 'offscript')
  }, [data, fixture])

  useEffect(() => {
    if (previewAs) return
    const prev = document.title
    document.title = 'Off Script'
    return () => {
      document.title = prev
    }
  }, [previewAs])

  useEffect(() => {
    if (!toastMsg) return
    const h = setTimeout(() => setToastMsg(''), 2600)
    return () => clearTimeout(h)
  }, [toastMsg])

  const role = data?.me.role
  const host = role === 'brooke' || role === 'robin' ? role : null
  const readOnly = !!data?.me.previewing || !host

  return (
    <div className="osr">
      <header className="top">
        <div className="wrap">
          <div className="bar">
            <div className="brand">
              Off Script<small>Your show</small>
            </div>
            <div className={`me${host ? ` as-${host}` : ''}`}>
              {data && (
                <>
                  <span className="dot" />
                  {data.me.previewing ? `Previewing as ${data.me.name}` : `Signed in as ${data.me.name}`}
                </>
              )}
              {onSignOut && (
                <button className="out" onClick={onSignOut} title="Sign out">
                  <LogOut size={17} />
                </button>
              )}
            </div>
          </div>
          <nav className="sections">
            {SECTIONS.map((s) => (
              <button key={s.key} className={section === s.key ? 'on' : ''} onClick={() => setSection(s.key)}>
                {s.label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main>
        <div className="wrap">
          {err ? (
            <div className="msg err">{err}</div>
          ) : !data ? (
            <div className="msg">Loading your show.</div>
          ) : (
            <>
              {data.me.previewing && (
                <div className="preview-banner">
                  This is exactly what {data.me.name} sees. Her buttons are turned off in this preview.
                  {!data.portal_enabled && ' Brooke and Robin cannot open this page yet.'}
                </div>
              )}
              {section === 'review' && (
                <Review
                  data={data}
                  host={host}
                  readOnly={readOnly}
                  toast={setToastMsg}
                  onItem={(it) => setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === it.id ? it : x)) } : d))}
                />
              )}
              {section === 'episodes' && <Episodes data={data} canEdit={data.me.is_admin && !data.me.previewing} onChange={load} />}
              {section === 'files' && <Files data={data} />}
              {section === 'schedule' && <Schedule data={data} />}
              {section === 'socials' && <Socials />}
            </>
          )}
        </div>
      </main>
      <div className={`toast${toastMsg ? ' show' : ''}`}>{toastMsg}</div>
    </div>
  )
}

/* ---------------- Review ---------------- */

type Filter = 'todo' | 'changes' | 'approved' | 'all'

function Review({
  data,
  host,
  readOnly,
  toast,
  onItem,
}: {
  data: OsrLoad
  host: Host | null
  readOnly: boolean
  toast: (s: string) => void
  onItem: (it: OsrItem) => void
}) {
  const items = data.items
  const lists = useMemo(
    () => ({
      todo: items.filter((it) => (host ? !it[host] && it.status !== 'approved' : it.status !== 'approved')),
      changes: items.filter((i) => i.status === 'changes'),
      approved: items.filter((i) => i.status === 'approved'),
      all: items,
    }),
    [items, host],
  )
  const [filter, setFilter] = useState<Filter>('todo')
  const names: Record<Filter, string> = { todo: 'Needs your review', changes: 'Revisions requested', approved: 'Approved', all: 'All' }
  const shown = lists[filter]

  return (
    <>
      <div className="intro">
        <div>
          <h1>Your review list</h1>
          <p>
            Approve, ask for revisions or reject each piece on your own. Nothing goes out until you both say yes. Each piece
            includes {data.revision_limit} rounds of revisions; each round after that is ${data.extra_round_fee}.
          </p>
        </div>
        <div className="tabs">
          {(Object.keys(lists) as Filter[]).map((k) => (
            <button key={k} className={k === filter ? 'on' : ''} onClick={() => setFilter(k)}>
              {names[k]}
              <span className="n">{lists[k].length}</span>
            </button>
          ))}
        </div>
      </div>
      {shown.length ? (
        shown.map((it) => <Item key={it.id} it={it} host={host} readOnly={readOnly} fee={data.extra_round_fee} toast={toast} onItem={onItem} />)
      ) : (
        <div className="msg">{filter === 'todo' ? 'You are all caught up. Nothing is waiting on you.' : 'Nothing here right now.'}</div>
      )}
    </>
  )
}

function Item({
  it,
  host,
  readOnly,
  fee,
  toast,
  onItem,
}: {
  it: OsrItem
  host: Host | null
  readOnly: boolean
  fee: number
  toast: (s: string) => void
  onItem: (it: OsrItem) => void
}) {
  return (
    <article className={`item${it.over_limit ? ' over' : ''}`}>
      <div className="head">
        <div>
          <h2>{it.title}</h2>
          <div className="meta">
            <span className="tag">{KIND[it.kind] ?? it.kind}</span>
            <span>Version {it.current.version_no}</span>
            <span>&middot;</span>
            <span className="rounds">
              Revisions used: {it.rounds_used} of {it.rounds_limit}
            </span>
          </div>
        </div>
        <span className={`status ${it.status}`}>{STATUS[it.status]}</span>
      </div>
      {it.over_limit && (
        <div className="overflag">
          Past the {it.rounds_limit} included revision rounds: {it.extra_rounds} extra {it.extra_rounds === 1 ? 'round' : 'rounds'} at ${fee} each
          (${it.extra_fee} so far).
        </div>
      )}
      {it.description && <div className="desc">{it.description}</div>}
      {it.current.note && (
        <div className="vnote">
          <strong>From Kinetic:</strong> {it.current.note}
        </div>
      )}
      <Preview url={it.current.preview_url} tall={it.kind === 'reel'} />
      <a className="openlink" href={it.current.preview_url} target="_blank" rel="noopener noreferrer">
        Open version {it.current.version_no} in a new tab
      </a>
      <div className="hosts">
        {HOSTS.map((h) => (
          <HostBox key={h.key} it={it} role={h.key} name={h.name} mine={host === h.key} readOnly={readOnly} fee={fee} toast={toast} onItem={onItem} />
        ))}
      </div>
      <details className="hist">
        <summary>Full history ({it.events.length})</summary>
        <ul className="log">
          {it.events.map((e) => (
            <li key={e.id}>
              <span className={whoClass(e.actor_role)}>{whoName(e.actor_role, e.actor_name)}</span> {ACT[e.action] ?? e.action}
              {e.version_no ? ` (version ${e.version_no})` : ''}
              <div className="when">{when(e.created_at)}</div>
              {e.note && <div className="n">{e.note}</div>}
            </li>
          ))}
        </ul>
      </details>
    </article>
  )
}

function HostBox({
  it,
  role,
  name,
  mine,
  readOnly,
  fee,
  toast,
  onItem,
}: {
  it: OsrItem
  role: Host
  name: string
  mine: boolean
  readOnly: boolean
  fee: number
  toast: (s: string) => void
  onItem: (it: OsrItem) => void
}) {
  const st = it[role] ?? 'none'
  const last = it.events.find(
    (e) => e.actor_role === role && e.version_no === it.current.version_no && ['approve', 'revise', 'reject'].includes(e.action),
  )
  const locked = it.status === 'approved'
  const [mode, setMode] = useState<null | 'revise' | 'reject'>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const act = async (action: 'approve' | 'revise' | 'reject', done: string) => {
    if (action !== 'approve' && !note.trim()) return toast('Please add a note first.')
    setBusy(true)
    try {
      onItem(await decide(it.id, it.current.id, action, action === 'approve' ? '' : note.trim()))
      setMode(null)
      setNote('')
      toast(done)
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const roundNote = it.current_has_changes
    ? 'This joins the revision round already open on this version.'
    : it.rounds_used >= it.rounds_limit
      ? `This starts revision round ${it.rounds_used + 1}, past the ${it.rounds_limit} included, at $${fee}.`
      : `This uses revision round ${it.rounds_used + 1} of ${it.rounds_limit}.`

  return (
    <div className={`host ${role}`}>
      <div className="who">
        {name}
        {mine ? ' (you)' : ''}
      </div>
      <div className={`state ${st}`}>{STATE[st]}</div>
      {last?.note && <div className="lastnote">{last.note}</div>}
      {last && <div className="when">{when(last.created_at)}</div>}
      {mine && !locked && (
        <>
          <div className="actions">
            <button className="b-approve" disabled={busy || readOnly} onClick={() => act('approve', 'Approved. Thank you.')}>
              {st === 'approve' ? 'Approved' : 'Approve'}
            </button>
            <button className="b-revise" disabled={busy || readOnly} onClick={() => setMode('revise')}>
              Request revisions
            </button>
            <button className="b-reject" disabled={busy || readOnly} onClick={() => setMode('reject')}>
              Reject
            </button>
          </div>
          {mode && (
            <div className="notebox">
              <div className="hint">
                {mode === 'reject' ? 'Rejecting sends this back for a new approach. Please say why. ' : 'Tell Kinetic what to change. '}
                {roundNote}
              </div>
              <textarea maxLength={4000} placeholder="What should change?" value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
              <div className="row">
                <button
                  className="btn b-main"
                  disabled={busy}
                  onClick={() => act(mode, mode === 'reject' ? 'Rejected. Kinetic will see your note.' : 'Sent. Kinetic will see your note.')}
                >
                  Send
                </button>
                <button className="btn b-ghost" disabled={busy} onClick={() => setMode(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/* ---------------- Episodes, Files, Schedule, Socials ---------------- */

function Steps({ status }: { status: ShowStatus }) {
  const at = STATUS_STEPS.findIndex((s) => s.key === status)
  return (
    <div className="steps">
      {STATUS_STEPS.map((s, i) => (
        <div key={s.key} className={i === at ? 'at' : i < at ? 'on' : ''}>
          <div className="bar" />
          <div className="lbl">{s.label}</div>
        </div>
      ))}
    </div>
  )
}

function Episodes({ data, canEdit, onChange }: { data: OsrLoad; canEdit: boolean; onChange: () => void }) {
  const rows: { key: 'ep1_status' | 'trailer_status'; title: string; sub: string }[] = [
    { key: 'ep1_status', title: 'Episode 1', sub: 'The full first episode' },
    { key: 'trailer_status', title: 'Trailer', sub: 'The show trailer' },
  ]
  return (
    <>
      <div className="intro">
        <div>
          <h1>Your episodes</h1>
          <p>Where each episode stands, from recording to release, and where to listen.</p>
        </div>
      </div>
      {rows.map((r) => (
        <section key={r.key} className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <h3>{r.title}</h3>
              <div className="sub">{r.sub}</div>
            </div>
            {canEdit && (
              <select className="st" value={data.show[r.key]} onChange={(e) => setShowStatus(r.key, e.target.value as ShowStatus).then(onChange)}>
                {STATUS_STEPS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            )}
          </div>
          <Steps status={data.show[r.key]} />
        </section>
      ))}
      <section className="panel">
        <h3>Where to listen</h3>
        <div className="links">
          {LISTEN.map((l) => (
            <a key={l.name} className="link" href={l.url} target="_blank" rel="noopener noreferrer">
              <b>{l.name}</b>
              <span>Open Off Script</span>
            </a>
          ))}
        </div>
      </section>
    </>
  )
}

function Files({ data }: { data: OsrLoad }) {
  return (
    <>
      <div className="intro">
        <div>
          <h1>Your files</h1>
          <p>Everything for the show lives in your shared Google Drive folder.</p>
        </div>
      </div>
      <section className="panel">
        <div className="links">
          {data.show.files.map((f) => (
            <a key={f.url} className="link" href={f.url} target="_blank" rel="noopener noreferrer">
              <b>{f.name}</b>
              {f.note && <span>{f.note}</span>}
            </a>
          ))}
        </div>
      </section>
    </>
  )
}

function Schedule({ data }: { data: OsrLoad }) {
  const now = Date.now()
  const upcoming = data.show.schedule
    .filter((s) => new Date(s.starts_at).getTime() > now - 7_200_000)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  return (
    <>
      <div className="intro">
        <div>
          <h1>Your schedule</h1>
          <p>Recording days and meetings, shown in your own time zone.</p>
        </div>
      </div>
      {upcoming.length === 0 ? (
        <div className="msg">Nothing on the calendar yet. Kinetic adds recording days and meetings here.</div>
      ) : (
        upcoming.map((s) => {
          const d = new Date(s.starts_at)
          return (
            <section key={s.starts_at + s.title} className="panel">
              <div className="event">
                <div className="date">{d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</div>
                <div>
                  <div style={{ fontWeight: 600 }}>{s.title}</div>
                  <div className="when">
                    {d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })}
                    {s.where ? `, ${s.where}` : ''}
                  </div>
                </div>
              </div>
            </section>
          )
        })
      )}
    </>
  )
}

function Socials() {
  return (
    <>
      <div className="intro">
        <div>
          <h1>Your socials</h1>
          <p>Every Off Script account in one place.</p>
        </div>
      </div>
      <section className="panel">
        <div className="links">
          {SOCIALS.map((s) => (
            <a key={s.name} className="link" href={s.url} target="_blank" rel="noopener noreferrer">
              <b>{s.name}</b>
              <span>{s.handle}</span>
            </a>
          ))}
        </div>
      </section>
    </>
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
