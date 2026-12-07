import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sun, HeartHandshake, PhoneCall, CalendarCheck, MessagesSquare, Rocket, ArrowRight, Flame, Trophy, Mic, Sparkles } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { T } from '../lib/practice'
import { useAuth } from '../context/AuthContext'
import type { LeadBankItem, SalesDeal } from '../lib/types'
import { money, shortDate, relDays } from '../lib/format'
import {
  TARGETS,
  isConversation,
  loadTeam,
  memberName,
  startOfToday,
  startOfWeek,
  todayISO,
  loadMyClients,
  checkInDue,
  type SalesClient,
  type SalesActivity,
  type TeamMember,
} from '../lib/sales'
import { useBootcamp, currentDay, progress, itemTitle, fmtRetry, DAYS, weeklyPractice, type WeeklyPractice } from '../lib/bootcamp'
import { ROLE_PLAYS } from '../lib/bootcamp.gen'
import { LeadBankForm } from './LeadBank'
import { DealForm } from './SalesPipeline'
import { ClientCare, HealthBadge, DueLabel } from './MyClients'
import { Card, Badge, Spinner, Button, Avatar } from '../components/ui'

const TIPS = [
  'Calls before emails. Do the hardest thing first while your energy is high.',
  'Rewrite the first line of every email. Specific beats clever.',
  'After you say the price, stop talking.',
  'Every open lead and deal needs a next date. No date means it is forgotten.',
  '"Tell me more about that" is the most powerful question in sales.',
  'No is information, not rejection. Log it and move on.',
  'Always leave a call with a next step and a specific day.',
  'Ask for the referral, even from a friendly no.',
]

function Target({ icon: Icon, label, value, goal }: { icon: typeof PhoneCall; label: string; value: number; goal: number }) {
  const pct = Math.min(100, Math.round((value / goal) * 100))
  const hit = value >= goal
  return (
    <Card>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-faint">
          <Icon size={14} /> {label}
        </div>
        {hit && <Badge tone="good">Hit</Badge>}
      </div>
      <div className="mt-2 text-[26px] font-semibold leading-none text-ink tnum">
        {value}
        <span className="text-base font-medium text-faint"> / {goal}</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
        <div className={`h-full rounded-full ${hit ? 'bg-good' : '[background-image:var(--grad)]'}`} style={{ width: `${pct}%` }} />
      </div>
    </Card>
  )
}

