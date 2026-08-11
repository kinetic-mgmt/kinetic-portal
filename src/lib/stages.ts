import type { BookingStage, LeadStage, SponsorStage } from './types'

type Tone = 'neutral' | 'good' | 'warn' | 'danger' | 'info' | 'accent'

export const stageTone = (s: BookingStage): Tone => {
  switch (s) {
    case 'Prospecting':
      return 'neutral'
    case 'Pitched':
      return 'info'
    case 'Negotiating':
      return 'warn'
    case 'Closed Won':
      return 'good'
    case 'Closed Lost':
      return 'danger'
    default:
      return 'neutral'
  }
}

// Accent bar color (CSS var) for kanban columns.
export const stageBar = (s: BookingStage): string => {
  switch (s) {
    case 'Prospecting':
      return 'var(--faint)'
    case 'Pitched':
      return 'var(--info)'
    case 'Negotiating':
      return 'var(--warn)'
    case 'Closed Won':
      return 'var(--good)'
    case 'Closed Lost':
      return 'var(--danger)'
  }
}

export const leadStageBar = (s: LeadStage): string => {
  switch (s) {
    case 'New Lead':
      return 'var(--faint)'
    case 'Contacted':
      return 'var(--info)'
    case 'Call Booked':
      return 'var(--accent)'
    case 'Proposal Sent':
      return 'var(--warn)'
    case 'Signed':
      return 'var(--good)'
  }
}

export const sourceTone = (s: string | null): 'good' | 'info' | 'neutral' => {
  if (s === 'Inbound') return 'good'
  if (s === 'Referral') return 'info'
  return 'neutral'
}

export const sponsorStageBar = (s: SponsorStage): string => {
  switch (s) {
    case 'To Contact':
      return 'var(--faint)'
    case 'Sent':
      return 'var(--info)'
    case 'Follow-up Due':
      return 'var(--warn)'
    case 'Replied':
      return 'var(--accent)'
    case 'Committed':
      return 'var(--good)'
    case 'Declined':
      return 'var(--danger)'
    case 'Dropped':
      return 'var(--danger)'
  }
}
