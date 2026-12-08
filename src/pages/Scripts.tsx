import { useState } from 'react'
import { Copy, Check, MessageSquareQuote, ShieldQuestion, Package } from 'lucide-react'
import { SCRIPT_GROUPS, OBJECTIONS, PACKAGE_PICKER } from '../lib/scripts'
import { ADD_ONS, BOOKING_LINK } from '../lib/sales'
import { Card, Button } from '../components/ui'

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false)
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setOk(true)
        setTimeout(() => setOk(false), 1500)
      }}
    >
      {ok ? <Check size={14} /> : <Copy size={14} />} {ok ? 'Copied' : 'Copy'}
    </Button>
  )
}

const TABS = [
  ...SCRIPT_GROUPS.map((g) => ({ id: g.id, label: g.title })),
  { id: 'objections', label: 'Objections' },
  { id: 'packages', label: 'Package Picker' },
]

export function Scripts() {
  const [tab, setTab] = useState('email')
  const group = SCRIPT_GROUPS.find((g) => g.id === tab)

  return (
    <div className="anim-in mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-ink">
          <MessageSquareQuote size={24} className="text-accent" /> Scripts and Playbook
        </h1>
        <p className="mt-1 text-sm text-muted">
          Copy, then personalize. Replace every [bracket] and rewrite the first line for each person so it sounds like you. Booking link:{' '}
          <a href={BOOKING_LINK} target="_blank" rel="noreferrer" className="font-medium text-accent hover:underline">
            {BOOKING_LINK.replace('https://', '')}
          </a>
        </p>
      </div>

      <ProofSheet />

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
              tab === t.id ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {group &&
        group.scripts.map((s) => (
          <Card key={s.id}>
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <div className="text-base font-semibold text-ink">{s.title}</div>
                <div className="text-[13px] text-muted">{s.when}</div>
              </div>
              <CopyBtn text={s.text} />
            </div>
            <pre className="whitespace-pre-wrap rounded-[10px] bg-surface-2 p-4 font-sans text-[13.5px] leading-relaxed text-ink">{s.text}</pre>
          </Card>
        ))}

      {tab === 'objections' && (
        <>
          <Card>
            <div className="flex items-center gap-2 text-base font-semibold text-ink">
              <ShieldQuestion size={18} className="text-accent" /> LAER, for every objection
            </div>
            <div className="mt-2 grid gap-2 text-[13px] sm:grid-cols-4">
              {[
                ['Listen', 'Let them finish.'],
                ['Acknowledge', '"That makes total sense."'],
                ['Explore', '"What is behind that?"'],
                ['Respond', 'Answer the real concern. "Does that help?"'],
              ].map(([a, b]) => (
                <div key={a} className="rounded-[10px] bg-surface-2 p-3">
                  <div className="font-semibold text-accent">{a}</div>
                  <div className="text-muted">{b}</div>
                </div>
              ))}
            </div>
          </Card>
          {OBJECTIONS.map((o) => (
            <Card key={o.objection}>
              <div className="mb-1 text-[15px] font-semibold text-ink">"{o.objection}"</div>
              <div className="text-[14px] leading-relaxed text-muted">{o.response}</div>
            </Card>
          ))}
        </>
      )}

      {tab === 'packages' && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {PACKAGE_PICKER.map((p) => (
              <Card key={p.pkg} className={p.pkg === 'Growth' ? 'border-accent' : ''}>
                <div className="flex items-center gap-2">
                  <Package size={16} className="text-accent" />
                  <span className="text-base font-semibold text-ink">{p.pkg}</span>
                </div>
                <div className="mt-1 text-xl font-semibold text-accent">{p.price}</div>
                <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-faint">Recommend when</div>
                <div className="text-[13px] text-ink">{p.when}</div>
                <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-faint">They get</div>
                <div className="text-[13px] text-muted">{p.gets}</div>
              </Card>
            ))}
          </div>
          <Card>
            <div className="mb-2 text-base font-semibold text-ink">Add ons</div>
            <div className="divide-y divide-border">
              {ADD_ONS.map((a) => (
                <div key={a.name} className="flex justify-between py-2 text-[13px]">
                  <span className="text-ink">{a.name}</span>
                  <span className="font-semibold text-ink tnum">{a.price}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 text-[12px] text-muted">
              Campaigns: two weeks $850, one month $1,500, seasonal three months $3,500. All packages are month to month. Anything custom goes to Craig.
            </div>
          </Card>
        </>
      )}
    </div>
  )
}

const PROOF_URL = new URL('proof/loan-officer.html', window.location.origin + import.meta.env.BASE_URL).href

function ProofSheet() {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-base font-semibold text-ink">Proof sheet: a loan officer with a personal brand</div>
          <div className="mt-1 text-[13px] text-muted">
            Real results from one of our clients, name withheld: 16,194 views a month in May to 94,046 in October, 116 conversations a month, 100 percent positive mentions. Send it after a real conversation, never as a cold opener. Never say who the client is.
          </div>
          <a href={PROOF_URL} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[13px] font-semibold text-accent hover:underline">
            Open the proof sheet
          </a>
        </div>
        <CopyBtn text={PROOF_URL} />
      </div>
    </Card>
  )
}
