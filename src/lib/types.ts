// Types mirror the existing Supabase schema (Kinetic Portal).

export type Client = {
  id: string
  sales_owner_id?: string | null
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
  team?: string | null
  client_id?: string | null
}

// ---- Media Pitches (Qwoted / Connectively) ----
export const MEDIA_PITCH_STATUSES = ['Working on it', 'Awaiting Brooke', 'Done', 'Stuck'] as const
export type MediaPitchStatus = (typeof MEDIA_PITCH_STATUSES)[number]

export type MediaPitch = {
  id: string
  monday_item_id: number | null
  client_id: string | null
  title: string
  status: MediaPitchStatus | null
  outlet: string | null
  platform: string | null
  deadline: string | null
  pitch_type: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

// ---- B-Roll Library ----
export const BROLL_STATUSES = ['New', 'Good To Use', 'Used'] as const
export type BrollStatus = (typeof BROLL_STATUSES)[number]
export const BROLL_SETTINGS = ['Desk / Office', 'Car', 'Outdoor', 'Closing / Client', 'Lifestyle / Personal', 'Event'] as const

export type BrollAsset = {
  id: string
  monday_item_id: number | null
  client_id: string | null
  title: string
  file_url: string | null
  date_filmed: string | null
  notes: string | null
  setting_vibe: string | null
  status: BrollStatus | null
  created_at: string
  updated_at: string
}

// ---- Workflow Playbook (per-client delivery steps) ----
export type PlaybookStep = {
  id: string
  monday_item_id: number | null
  client_id: string | null
  brand: string | null
  step_order: number | null
  name: string
  stage: string | null
  owner: string | null
  tool: string | null
  cadence: string | null
  where_link: string | null
  how_to: string | null
  created_at: string
  updated_at: string
}

// ---- Phased trackers (AEO&GEO, LLC name change) ----
export const TRACKERS = [
  { key: 'AEO_GEO', label: 'AEO & GEO' },
  { key: 'LLC_NAME_CHANGE', label: 'LLC Name Change' },
] as const

export type TrackerItem = {
  id: string
  monday_item_id: number | null
  tracker: string
  phase: string | null
  name: string
  status: string | null
  owner: string | null
  assignee: string | null
  details: string | null
  sort_order: number | null
  created_at: string
  updated_at: string
}

// ---- Shows / Episodes: BIAM (live) + Your Move (recorded) ----
export const SHOWS = ['BIAM', 'Your Move'] as const
export type Show = (typeof SHOWS)[number]

export const BIAM_STATUSES = [
  'Booking',
  'Confirmed',
  'Promo Built',
  'Live',
  'Repurposed',
  'Cancelled',
] as const
export const YOUR_MOVE_STATUSES = [
  'Idea',
  'Guest Confirmed',
  'Scheduled',
  'Recorded',
  'Editing',
  'Scheduled to Post',
  'Published',
] as const
export const statusesForShow = (show: Show): readonly string[] =>
  show === 'BIAM' ? BIAM_STATUSES : YOUR_MOVE_STATUSES

export type Episode = {
  id: string
  monday_item_id: number | null
  show: Show
  title: string
  guest: string | null
  guest_org: string | null
  guest_role: string | null
  guest_email: string | null
  guest_ig: string | null
  guest_state: string | null
  status: string | null
  owner: string | null
  air_date: string | null
  record_date: string | null
  publish_date: string | null
  topic_hook: string | null
  pre_show_copy: string | null
  post_show_copy: string | null
  run_of_show_url: string | null
  calendly_link: string | null
  recording_link: string | null
  edited_cuts_link: string | null
  posting_status: string | null
  total_viewers: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

export const PROMO_REEL_STATUSES = [
  'Not Started',
  'Working on it',
  'Filmed',
  'In Approval',
  'Done',
  'Stuck',
] as const
export type PromoReelStatus = (typeof PROMO_REEL_STATUSES)[number]

export type PromoReel = {
  id: string
  monday_item_id: number | null
  episode_id: string | null
  title: string
  owner: string | null
  due_by: string | null
  status: PromoReelStatus | null
  priority: string | null
  script_card_url: string | null
  caption: string | null
  final_video_url: string | null
  posted_link: string | null
  asset_link: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

// ---- Content Production + Approvals (migrated from monday.com) ----
export const CONTENT_BRANDS = ['Optimal WorkLife', 'Bank on Brooke', 'Kinetic Social'] as const
export type ContentBrand = (typeof CONTENT_BRANDS)[number]

export const CONTENT_STATUSES = [
  'Not Started',
  'Working on it',
  'Filmed',
  'Uploaded',
  'refilm',
  'Stuck',
  'Done',
] as const
export type ContentStatus = (typeof CONTENT_STATUSES)[number]

export const CONTENT_PLATFORMS = ['Instagram', 'Facebook', 'TikTok', 'LinkedIn'] as const

export type ContentItem = {
  id: string
  monday_item_id: number | null
  client_id: string | null
  brand: string | null
  title: string
  assignee: string | null
  who_films_it: string | null
  due_by: string | null
  status: ContentStatus | null
  priority: string | null
  script_card_url: string | null
  clip_url: string | null
  post_date: string | null
  post_time: string | null
  platforms: string[] | null
  notes: string | null
  posted_link: string | null
  is_done: boolean
  created_at: string
  updated_at: string
}

export const APPROVAL_STATUSES = ['Draft', 'Awaiting Approval', 'Approved', 'Revise'] as const
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number]

export type ContentApproval = {
  id: string
  monday_item_id: number | null
  client_id: string | null
  brand: string | null
  title: string
  status: ApprovalStatus
  approve_by: string | null
  heyorca_link: string | null
  owner: string | null
  notes: string | null
  approved_at: string | null
  created_at: string
  updated_at: string
}

// ---- Lead Bank: raw weekly sourced-lead inbox (migrated from monday.com) ----
export const LEAD_BANK_STATUSES = [
  'New',
  'Claimed',
  'Contacted',
  'Call Booked',
  'Moved to Pipeline',
  'Dead',
] as const
export type LeadBankStatus = (typeof LEAD_BANK_STATUSES)[number]

export const LEAD_BANK_INDUSTRIES = [
  'Coaching & Consulting',
  'Local Services',
  'Health & Wellness',
  'Home Services',
  'Hospitality',
  'Staffing',
  'Lending & Finance',
  'Professional Services',
  'DTC Brand',
] as const

// ---- Sales Pipeline: closer deals + commission (migrated from monday.com) ----
export const SALES_STAGES = [
  'Lead',
  'Contacted',
  'Discovery',
  'With Craig',
  'Proposal',
  'Closed Won',
  'Closed Lost',
] as const
export type SalesStage = (typeof SALES_STAGES)[number]
export const SALES_PACKAGES = ['Starter', 'Growth', 'Pro'] as const
export const COMMISSION_STATES = ['Not yet', 'Partial', 'Paid'] as const

export type SalesDeal = {
  id: string
  monday_item_id: number | null
  name: string
  closer: string | null
  deal_value_mo: number | null
  sign_on_bonus: number | null
  residual_pct: number | null
  sign_on_vest_date: string | null
  client_id?: string | null
  client_email: string | null
  stage: SalesStage
  package: (typeof SALES_PACKAGES)[number] | null
  commission_paid: (typeof COMMISSION_STATES)[number] | null
  notes: string | null
  owner_id?: string | null
  lead_bank_id?: string | null
  next_step?: string | null
  next_step_date?: string | null
  closed_at?: string | null
  lost_reason?: string | null
  handoff?: Handoff | null
  handoff_at?: string | null
  closing_call_at?: string | null
  tier_at_close?: number | null
  created_at: string
  updated_at: string
}

export type LeadBankItem = {
  id: string
  monday_item_id: number | null
  name: string
  status: LeadBankStatus
  claimed_by: string | null
  industry: string | null
  contact_name: string | null
  email: string | null
  phone: string | null
  website: string | null
  social: string | null
  location: string | null
  fit_score: number | null
  angle: string | null
  week_label: string | null
  lead_id: string | null
  added_at: string | null
  owner_id?: string | null
  claimed_at?: string | null
  last_touch_at?: string | null
  next_follow_up?: string | null
  touch_count?: number | null
  target_type?: string | null
  fit_note?: string | null
  fit_score_before?: number | null
  created_at: string
  updated_at: string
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

// What a rep hands Craig when a deal is ready to close.
export type Handoff = {
  decision_maker: string
  spoke_with_owner: boolean
  looks_like: string
  wants: string
  pain: string
  customer_value: string
  heard_price: string
  timeline: string
  package_lean: string
  best_contact: string
  concerns: string
  notes: string
  rep_on_call: boolean
}
