import { supabase } from './supabase'
import { practiceOn } from './practice'

type NotePayload = { title: string; body?: string | null; kind?: string; link?: string }

// All admin/staff users (the internal team), excluding demo accounts.
async function staffUserIds(): Promise<string[]> {
  const { data } = await supabase.from('profiles').select('id, email, role').in('role', ['admin', 'staff'])
  return (data ?? []).filter((p) => !/^demo/i.test(p.email ?? '')).map((p) => p.id)
}

async function insertNotes(userIds: string[], n: NotePayload) {
  if (!userIds.length) return
  await supabase.from('notifications').insert(
    userIds.map((user_id) => ({ user_id, title: n.title, body: n.body ?? null, kind: n.kind ?? null, link: n.link ?? null })),
  )
}

// Admins only (Craig). Used for sales events the reps should not be spammed with.
export async function notifyAdmins(n: NotePayload) {
  if (practiceOn()) return // practice mode never pings Craig
  const { data } = await supabase.from('profiles').select('id, email').eq('role', 'admin')
  await insertNotes((data ?? []).filter((p) => !/^demo/i.test(p.email ?? '')).map((p) => p.id), n)
}

export async function notifyStaff(n: NotePayload) {
  await insertNotes(await staffUserIds(), n)
}

async function notifyClientUsers(clientId: string, n: NotePayload) {
  const { data } = await supabase.from('profiles').select('id').eq('client_id', clientId)
  await insertNotes((data ?? []).map((p) => p.id), n)
}

async function clientEmail(clientId: string): Promise<string | null> {
  const { data } = await supabase.from('clients').select('email').eq('id', clientId).maybeSingle()
  return (data as { email: string | null } | null)?.email ?? null
}

// Fire-and-forget email through the existing Resend edge function.
export async function sendEmail(body: {
  to: string | string[]
  subject: string
  html?: string
  text?: string
  replyTo?: string
}) {
  try {
    await supabase.functions.invoke('send-email', { body })
  } catch {
    /* non-blocking: a failed notification email must not block the status change */
  }
}

// ---- Domain automations (called from the pages on status change) ----

// Content approval status changed. Awaiting Approval => alert the client
// (in-app + email). Revise => ping the internal team.
export async function onApprovalStatusChange(row: {
  client_id: string | null
  brand: string | null
  title: string
  heyorca_link: string | null
}, next: string) {
  const brand = row.brand || 'your'
  if (next === 'Awaiting Approval') {
    if (row.client_id) {
      await notifyClientUsers(row.client_id, {
        title: `${brand}: posts ready to approve`,
        body: row.title,
        kind: 'approval',
        link: '/approvals',
      })
      const email = await clientEmail(row.client_id)
      if (email) {
        const link = row.heyorca_link
        await sendEmail({
          to: email,
          subject: `Your ${brand} posts are ready to approve`,
          html: `<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;color:#0E0E18;line-height:1.5">
<p>Hi,</p>
<p>This week's ${brand} content is ready for your review (${row.title}).</p>
${link ? `<p><a href="${link}" style="color:#FF2E63;font-weight:600">Open the approval link</a> to approve or request changes.</p>` : `<p>Log in to the portal to approve or request changes.</p>`}
<p>Thanks,<br>Kinetic Management</p>
</div>`,
          text: `Hi, this week's ${brand} content is ready for your review (${row.title}). ${link ? `Approve or request changes here: ${link}` : 'Log in to the portal to approve or request changes.'} Thanks, Kinetic Management`,
        })
      }
    }
  } else if (next === 'Revise') {
    await notifyStaff({
      title: 'Client requested changes',
      body: `${row.title}${row.brand ? ` (${row.brand})` : ''}`,
      kind: 'revise',
      link: '/approvals',
    })
  }
}

// Content production status changed. Uploaded/Filmed => ping the team it's ready.
export async function onContentStatusChange(row: { title: string; brand: string | null }, next: string) {
  if (next === 'Uploaded' || next === 'Filmed') {
    await notifyStaff({
      title: next === 'Uploaded' ? 'Clip uploaded' : 'Content filmed',
      body: `${row.title}${row.brand ? ` (${row.brand})` : ''} is ready to move forward`,
      kind: 'content',
      link: '/production',
    })
  }
}
