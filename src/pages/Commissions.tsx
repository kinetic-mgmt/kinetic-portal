import { useEffect, useMemo, useState } from 'react'
import { Wallet, Calculator } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { T } from '../lib/practice'
import { useAuth } from '../context/AuthContext'
import type { SalesDeal } from '../lib/types'
import { money, shortDate } from '../lib/format'
import { TIERS, tierFor, PACKAGE_PRICES, loadTeam, type TeamMember } from '../lib/sales'
import { Card, Stat, Badge, Spinner, Select, Input } from '../components/ui'

const nextPayday = () => {
  const d = new Date()
  const day = d.getDate()
  if (day < 10) return new Date(d.getFullYear(), d.getMonth(), 10)
  if (day < 25) return new Date(d.getFullYear(), d.getMonth(), 25)
  return new Date(d.getFullYear(), d.getMonth() + 1, 10)
}

export function Commissions() {
  const { session, profile } = useAuth()
  const me = session?.user.id ?? null
  const isAdmin = profile?.role === 'admin'
  const [who, setWho] = useState<string>('')
  const [deals, setDeals] = useState<SalesDeal[] | null>(null)
  const [team, setTeam] = useState<TeamMember[]>([])
  const [calcPkg, setCalcPkg] = useState('Growth')
  const [calcN, setCalcN] = useState('5')

  const owner = who || me
  useEffect(() => {
    loadTeam().then(setTeam)
  }, [])
  useEffect(() => {
    if (!owner) return
    supabase
      .from(T('sales_deals'))
      .select('*')
      .eq('owner_id', owner)
      .eq('stage', 'Closed Won')
      .order('closed_at', { ascending: true, nullsFirst: true })
      .then(({ data }) => setDeals((data as SalesDeal[]) ?? []))
  }, [owner])

  const calc = useMemo(() => {
    const n = Math.max(0, Math.min(60, Number(calcN) || 0))
    const price = PACKAGE_PRICES[calcPkg]
    let signOn = 0
    let residual = 0
    for (let i = 1; i <= n; i++) {
      const t = tierFor(i)
      signOn += (price * t.signOnPct) / 100
      residual += (price * t.residualPct) / 100
    }
    return { n, signOn, residual, yearOne: signOn + residual * 12 }
  }, [calcPkg, calcN])

  if (!deals)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const count = deals.length
  const current = tierFor(count + 1)
  const toNext = current.to != null ? current.to - count + 1 : null
  const residualMo = deals.reduce((s, d) => s + ((d.deal_value_mo ?? 0) * (d.residual_pct ?? 0)) / 100, 0)
  const today = new Date().toISOString().slice(0, 10)
  const pendingBonus = deals.filter((d) => d.commission_paid !== 'Paid' && (!d.sign_on_vest_date || d.sign_on_vest_date > today)).reduce((s, d) => s + (d.sign_on_bonus ?? 0), 0)
  const vestedUnpaid = deals.filter((d) => d.commission_paid !== 'Paid' && d.sign_on_vest_date && d.sign_on_vest_date <= today).reduce((s, d) => s + (d.sign_on_bonus ?? 0), 0)

  return (
    <div className="anim-in mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-ink">
            <Wallet size={24} className="text-good" /> Commissions
          </h1>
          <p className="mt-1 text-sm text-muted">
            Sign on bonus once a client completes 3 paid months, plus residual every month they stay. Paid on the 10th and 25th on collected revenue.
          </p>
        </div>
        {isAdmin && (
          <Select value={who} onChange={(e) => setWho(e.target.value)} className="!w-auto min-w-[180px]">
            <option value="">My commissions</option>
            {team
              .filter((t) => t.id !== me)
              .map((t) => (
                <option key={t.id} value={t.id}>{t.name || t.email}</option>
              ))}
          </Select>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Current tier" value={`Tier ${current.tier}`} sub={toNext ? `${toNext} more client${toNext === 1 ? '' : 's'} to Tier ${current.tier + 1}` : 'Top tier'} tone="accent" />
        <Stat label="Monthly residual" value={money(residualMo)} sub={`From ${count} client${count === 1 ? '' : 's'}`} tone="good" />
        <Stat label="Bonuses vesting" value={money(pendingBonus)} sub="Waiting on 3 paid months" tone="warn" />
        <Stat label="Next payday" value={nextPayday().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} sub={vestedUnpaid ? `${money(vestedUnpaid)} vested, not yet paid` : 'Commission run'} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card pad={false} className="lg:col-span-2">
          <div className="px-5 py-4 text-sm font-semibold text-ink">Your clients</div>
          {deals.length === 0 ? (
            <div className="border-t border-border px-5 py-8 text-center text-[13px] text-muted">
              No closed clients yet. Your first one is coming. Every Closed Won deal shows up here with its commission.
            </div>
          ) : (
            <table className="w-full border-t border-border text-sm">
              <thead className="bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wider text-faint">
                <tr>
                  <th className="px-5 py-2.5">Client</th>
                  <th className="px-5 py-2.5">Tier</th>
                  <th className="px-5 py-2.5 text-right">Sign on</th>
                  <th className="px-5 py-2.5 text-right">Residual / mo</th>
                  <th className="px-5 py-2.5">Vests</th>
                  <th className="px-5 py-2.5">Paid</th>
                </tr>
              </thead>
              <tbody>
                {deals.map((d) => (
                  <tr key={d.id} className="border-t border-border">
                    <td className="px-5 py-2.5">
                      <div className="font-medium text-ink">{d.name}</div>
                      <div className="text-[12px] text-faint">
                        {d.package ?? 'Custom'} · {money(d.deal_value_mo)}/mo
                      </div>
                    </td>
                    <td className="px-5 py-2.5">{d.tier_at_close ?? '—'}</td>
                    <td className="px-5 py-2.5 text-right tnum">{money(d.sign_on_bonus)}</td>
                    <td className="px-5 py-2.5 text-right tnum">{money(((d.deal_value_mo ?? 0) * (d.residual_pct ?? 0)) / 100)}</td>
                    <td className="px-5 py-2.5 text-[13px] text-muted">{d.sign_on_vest_date ? shortDate(d.sign_on_vest_date + 'T12:00:00') : '—'}</td>
                    <td className="px-5 py-2.5">
                      <Badge tone={d.commission_paid === 'Paid' ? 'good' : d.commission_paid === 'Partial' ? 'warn' : 'neutral'}>{d.commission_paid ?? 'Not yet'}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
            <Calculator size={16} className="text-accent" /> What could I earn?
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select value={calcPkg} onChange={(e) => setCalcPkg(e.target.value)}>
              {Object.keys(PACKAGE_PRICES).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Select>
            <Input type="number" min={0} max={60} value={calcN} onChange={(e) => setCalcN(e.target.value)} />
          </div>
          <div className="mt-1 text-[11px] text-faint">Package and number of clients</div>
          <div className="mt-4 space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span className="text-muted">Sign on bonuses</span>
              <b className="text-ink tnum">{money(calc.signOn)}</b>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Residual every month</span>
              <b className="text-good tnum">{money(calc.residual)}</b>
            </div>
            <div className="flex justify-between border-t border-border pt-2">
              <span className="text-muted">First 12 months if they stay</span>
              <b className="text-ink tnum">{money(calc.yearOne)}</b>
            </div>
          </div>
        </Card>
      </div>

      <Card pad={false}>
        <div className="px-5 py-4 text-sm font-semibold text-ink">Tier table</div>
        <table className="w-full border-t border-border text-sm">
          <thead className="bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wider text-faint">
            <tr>
              <th className="px-5 py-2.5">Tier</th>
              <th className="px-5 py-2.5">Clients</th>
              <th className="px-5 py-2.5 text-right">Sign on (of first month)</th>
              <th className="px-5 py-2.5 text-right">Residual (monthly)</th>
            </tr>
          </thead>
          <tbody>
            {TIERS.map((t) => (
              <tr key={t.tier} className={`border-t border-border ${t.tier === current.tier ? 'bg-accent-soft/40' : ''}`}>
                <td className="px-5 py-2.5 font-semibold text-accent">
                  {t.tier}
                  {t.tier === current.tier && <span className="ml-2 text-[11px] font-medium text-muted">you are here</span>}
                </td>
                <td className="px-5 py-2.5">{t.to ? `${t.from} to ${t.to}` : `${t.from} or more`}</td>
                <td className="px-5 py-2.5 text-right tnum">{t.signOnPct}%</td>
                <td className="px-5 py-2.5 text-right tnum">{t.residualPct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-border px-5 py-3 text-[12px] text-faint">
          Each client locks at the tier it was signed in. Your signed Independent Contractor Sales Agreement is the governing document.
        </div>
      </Card>
    </div>
  )
}
