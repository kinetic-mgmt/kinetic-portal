import { useEffect, useRef, useState } from 'react'
import { Bell, Check } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

type Note = {
  id: string
  title: string
  body: string | null
  kind: string | null
  link: string | null
  read_at: string | null
  created_at: string
}

const ago = (iso: string) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export function NotificationBell() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [notes, setNotes] = useState<Note[]>([])
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const load = () => {
    if (!profile?.id) return
    supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data }) => setNotes((data as Note[]) ?? []))
  }

  useEffect(() => {
    load()
    const t = setInterval(load, 60_000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const unread = notes.filter((n) => !n.read_at).length

  const markRead = async (ids: string[]) => {
    if (!ids.length) return
    const now = new Date().toISOString()
    setNotes((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, read_at: n.read_at ?? now } : n)))
    await supabase.from('notifications').update({ read_at: now }).in('id', ids).is('read_at', null)
  }

  const openNote = async (n: Note) => {
    await markRead([n.id])
    setOpen(false)
    if (n.link) navigate(n.link)
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative grid h-9 w-9 place-items-center rounded-[10px] text-muted hover:bg-surface-2 hover:text-ink"
        title="Notifications"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-lg)]">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="text-sm font-semibold text-ink">Notifications</span>
            {unread > 0 && (
              <button
                onClick={() => markRead(notes.filter((n) => !n.read_at).map((n) => n.id))}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline"
              >
                <Check size={13} /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notes.length === 0 ? (
              <div className="px-4 py-10 text-center text-[13px] text-faint">You're all caught up.</div>
            ) : (
              notes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => openNote(n)}
                  className={`block w-full border-b border-border px-4 py-3 text-left transition-colors hover:bg-surface-2 ${
                    n.read_at ? '' : 'bg-accent-soft/30'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {!n.read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />}
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold text-ink">{n.title}</div>
                      {n.body && <div className="mt-0.5 text-[12px] text-muted">{n.body}</div>}
                      <div className="mt-1 text-[11px] text-faint">{ago(n.created_at)}</div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
