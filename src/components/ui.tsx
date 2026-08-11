import { type ReactNode, type ButtonHTMLAttributes } from 'react'
import { X } from 'lucide-react'
import { initials, avatarHue } from '../lib/format'

/* ---------- Card ---------- */
export function Card({ children, className = '', pad = true }: { children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <div
      className={`rounded-[var(--radius-xl)] border border-border bg-surface shadow-[var(--shadow-sm)] ${pad ? 'p-5' : ''} ${className}`}
    >
      {children}
    </div>
  )
}

/* ---------- Button ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'outline' | 'danger'
  size?: 'sm' | 'md'
}
export function Button({ variant = 'primary', size = 'md', className = '', ...p }: BtnProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-[10px] transition-colors disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap'
  const sizes = { sm: 'text-[13px] px-3 h-8', md: 'text-sm px-4 h-10' }
  const variants = {
    primary: 'text-white [background-image:var(--grad)] hover:brightness-110',
    outline: 'border border-border bg-surface text-ink hover:bg-surface-2',
    ghost: 'text-muted hover:bg-surface-2 hover:text-ink',
    danger: 'bg-danger text-white hover:opacity-90',
  }
  return <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...p} />
}

/* ---------- Badge / pill ---------- */
export function Badge({
  children,
  tone = 'neutral',
  dot = false,
}: {
  children: ReactNode
  tone?: 'neutral' | 'good' | 'warn' | 'danger' | 'info' | 'accent'
  dot?: boolean
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-surface-2 text-muted',
    good: 'bg-good-soft text-good',
    warn: 'bg-warn-soft text-warn',
    danger: 'bg-danger-soft text-danger',
    info: 'bg-info-soft text-info',
    accent: 'bg-accent-soft text-accent',
  }
  const dotColor: Record<string, string> = {
    neutral: 'bg-faint',
    good: 'bg-good',
    warn: 'bg-warn',
    danger: 'bg-danger',
    info: 'bg-info',
    accent: 'bg-accent',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotColor[tone]}`} />}
      {children}
    </span>
  )
}

/* ---------- Avatar ---------- */
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const hue = avatarHue(name)
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `linear-gradient(135deg, hsl(${hue} 62% 52%), hsl(${(hue + 40) % 360} 62% 46%))`,
      }}
    >
      {initials(name)}
    </div>
  )
}

/* ---------- Stat tile ---------- */
export function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  tone?: 'good' | 'warn' | 'danger' | 'accent'
}) {
  const accentText =
    tone === 'good' ? 'text-good' : tone === 'warn' ? 'text-warn' : tone === 'danger' ? 'text-danger' : tone === 'accent' ? 'text-accent' : 'text-ink'
  return (
    <Card>
      <div className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</div>
      <div className={`mt-2 text-[26px] font-semibold leading-none tnum ${accentText}`}>{value}</div>
      {sub && <div className="mt-2 text-[13px] text-muted">{sub}</div>}
    </Card>
  )
}

/* ---------- Modal ---------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide = false,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm sm:p-8">
      <div
        className={`anim-in w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-2xl border border-border bg-surface shadow-[var(--shadow-lg)]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 className="text-base font-semibold text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-faint hover:bg-surface-2 hover:text-ink">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-border px-5 py-4">{footer}</div>}
      </div>
    </div>
  )
}

/* ---------- Form fields ---------- */
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-faint">{hint}</span>}
    </label>
  )
}

const inputCls =
  'w-full rounded-[10px] border border-border bg-surface-2 px-3 h-10 text-sm text-ink placeholder:text-faint focus:border-accent focus:bg-surface outline-none transition-colors'

export function Input(p: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={`${inputCls} ${p.className ?? ''}`} />
}
export function Textarea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={`${inputCls} !h-auto py-2 ${p.className ?? ''}`} />
}
export function Select(p: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={`${inputCls} ${p.className ?? ''}`} />
}

/* ---------- Misc ---------- */
export function Spinner({ className = '' }: { className?: string }) {
  return (
    <div
      className={`h-5 w-5 animate-spin rounded-full border-2 border-border border-t-accent ${className}`}
    />
  )
}

export function EmptyState({ icon, title, sub, action }: { icon?: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-border bg-surface-2/50 px-6 py-14 text-center">
      {icon && <div className="mb-3 text-faint">{icon}</div>}
      <div className="text-sm font-semibold text-ink">{title}</div>
      {sub && <div className="mt-1 max-w-sm text-[13px] text-muted">{sub}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
