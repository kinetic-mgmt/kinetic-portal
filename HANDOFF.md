# Kinetic Portal v2 — Build Handoff

Internal handoff for continuing the **Kinetic Management CRM / ops platform** build.
This is Kinetic infrastructure — keep it in its own thread, separate from client work (e.g. Sarah's brand deals).

_Last updated: 2026-08-11_

---

## What it is
Kinetic's internal talent-management platform — "our own monday.com." Tracks the client roster, the brand-deal pipeline, the client-acquisition pipeline, and tasks. It's a ground-up rebuild of the aging vanilla-JS "Kinetic Portal" (which was one 4,000-line file and felt buggy). Same business, modern app.

## Where everything lives
- **Live app:** https://kinetic-mgmt.github.io/kinetic-portal/ — log in with existing Portal credentials (craig@kinetic-mgmt.com)
- **Repo:** github.com/kinetic-mgmt/kinetic-portal — **public**; auto-builds + deploys on every push to `main`
- **Local code:** `~/Desktop/Kinetic Management/kinetic-portal-v2`
- **Backend:** existing Supabase project **"Kinetic Portal"** — id `anmatvjnskcbgsosxwol` (org Kinetic Management `zkpoxeyytkxjammnijxg`). Shared with the OLD portal (dashboard.kinetic-mgmt.com) + its iOS app — same database, same data.

## Stack
React + **Vite (pinned v7)** + TypeScript + Tailwind v4 + react-router (**HashRouter**) + @supabase/supabase-js + lucide-react + @fontsource-variable/inter.
Branding: Kinetic pink→orange→cyan gradient + Inter; ships **light and dark**; "Powered by Kinetic Management" in the shell.

## How to deploy
`git push origin main` → GitHub Actions (`.github/workflows/deploy.yml`) builds on GitHub's runners → publishes to Pages. Live in ~1–2 min. **GitHub does the build on purpose** (see gotcha #1).

## What's built
- **Auth** — Supabase email/password + "Forgot password?" reset flow
- **Dashboard** — Active Clients · Monthly Recurring (retainers) · Open Pipeline · Closed Won · Your Commission; pipeline-by-stage chart; tasks; recent deals
- **Client Pipeline** (acquisition funnel) — `leads` kanban: New Lead → Contacted → Call Booked → Proposal Sent → Signed; "Convert to client"
- **Clients CRM** — searchable table; add/edit modal (socials + follower counts, commission %, **billing type**, **monthly retainer**, next action, notes); **Remove** = archive (status='inactive')
- **Brand Deals** — kanban Prospecting → Pitched → Negotiating → Closed Won/Lost; drag-drop; auto 15% commission; add/edit/delete
- **Tasks** — list, check off, add

## Data model
- `clients` (existing) — talent fields + `billing_type`, `retainer` (monthly recurring), `commission_rate`, socials, `status`. Active views filter `is_demo=false AND status<>'inactive'`.
- `bookings` — brand-deals pipeline (`status`, `value`, `comm_rate`, generated `commission`).
- `leads` — **new table** for the acquisition pipeline (created this build). RLS `is_staff()`.
- RLS pattern across the DB: `is_staff()` helper gates admin/staff.

## Current data state
- **3 active real clients:** Brooke Gagliardi-Young (Bank on Brooke — $1,500/mo retainer, mortgage lender), Josh Young (Optimal Worklife — $1,500/mo retainer), Sarah Talks (commission client).
- **32 other real clients archived** (status='inactive'), not deleted. **5 demo records kept** (used for the iOS app's App Store review).
- Sarah's `bookings` (Olipop/Cameo pitched + 9 prospecting) live here but are managed in the **Sarah brand-deals** thread.

## Gotchas & decisions (read before building)
1. **Vite dev + build HANG in the agent Bash sandbox** (0% CPU, never binds) — reproduced across vite 7/8, react-only config, sandbox on/off. Do **not** run vite locally in-agent; let GitHub Actions build. Vite pinned to v7.
2. **Hard DELETE on this Supabase DB is blocked** by the auto-mode classifier (permanent-deletion guardrail). Use archive (`status='inactive'`). INSERT/UPDATE are fine.
3. **HashRouter** (not BrowserRouter) + vite `base:'/kinetic-portal/'` for GitHub Pages.
4. Repo is **public** (Pages on the free org needs it). No secrets in code — only the public Supabase anon key, already public in the old app.
5. **Email HTML backgrounds** (unrelated to the app, but for branded outreach) need `bgcolor` attributes or Gmail drops them.

## Pending / roadmap
- **Phase 2:** Invoices · Contracts + e-sign · **Money/Transactions** (log real income vs. the agreed retainer figure) · profit-split (50/30/20 lives in `app_settings`)
- Content calendar · reporting/analytics · reminders
- **Custom domain** `portal.kinetic-mgmt.com` — add a DNS CNAME (`portal` → `kinetic-mgmt.github.io`), set the Pages custom domain, then change vite `base` to `/`
- Mobile/iOS **deferred** — desktop-only by Craig's choice

## Persistent memory (auto-loads in any conversation)
- `kinetic-portal-v2-build.md` — this build's state + gotchas
- `kinetic-portal.md` — the platform overview + client-roster decisions
