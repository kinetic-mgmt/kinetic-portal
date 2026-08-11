// Types mirror the existing Supabase schema (Kinetic Portal).

export type Client = {
  id: string
  name: string
  company: string | null
  type: string | null
  status: string | null
  phone: string | null
  email: string | null
  services: string | null
  source: string | null
  niche: string | null
  media_kit: string | null
  instagram: string | null
  instagram_followers: number | null
  tiktok: string | null
  tiktok_followers: number | null
  youtube: string | null
  youtube_subscribers: number | null
  commission_rate: number | null
  brand_deal_rate: number | null
  past_deals: string | null
  billing_type: string | null
  retainer: number | null
  contract_start: string | null
  contract_end: string | null
  next_action: string | null
  health_score: number | null
  last_contact_at: string | null
  notes: string | null
  created_at: string
  updated_at: string
  is_demo: boolean
}

export const BOOKING_STAGES = [
  'Prospecting',
  'Pitched',
  'Negotiating',
  'Closed Won',
  'Closed Lost',
] as const
export type BookingStage = (typeof BOOKING_STAGES)[number]

export type Booking = {
  id: string
  client_id: string | null
  brand: string
  type: string | null
  status: BookingStage
  value: number | null
  comm_rate: number | null
  commission: number | null
  close_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export type Task = {
  id: string
  client_id: string | null
  project_id: string | null
  title: string
  type: string | null
  priority: 'High' | 'Medium' | 'Low' | null
  status: 'open' | 'done'
  due_date: string | null
  notes: string | null
  done_at: string | null
  created_at: string
  updated_at: string
}

export type Invoice = {
  id: string
  client_id: string | null
  number: string | null
  title: string | null
  amount: number
  status: 'unpaid' | 'paid' | 'void'
  due_date: string | null
  paid_date: string | null
  created_at: string
}

export const LEAD_STAGES = [
  'New Lead',
  'Contacted',
  'Call Booked',
  'Proposal Sent',
  'Signed',
] as const
export type LeadStage = (typeof LEAD_STAGES)[number]
export const LEAD_SOURCES = ['Inbound', 'Referral', 'Outreach'] as const

export type Lead = {
  id: string
  name: string
  platform: string | null
  followers: number | null
  source: 'Inbound' | 'Referral' | 'Outreach' | null
  stage: LeadStage
  next_action: string | null
  follow_up_date: string | null
  notes: string | null
  client_id: string | null
  created_at: string
  updated_at: string
}

export type Profile = {
  id: string
  email: string
  name: string | null
  role: 'admin' | 'client' | 'staff'
  avatar_url: string | null
}

// ---- Sponsors: multi-tracker sponsorship pipeline ----
export const SPONSOR_STAGES = [
  'To Contact',
  'Sent',
  'Follow-up Due',
  'Replied',
  'Committed',
  'Declined',
  'Dropped',
] as const
export type SponsorStage = (typeof SPONSOR_STAGES)[number]

export const SPONSOR_CATEGORIES = [
  'Pet',
  'Luxury',
  'Food/Bev',
  'Financial',
  'Real estate-adjacent',
  'Other',
] as const

export type SponsorCampaign = {
  id: string
  name: string
  client_id: string | null
  description: string | null
  event_date: string | null
  goal_amount: number | null
  status: 'active' | 'archived'
  created_at: string
  updated_at: string
}

export type Sponsor = {
  id: string
  campaign_id: string | null
  business: string
  category: string | null
  contact_name: string | null
  email: string | null
  phone: string | null
  status: SponsorStage
  level: string | null
  amount: number | null
  in_kind: string | null
  sent_date: string | null
  next_action: string | null
  next_action_date: string | null
  source: string | null
  notes: string | null
  created_at: string
  updated_at: string
}