export function MyDay() {
  const { session, profile } = useAuth()
  const me = session?.user.id ?? null
  const isAdmin = profile?.role === 'admin'
  const { status: bootAll } = useBootcamp()
  const boot = profile?.team === 'sales' ? bootAll : null
  const bootNext = boot?.items.find((i) => i.unlocked && !i.done && !i.retry_at)
  const bootRetry = boot?.items.find((i) => !i.done && i.retry_at)?.retry_at
  const [practice, setPractice] = useState<WeeklyPractice | null>(null)
  useEffect(() => {
    if (boot?.certified) weeklyPractice().then(setPractice).catch(() => setPractice(null))
  }, [boot?.certified])
  const practiceRp = practice ? ROLE_PLAYS.find((r) => r.id === practice.rp_id) : null
  const [loading, setLoading] = useState(true)
  const [acts, setActs] = useState<SalesActivity[]>([])
  const [leads, setLeads] = useState<LeadBankItem[]>([])
  const [deals, setDeals] = useState<SalesDeal[]>([])
  const [team, setTeam] = useState<TeamMember[]>([])
  const [openLead, setOpenLead] = useState<LeadBankItem | null>(null)
  const [openDeal, setOpenDeal] = useState<SalesDeal | null>(null)
  const [clients, setClients] = useState<SalesClient[]>([])
  const [openClient, setOpenClient] = useState<SalesClient | null>(null)

  const load = () => {
    if (!me) return
    const weekStart = startOfWeek().toISOString()
    Promise.all([
      supabase.from(T('sales_activities')).select('*').gte('created_at', weekStart),
      supabase.from(T('lead_bank')).select('*').not('owner_id', 'is', null),
      supabase.from(T('sales_deals')).select('*'),
      loadTeam(),
      loadMyClients(),
    ]).then(([a, l, d, tm, cl]) => {
      setClients(isAdmin ? cl.filter((c) => c.owner_id === me) : cl)
      setActs((a.data as SalesActivity[]) ?? [])
      setLeads((l.data as LeadBankItem[]) ?? [])
      setDeals((d.data as SalesDeal[]) ?? [])
      setTeam(tm)
      setLoading(false)
    })
  }
  useEffect(load, [me])

  if (loading)
    return (
      <div className="grid h-full place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    )

  const today = todayISO()
  const t0 = startOfToday().getTime()
  const mineActs = acts.filter((a) => a.owner_id === me)
  const todayActs = mineActs.filter((a) => new Date(a.created_at).getTime() >= t0)
  const touches = todayActs.filter((a) => a.kind !== 'note').length
  const convos = todayActs.filter((a) => isConversation(a.outcome)).length
  const booked = mineActs.filter((a) => a.outcome === 'call_booked').length

  const openStatus = (s: string) => s !== 'Dead' && s !== 'Moved to Pipeline'
  const due = leads
    .filter((l) => l.owner_id === me && openStatus(l.status) && (!l.next_follow_up || l.next_follow_up <= today))
    .sort((a, b) => (a.next_follow_up ?? '').localeCompare(b.next_follow_up ?? '') || (b.fit_score ?? 0) - (a.fit_score ?? 0))
  const myDeals = deals.filter((d) => d.owner_id === me)
  const dealsDue = myDeals
    .filter((d) => ['Lead', 'Contacted', 'Discovery'].includes(d.stage) && (!d.next_step_date || d.next_step_date <= today))
    .sort((a, b) => (a.next_step_date ?? '').localeCompare(b.next_step_date ?? ''))
  const clientsDue = clients
    .filter((c) => checkInDue(c) || c.last_health === 'at_risk')
    .sort((a, b) => (a.last_health === 'at_risk' ? -1 : 0) - (b.last_health === 'at_risk' ? -1 : 0) || (a.next_check_in ?? '').localeCompare(b.next_check_in ?? ''))
  // Deals reps have handed to Craig to close.
  const handoffs = deals
    .filter((d) => d.stage === 'With Craig' || (isAdmin && d.stage === 'Proposal' && d.handoff))
    .filter((d) => isAdmin || d.owner_id === me)
    .sort((a, b) => (a.closing_call_at ?? '').localeCompare(b.closing_call_at ?? ''))

  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const first = (profile?.name || '').split(' ')[0]
  const tip = TIPS[new Date().getDate() % TIPS.length]

  // Team scoreboard (everyone on the sales team, plus anyone with activity)
  const reps = team.filter((t) => t.team === 'sales' || acts.some((a) => a.owner_id === t.id))
  const board = reps
    .map((r) => {
      const ra = acts.filter((a) => a.owner_id === r.id)
      return {
        id: r.id,
        name: memberName(team, r.id),
        today: ra.filter((a) => a.kind !== 'note' && new Date(a.created_at).getTime() >= t0).length,
        week: ra.filter((a) => a.kind !== 'note').length,
        booked: ra.filter((a) => a.outcome === 'call_booked').length,
        won: deals.filter((d) => d.owner_id === r.id && d.stage === 'Closed Won').length,
      }
    })
    .sort((a, b) => b.week - a.week)

  return (
    <div className="anim-in mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-ink">
            <Sun size={24} className="text-warn" /> {greet}
            {first ? `, ${first}` : ''}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {boot && !boot.certified
              ? 'Ignition comes first. Finish today\'s steps below. Until you are certified, your leads and deals here are practice.'
              : due.length + dealsDue.length + clientsDue.length === 0
              ? 'You are caught up. Claim new leads and start fresh conversations.'
              : `You have ${clientsDue.length ? `${clientsDue.length} client check in${clientsDue.length === 1 ? '' : 's'}, ` : ''}${due.length} follow up${due.length === 1 ? '' : 's'} and ${dealsDue.length} deal${dealsDue.length === 1 ? '' : 's'} waiting on you. Start at the top.`}
          </p>
        </div>
        <div className="flex gap-2">
          {boot && !boot.certified ? (
            <Link to="/academy">
              <Button>Ignition</Button>
            </Link>
          ) : (
            <Link to="/lead-bank">
              <Button variant="outline">Lead Bank</Button>
            </Link>
          )}
          <Link to="/scripts">
            <Button variant="outline">Scripts</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Target icon={PhoneCall} label="Touches today" value={touches} goal={TARGETS.touchesPerDay} />
        <Target icon={MessagesSquare} label="Conversations today" value={convos} goal={TARGETS.conversationsPerDay} />
        <Target icon={CalendarCheck} label="Calls booked this week" value={booked} goal={TARGETS.callsBookedPerWeek} />
      </div>

      <div className="flex items-start gap-3 rounded-[12px] border border-warn/30 bg-warn-soft px-4 py-3 text-[13px] text-ink">
        <Flame size={16} className="mt-0.5 shrink-0 text-warn" />
        <span>
          <b>Today's tip:</b> {tip}
        </span>
      </div>

      {handoffs.length > 0 && (
        <Card pad={false}>
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-sm font-semibold text-ink">
              {isAdmin ? `Handoffs waiting on you (${handoffs.length})` : `With Craig (${handoffs.length})`}
            </h2>
            <span className="text-[12px] text-faint">{isAdmin ? 'Reps booked these closing calls for you' : 'Craig is closing these. Stay close and share anything you hear.'}</span>
          </div>
          <div className="divide-y divide-border border-t border-border">
            {handoffs.map((d) => (
              <button key={d.id} onClick={() => setOpenDeal(d)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-surface-2/60">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-ink">{d.name}</div>
                  <div className="truncate text-[12px] text-muted">
                    {isAdmin ? `From ${memberName(team, d.owner_id)} · ` : ''}
                    {d.handoff?.wants ?? ''}
                  </div>
                </div>
                <Badge tone={d.stage === 'With Craig' ? 'info' : 'warn'}>{d.stage}</Badge>
                <span className="w-36 text-right text-[12px] font-semibold text-ink">
                  {d.closing_call_at
                    ? new Date(d.closing_call_at).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
                    : 'No call booked'}
                </span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {clientsDue.length > 0 && (
        <Card pad={false}>
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <HeartHandshake size={16} className="text-accent" /> Client check ins due ({clientsDue.length})
            </h2>
            <Link to="/my-clients" className="text-[13px] font-medium text-accent hover:underline">All my clients →</Link>
          </div>
          <div className="divide-y divide-border border-t border-border">
            {clientsDue.map((c) => (
              <button key={c.id} onClick={() => setOpenClient(c)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-surface-2/60">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-ink">{c.company || c.name}</div>
                  <div className="truncate text-[12px] text-muted">
                    {c.name}{c.phone ? ` · ${c.phone}` : ''} · {c.last_check_in ? `last check in ${shortDate(c.last_check_in)}` : 'never checked in'}
                  </div>
                </div>
                <HealthBadge health={c.last_health} />
                <span className="w-20 text-right"><DueLabel c={c} /></span>
              </button>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card pad={false} className="lg:col-span-3">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-sm font-semibold text-ink">Follow ups due ({due.length})</h2>
            <Link to="/lead-bank" className="text-[13px] font-medium text-accent hover:underline">All my leads →</Link>
          </div>
          <div className="divide-y divide-border border-t border-border">
            {due.length === 0 && <div className="px-5 py-6 text-[13px] text-muted">{boot && !boot.certified ? 'Nothing due. Claim practice leads in the Lead Bank and log your touches.' : 'Nothing due. Go claim 10 fresh leads in "Up for grabs".'}</div>}
            {due.slice(0, 25).map((l) => {
              const n = l.next_follow_up ? relDays(l.next_follow_up + 'T12:00:00') : null
              return (
                <button key={l.id} onClick={() => setOpenLead(l)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-surface-2/60">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink">{l.name}</div>
                    <div className="truncate text-[12px] text-muted">
                      {l.contact_name ?? 'No contact'} · {l.touch_count ?? 0} touches{l.phone ? ` · ${l.phone}` : ''}
                    </div>
                  </div>
                  <Badge tone={l.status === 'Contacted' ? 'warn' : 'info'}>{l.status}</Badge>
                  <span className={`w-20 text-right text-[12px] font-semibold ${n != null && n < 0 ? 'text-danger' : 'text-warn'}`}>
                    {n == null ? 'No date' : n < 0 ? `${-n}d late` : 'Today'}
                  </span>
                </button>
              )
            })}
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card pad={false}>
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-sm font-semibold text-ink">Deals needing action ({dealsDue.length})</h2>
              <Link to="/sales" className="text-[13px] font-medium text-accent hover:underline">Pipeline →</Link>
            </div>
            <div className="divide-y divide-border border-t border-border">
              {dealsDue.length === 0 && <div className="px-5 py-5 text-[13px] text-muted">Every deal has a next step. Nice.</div>}
              {dealsDue.slice(0, 10).map((d) => (
                <button key={d.id} onClick={() => setOpenDeal(d)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-surface-2/60">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink">{d.name}</div>
                    <div className="truncate text-[12px] text-muted">{d.next_step || 'Set a next step'}</div>
                  </div>
                  <Badge tone="accent">{d.stage}</Badge>
                  <span className="text-[12px] text-faint">{d.next_step_date ? shortDate(d.next_step_date + 'T12:00:00') : 'No date'}</span>
                </button>
              ))}
            </div>
          </Card>

          {boot?.certified && practice && practiceRp && (
            <Card className={practice.passed ? '' : 'border-accent/50'}>
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Mic size={17} className="text-accent" /> This week's practice
              </div>
              <div className="mt-2 text-[14px] font-semibold text-ink">{practiceRp.title}</div>
              <div className="mt-1 text-[13px] text-muted">{practiceRp.detail}</div>
              <div className="mt-3 text-[13px]">
                {practice.passed ? (
                  <span className="text-good">Done this week, {Number(practice.best_avg).toFixed(1)} of 5. A new one comes Monday.</span>
                ) : practice.tries > 0 ? (
                  <span className="text-danger">Best this week {Number(practice.best_avg).toFixed(1)} of 5. Read the feedback and try again tomorrow.</span>
                ) : (
                  <span className="text-muted">One AI call a week keeps your skills sharp. About 10 minutes.</span>
                )}
              </div>
              {!practice.passed && (
                <Link to={`/academy/rp/${practice.rp_id}`} className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline">
                  {practice.tries > 0 ? 'Read the feedback' : 'Start it'} <ArrowRight size={14} />
                </Link>
              )}
            </Card>
          )}

          {boot?.certified && (
            <Card>
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Sparkles size={17} className="text-accent" /> Stuck on what to say?
              </div>
              <div className="mt-1 text-[13px] text-muted">Ask Kinetic answers from Ignition and the Scripts page in seconds.</div>
              <Link to="/ask" className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline">
                Ask Kinetic <ArrowRight size={14} />
              </Link>
            </Card>
          )}

          {boot && !boot.certified && (
            <Card className="border-accent/50">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Rocket size={17} className="text-accent" /> Ignition · Day {currentDay(boot)} of {DAYS.length}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full [background-image:var(--grad)]" style={{ width: `${progress(boot).pct}%` }} />
              </div>
              {bootNext ? (
                <>
                  <div className="mt-3 text-[13px] text-muted">Up next: {itemTitle(bootNext)}</div>
                  <Link to={`/academy/${bootNext.kind === 'roleplay' ? 'rp/' : ''}${bootNext.item_id}`} className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline">
                    Keep going <ArrowRight size={14} />
                  </Link>
                </>
              ) : bootRetry ? (
                <div className="mt-3 text-[13px] text-danger">Locked until {fmtRetry(bootRetry)}. Reread and come back.</div>
              ) : (
                <div className="mt-3 text-[13px] text-muted">Today is done. The next day opens tomorrow morning.</div>
              )}
              <div className="mt-2 text-[12px] text-faint">Real leads unlock when you are certified. Until then you work practice leads.</div>
            </Card>
          )}

          <Card>
            <div className="text-sm font-semibold text-ink">Your book</div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-[13px]">
              <div>
                <div className="text-faint">Open deals</div>
                <b className="text-lg text-ink">{myDeals.filter((d) => ['Lead', 'Contacted', 'Discovery'].includes(d.stage)).length}</b>
              </div>
              <div>
                <div className="text-faint">Clients closed</div>
                <b className="text-lg text-good">{myDeals.filter((d) => d.stage === 'Closed Won').length}</b>
              </div>
              <div>
                <div className="text-faint">With Craig</div>
                <b className="text-lg text-info">{myDeals.filter((d) => d.stage === 'With Craig' || d.stage === 'Proposal').length}</b>
              </div>
              <div>
                <div className="text-faint">Active clients</div>
                <b className="text-lg text-ink">{clients.length}</b>
              </div>
              <div>
                <div className="text-faint">At risk</div>
                <b className={`text-lg ${clients.some((c) => c.last_health === 'at_risk') ? 'text-danger' : 'text-ink'}`}>
                  {clients.filter((c) => c.last_health === 'at_risk').length}
                </b>
              </div>
            </div>
            <Link to="/commissions" className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline">
              See your commissions <ArrowRight size={14} />
            </Link>
          </Card>
        </div>
      </div>

      {(isAdmin || board.length > 1) && board.length > 0 && (
        <Card pad={false}>
          <div className="flex items-center gap-2 px-5 py-4 text-sm font-semibold text-ink">
            <Trophy size={16} className="text-warn" /> Team scoreboard (this week)
          </div>
          <table className="w-full border-t border-border text-sm">
            <thead className="bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wider text-faint">
              <tr>
                <th className="px-5 py-2.5">Rep</th>
                <th className="px-5 py-2.5 text-right">Touches today</th>
                <th className="px-5 py-2.5 text-right">Touches this week</th>
                <th className="px-5 py-2.5 text-right">Calls booked</th>
                {isAdmin && <th className="px-5 py-2.5 text-right">Clients closed</th>}
              </tr>
            </thead>
            <tbody>
              {board.map((b) => (
                <tr key={b.id} className="border-t border-border">
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar name={b.name} size={26} />
                      <span className="font-medium text-ink">{b.id === me ? 'You' : b.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-2.5 text-right tnum">{b.today}</td>
                  <td className="px-5 py-2.5 text-right tnum">{b.week}</td>
                  <td className="px-5 py-2.5 text-right tnum">{b.booked}</td>
                  {isAdmin && <td className="px-5 py-2.5 text-right font-semibold text-good tnum">{b.won}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          {isAdmin && (
            <div className="border-t border-border px-5 py-3 text-[12px] text-faint">
              Won MRR across the team: {money(deals.filter((d) => d.stage === 'Closed Won').reduce((s, d) => s + (d.deal_value_mo ?? 0), 0))}
            </div>
          )}
        </Card>
      )}

      {openLead && (
        <LeadBankForm
          lead={openLead}
          team={team}
          onClose={() => {
            setOpenLead(null)
            load()
          }}
          onSaved={() => {
            setOpenLead(null)
            load()
          }}
          onChanged={() => {}}
        />
      )}
      {openClient && (
        <ClientCare
          client={openClient}
          onClose={() => {
            setOpenClient(null)
            load()
          }}
          onChanged={() => {}}
        />
      )}
      {openDeal && (
        <DealForm
          deal={openDeal}
          team={team}
          onClose={() => {
            setOpenDeal(null)
            load()
          }}
          onSaved={() => {
            setOpenDeal(null)
            load()
          }}
          onChanged={() => {}}
        />
      )}
    </div>
  )
}
