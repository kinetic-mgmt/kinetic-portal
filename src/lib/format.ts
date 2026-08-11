export const money = (n: number | null | undefined, cents = false) =>
  (n ?? 0).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  })

export const compact = (n: number | null | undefined) => {
  const v = n ?? 0
  if (v >= 1000)
    return v.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 })
  return String(v)
}

export const shortDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

export const relDays = (d: string | null | undefined) => {
  if (!d) return null
  const ms = new Date(d).getTime() - Date.now()
  return Math.round(ms / 86400000)
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')

// Deterministic soft color for an avatar, from a string.
export const avatarHue = (s: string) => {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360
  return h
}
