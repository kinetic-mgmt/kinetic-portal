import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type Mode = 'light' | 'dark' | 'system'
type Ctx = { mode: Mode; resolved: 'light' | 'dark'; setMode: (m: Mode) => void; toggle: () => void }

const ThemeCtx = createContext<Ctx>(null as unknown as Ctx)
export const useTheme = () => useContext(ThemeCtx)

const systemDark = () =>
  window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>(
    () => (localStorage.getItem('kp-theme') as Mode) || 'system',
  )
  const [resolved, setResolved] = useState<'light' | 'dark'>(
    () => (mode === 'system' ? (systemDark() ? 'dark' : 'light') : mode),
  )

  useEffect(() => {
    const apply = () => {
      const r = mode === 'system' ? (systemDark() ? 'dark' : 'light') : mode
      setResolved(r)
      document.documentElement.setAttribute('data-theme', r)
    }
    apply()
    if (mode === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      mq.addEventListener('change', apply)
      return () => mq.removeEventListener('change', apply)
    }
  }, [mode])

  const setMode = (m: Mode) => {
    localStorage.setItem('kp-theme', m)
    setModeState(m)
  }
  const toggle = () => setMode(resolved === 'dark' ? 'light' : 'dark')

  return (
    <ThemeCtx.Provider value={{ mode, resolved, setMode, toggle }}>{children}</ThemeCtx.Provider>
  )
}
