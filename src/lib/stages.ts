import type {
  BookingStage,
  LeadStage,
  SponsorStage,
  LeadBankStatus,
  SalesStage,
  ContentStatus,
  ApprovalStatus,
} from './types'

type Tone = 'neutral' | 'good' | 'warn' | 'danger' | 'info' | 'accent'

export const contentStatusTone = (s: ContentStatus | null): Tone => {
  switch (s) {
    case 'Done':
      return 'good'
    case 'Uploaded':
      return 'info'
    case 'Filmed':
      return 'accent'
    case 'Working on it':
      return 'warn'
    case 'Stuck':
    case 'refilm':
      return 'danger'
    default:
      return 'neutral'
  }
}

export const approvalTone = (s: ApprovalStatus): Tone => {
  switch (s) {
    case 'Approved':
      return 'good'
    case 'Awaiting Approval':
      return 'warn'
    case 'Revise':
      return 'danger'
    case 'Draft':
      return 'neutral'
    default:
      return 'neutral'
  }
}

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

export const salesStageBar = (s: SalesStage): string => {
  switch (s) {
    case 'Lead':
      return 'var(--faint)'
    case 'Contacted':
      return 'var(--info)'
    case 'Discovery':
      return 'var(--accent)'
    case 'With Craig':
      return 'var(--info)'
    case 'Proposal':
      return 'var(--warn)'
    case 'Closed Won':
      return 'var(--good)'
    case 'Closed Lost':
      return 'var(--danger)'
  }
}

export const leadBankTone = (
  s: LeadBankStatus,
): 'neutral' | 'good' | 'warn' | 'danger' | 'info' | 'accent' => {
  switch (s) {
    case 'New':
      return 'neutral'
    case 'Claimed':
      return 'info'
    case 'Contacted':
      return 'warn'
    case 'Call Booked':
      return 'accent'
    case 'Moved to Pipeline':
      return 'good'
    case 'Dead':
      return 'danger'
    default:
      return 'neutral'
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
