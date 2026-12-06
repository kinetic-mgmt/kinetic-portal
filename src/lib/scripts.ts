// Copy ready scripts for the sales team. [Brackets] are placeholders to replace.
// Client facing copy follows Kinetic's writing rules: no emojis, no dashes.

export type Script = { id: string; title: string; when: string; text: string }
export type ScriptGroup = { id: string; title: string; scripts: Script[] }

export const SCRIPT_GROUPS: ScriptGroup[] = [
  {
    id: 'email',
    title: 'Email',
    scripts: [
      {
        id: 'email_first',
        title: 'First touch email',
        when: 'Day 0. Rewrite the first line for every person.',
        text: `Subject: [short, specific, lowercase, e.g. "your reviews vs your instagram"]

Hi [First name], [specific observation about their business].

[Why it matters to them in one sentence, e.g. "Customers scroll before they call, and right now they cannot see any of that."]

Kinetic handles social for owner run businesses start to finish, so it actually gets done every week.

Worth a 15 minute call next week?

[Your name]
Kinetic Management`,
      },
      {
        id: 'email_day4',
        title: 'Follow up, day 4',
        when: 'No reply to the first touch. Add something new.',
        text: `Hi [First name], one quick idea for [Business]: [one specific content idea, e.g. "a 20 second before and after reel of your last remodel would likely outperform anything on your page right now"].

That is the kind of thing we would plan and post for you every week. Open to a short call [Tuesday or Thursday]?

[Your name]`,
      },
      {
        id: 'email_day10',
        title: 'Close the loop, day 10',
        when: 'Final follow up. Then mark the lead Dead.',
        text: `Hi [First name], I have reached out a couple of times, so I will assume now is not the right time.

If social ever moves up the list, I am easy to find. Wishing you a great quarter.

[Your name]`,
      },
      {
        id: 'email_booked',
        title: 'Booking confirmation',
        when: 'Right after they agree to a discovery call.',
        text: `Hi [First name], great talking with you. You are set for [day] at [time] [timezone].

To make it useful, I will ask about your goals for [Business], who your best customers are, and what you are doing on social today. Nothing to prepare.

Here is the link: [meeting link]

Talk soon,
[Your name]`,
      },
      {
        id: 'email_recap',
        title: 'Proposal recap email',
        when: 'Within 1 hour after the discovery call where you recommended a package.',
        text: `Hi [First name], thanks for the time today. Here is what I heard:

Goals: [their goal, in their words]
What is in the way: [their pain, in their words]
What it is costing: [their words]

My recommendation is [Package] at [price] a month, month to month:
[Feature 1 tied to their goal]
[Feature 2 tied to their pain]
[Feature 3 tied to their goal]

Next step: [the agreed next step and date]. If you want to get started, reply "let's go" and Craig, our founder, will send the agreement and set your start date for the 1st or the 15th.

[Your name]
Kinetic Management`,
      },
      {
        id: 'email_thanks',
        title: 'New client thank you',
        when: 'Same day they say yes.',
        text: `Hi [First name], welcome to Kinetic. Really glad you are on board.

Craig will send your agreement shortly, and our team will set up a welcome call to get to know [Business] and plan your first month.

I will check in along the way. Anything you need, just reply here.

[Your name]`,
      },
      {
        id: 'email_referral',
        title: 'Referral ask',
        when: 'Any happy conversation, including a friendly no.',
        text: `Hi [First name], thanks again for the conversation. One quick ask: do you know another owner who is great at what they do but never has time for social? I would be glad to help them the same way. A name and an intro is plenty.

[Your name]`,
      },
    ],
  },
  {
    id: 'phone',
    title: 'Phone',
    scripts: [
      {
        id: 'call_opener',
        title: 'Cold call opener',
        when: 'Every cold call. Stand up, smile, lead open in the portal.',
        text: `"Hi [First name], this is [Your name] with Kinetic Management. I know I am calling out of the blue. Can I take 30 seconds to tell you why I called, and you can tell me if it is worth talking more?"

(Wait for "sure.")

"I was looking at [Business] and noticed [angle]. We run social media for owner led businesses start to finish. Most owners I talk to know they should be posting more but never have the time. Is that true for you, or do you have it handled?"

IF IT IS A PROBLEM:
"Makes sense. Let's grab 30 minutes so I can understand what you need and show you how we would help. Does Tuesday or Thursday work better?"

IF THEY HAVE IT HANDLED:
"Great. Who handles it for you now? ... How is it going?"

IF BUSY:
"No problem. When is a better time for a two minute call?" (Log the date.)`,
      },
      {
        id: 'call_vm',
        title: 'Voicemail',
        when: 'Under 20 seconds. Then send the first touch email.',
        text: `"Hi [First name], [Your name] with Kinetic Management. I noticed [short angle] and had an idea for you. I will send a quick email too. My number is [number]. Again, [Your name], [number]."`,
      },
      {
        id: 'call_gatekeeper',
        title: 'Getting past the front desk',
        when: 'Someone other than the owner answers.',
        text: `"Hi, this is [Your name] with Kinetic Management. Could you help me out? I am trying to reach whoever handles your social media and marketing. Is that [Owner name], or someone else?"

If they ask what it is about:
"I had an idea about your Instagram and wanted to run it by the right person. When is the best time to catch them?"`,
      },
      {
        id: 'text_after_vm',
        title: 'Text after a voicemail',
        when: 'Only to business numbers, once, after a call attempt.',
        text: `Hi [First name], [Your name] from Kinetic Management. Just left you a voicemail about [Business]'s Instagram. Happy to share the idea by email or a quick call, whichever is easier.`,
      },
    ],
  },
  {
    id: 'social',
    title: 'Social DMs',
    scripts: [
      {
        id: 'dm_ig',
        title: 'Instagram DM',
        when: 'After you genuinely engage with one of their posts.',
        text: `Hey [First name], love the [specific post or thing]. Quick question: who handles your Instagram right now? I work with owner run [industry] businesses on their social, and I had an idea for your page.`,
      },
      {
        id: 'dm_li',
        title: 'LinkedIn connection note',
        when: 'Connection request to a founder or owner.',
        text: `Hi [First name], I came across [Business] and [specific observation]. I help founder led businesses show up consistently on social. Would love to connect.`,
      },
    ],
  },
  {
    id: 'calls',
    title: 'Discovery Call',
    scripts: [
      {
        id: 'disc_full',
        title: 'Discovery call script (30 minutes)',
        when: 'Open this before every discovery call.',
        text: `1. RAPPORT (2 min)
"How is your week going?" Keep it real and short.

2. AGENDA (1 min)
"Here is what I was thinking: I would love to learn about [Business] and where social fits in. If it makes sense, I will share how we would help. If not, I will tell you that too. Sound good?"

3. SITUATION (7 min)
"Tell me about [Business]. How did you get started?"
"Who is your ideal customer?"
"Where are you showing up today? What are you posting, and how often?"
"Who handles social now, and how much time does it take?"

4. PAIN AND IMPACT (10 min)
"What is working, and what is not?"
"Tell me more about that." / "Why is that important?"
"What happens if nothing changes in the next 6 months?"
"What is a new customer worth to you over a year?"
"What has stopped you from fixing this already?"
"Besides you, who else is involved in a decision like this?"
BUDGET: "Our packages run from $1,500 to $4,000 a month depending on volume and video. Is that in the range you were thinking?"

5. SUMMARIZE (3 min)
"Let me make sure I have this right: [goals], [pain], [what one customer is worth]. Did I miss anything?"
"From what you told me, [Package] is probably the right fit, and Craig will tailor it to you."

6. BOOK CRAIG (5 min)
"The next step is a 30 minute call with Craig, our founder. He builds the plan for every client personally and will show you exactly what we would do for [Business]. Let's grab a time right now while we are both here."
Open Craig's calendar and book it together, live. Read the time back: "You are set for [day] at [time]. You will get an invite, and I will send a quick intro email to you and Craig today."
NOT READY: "What do you want to be sure about before you meet Craig?" Answer it, or set a follow up date.

AFTER (within 1 hour): log it as a Meeting, click "Hand off to Craig" on the deal and fill in every field, then send the double intro email.`,
      },
      {
        id: 'handoff_intro',
        title: 'Double intro email (you, the client and Craig)',
        when: 'Within 1 hour of booking the closing call. CC Craig.',
        text: `Subject: [Client first name], meet Craig

Hi [Client first name],

Thanks again for the time today. As promised, I am connecting you with Craig Rogers, the founder of Kinetic. You two are set for [day] at [time].

Craig, [Client first name] runs [Business]. [One sentence on what they want, in their words.]

[Client first name], Craig will walk you through exactly what we would build for you. Talk soon.

[Your name]
Kinetic Management`,
      },
      {
        id: 'handoff_confirm',
        title: 'Confirm the closing call (text, day before)',
        when: 'The day before the call with Craig.',
        text: `Hi [Client first name], [Your name] from Kinetic. Just confirming your call with Craig tomorrow at [time]. He is looking forward to it. Anything you want him to come ready with?`,
      },
      {
        id: 'handoff_transition',
        title: 'Moving them to Craig (on the call)',
        when: 'When they ask about price details, contracts or custom work.',
        text: `That is a great question, and it is exactly what Craig covers. He builds every plan personally, so you get the right answer instead of my guess. Let's get you on his calendar. Does [day] or [day] work better?`,
      },
      {
        id: 'handoff',
        title: 'Quick note to Craig (if he needs it fast)',
        when: 'Only if something is urgent. The "Hand off to Craig" form on the deal is the main handoff.',
        text: `[Client business] wants [Package] at [price]/mo.
Contact: [Name], [email], [phone]
Start: [1st or 15th]
Add ons: [any, or none]
Notes: [anything they care about, special requests, decision maker]`,
      },
    ],
  },
  {
    id: 'clients',
    title: 'Client check ins',
    scripts: [
      {
        id: 'ci_call',
        title: 'Check in call',
        when: 'Every 14 days in the first 90 days, then every 30. 5 to 10 minutes.',
        text: `Hi [First name], it is [Your name] from Kinetic. Do you have 5 minutes? I just wanted to check in.

How is everything feeling with Kinetic so far?
[Listen. Do not interrupt. Write down their words.]

By the way, [one win: "your post on Tuesday got twice your usual views" or "you picked up 40 new followers this month"].

Is there anything you wish we were doing more of?

Thank you, that really helps. I will pass it to the team, and I will check in again around [date].`,
      },
      {
        id: 'ci_text',
        title: 'Check in text',
        when: 'For clients who prefer text, or after a missed call.',
        text: `Hi [First name], [Your name] from Kinetic here. Just checking in. How is everything feeling with your content lately? Anything you wish we were doing more of?`,
      },
      {
        id: 'ci_email',
        title: 'Check in email',
        when: 'When they are hard to reach by phone.',
        text: `Subject: quick check in

Hi [First name],

Just checking in to see how everything is going. [One win, e.g. "Your reel last week was your best performing post this quarter."]

Is there anything you wish we were doing more of? Even a one line reply helps.

[Your name]
Kinetic Management`,
      },
      {
        id: 'ci_unhappy',
        title: 'When they are unhappy',
        when: 'Any complaint, frustration or talk of canceling. Log it as At risk.',
        text: `Thank you for telling me. I am sorry it has felt that way, and I want to make it right.

Can you tell me a little more about [the issue]?
[Listen. Repeat it back so they know you heard it.]

I am going to get this to Craig today, and one of us will follow up with you by [day]. Does that work?`,
      },
      {
        id: 'ci_referral',
        title: 'Referral ask (happy client)',
        when: 'Only after they say something positive.',
        text: `I am really glad to hear that. Most of our clients come from people like you, so I have to ask: is there another business owner you know who is stuck on their social? I would love an intro, and I promise to take great care of them.`,
      },
    ],
  },
  {
    id: 'industry',
    title: 'Industry openers',
    scripts: [
      {
        id: 'ind_brand_dm',
        title: 'Personal brand DM (Bank on Brooke style)',
        when: 'Loan officers, real estate agents, financial advisors, insurance agents. Our first choice. Instagram DM or email.',
        text: `Hi [First name], [specific observation, e.g. "140 five star reviews and your clients keep saying you made their first home feel easy, but your feed is mostly rate graphics"].

People hire you, not a company, so your content should look and sound like you.

Kinetic builds personal brands for top producers here in Oklahoma, start to finish, so past clients and partners never forget your name.

Open to a quick 15 minute call next week?

[Your name], Kinetic Management`,
      },
      {
        id: 'ind_brand_call',
        title: 'Personal brand call opener',
        when: 'Producers are busy and often in the car. Ask for 30 seconds.',
        text: `Hi [First name], this is [Your name] with Kinetic Management. Do you have 30 seconds for why I called?

[Yes]

We build personal brands for top loan officers and agents, so past clients and referral partners see you every week and think of you first. Quick question: where does most of your business come from right now?

[Listen. Then:] And when a past client is ready to move or refinance in two years, how do they remember you?`,
      },
      {
        id: 'ind_trades_email',
        title: 'Trades and home services email (SRS style)',
        when: 'Roofing, HVAC, plumbing, remodeling, restoration and other owner run trades. Send to the owner by name.',
        text: `Subject: [their company] job site videos

Hi [Owner first name], [specific observation, e.g. "280 Google reviews keep mentioning how clean your crews leave a job, but there is not one video of your work on Facebook"].

Homeowners check you out before they call. Right now they cannot see the work your reviews talk about.

Kinetic films and posts your real jobs every week, start to finish, so you stay busy without paying for more leads.

Worth a 15 minute call next week?

[Your name]
Kinetic Management`,
      },
      {
        id: 'ind_b2b_email',
        title: 'Business services email (OWL style)',
        when: 'Benefits, workers comp, insurance, PEO, payroll, staffing, CPAs, lenders, business attorneys, IT.',
        text: `Subject: before the first meeting

Hi [Owner first name], [specific observation, e.g. "your clients rave about the money you save them on benefits, but your LinkedIn has not posted since spring"].

Business owners look you up before they take the meeting. The firm that explains costs in plain language every week is the one they already trust.

Kinetic handles that content for you, start to finish, so you are the expert people already know before referrals even mention your name.

Open to a 15 minute call next week?

[Your name]
Kinetic Management`,
      },
      {
        id: 'ind_trades_call',
        title: 'Trades cold call opener',
        when: 'Call early (7 to 8 AM) or late afternoon, when owners are off the roof.',
        text: `Hi, is this [Owner first name]? This is [Your name] with Kinetic Management here in Oklahoma. I know I caught you in the middle of the day, can I take 30 seconds and you tell me if it is worth talking?

[Yes]

I was looking at [company] and your reviews are great, but there is almost nothing online that shows your actual work. We film and post real jobs for owner run contractors so homeowners already trust you before they call. Is keeping your crews busy in the slow months something you think about?`,
      },
      {
        id: 'ind_b2b_call',
        title: 'Business services cold call opener',
        when: 'Owners of OWL style firms. Mid morning works best.',
        text: `Hi [Owner first name], this is [Your name] with Kinetic Management. Do you have 30 seconds for why I called?

[Yes]

We help owner led firms like yours, benefits, insurance, accounting, show up as the expert online, so business owners already trust you before the first meeting. Quick question: right now, where do most of your new clients come from?

[Listen. If "referrals":] That is great. What would happen to your growth if referrals slowed down for six months?`,
      },
      {
        id: 'ind_find_owner',
        title: 'Finding the owner',
        when: 'When you only have a general number or info@ address.',
        text: `Hi, I am trying to reach the owner, [name from the website if you have it]. Is [he or she or they] the best person for a quick question about how [company] shows up online? What is the best time or way to reach [them] directly?

[If they ask what it is about:] It is about showing your real work on social media. I will keep it to two minutes.`,
      },
    ],
  },
]

export const OBJECTIONS: { objection: string; response: string }[] = [
  { objection: 'It is too expensive.', response: '"I hear you. Too expensive compared to what?" Compare to the value of one customer or the cost of hiring someone. If budget is truly tight: "Starter at $1,500 gets you consistent on two platforms, and you can move up anytime."' },
  { objection: 'I can do it myself.', response: '"You absolutely can. The question is, will you, every week, for the next year? Most owners tell me it is the first thing that slips. We make sure it happens and you get your time back."' },
  { objection: 'I need to think about it.', response: '"Totally fair. What specifically do you want to be sure about?" Address that one thing, then book a follow up date.' },
  { objection: 'Send me some information.', response: '"Happy to. So I send the right thing, what would you want to see in it?" Then book a 15 minute follow up to walk through it.' },
  { objection: 'We already have someone.', response: '"Great, who handles it? How is it going?" If happy, leave the door open. If hesitant: "What would you change if you could?"' },
  { objection: 'Social does not work for my business.', response: '"What have you tried so far?" Usually inconsistent posting with no plan. "That is the most common story we hear. Consistency plus a plan is what changes it."' },
  { objection: 'I do not want a long contract.', response: '"Good news, there is none. Every package is month to month. We earn your business every month."' },
  { objection: 'Now is not a good time.', response: '"Understood. When would be a better time to revisit?" Set that as the follow up. If a busy season is coming, starting before it is ideal.' },
  { objection: 'I need to talk to my partner.', response: '"Of course. Would it help if I joined that conversation so I can answer their questions directly?" Book it.' },
  { objection: 'Can you do it cheaper?', response: '"Our pricing is the same for every client, which is fair to everyone. What I can do is match the package to your budget." Never invent a discount. Anything custom goes to Craig.' },
]

export const PACKAGE_PICKER = [
  { pkg: 'Starter', price: '$1,500 / mo', when: 'Solo founder or small local business, tight budget, needs consistency on 1 or 2 platforms, no video.', gets: '2 platforms, 12 posts a month, captions and scheduling, 1 revision round, monthly report.' },
  { pkg: 'Growth', price: '$2,500 / mo', when: 'DEFAULT. Ready to grow, wants short form video, wants engagement and strategy handled.', gets: '3 platforms, 20 posts including video, Stories, comment and DM monitoring, monthly strategy call, monthly report.' },
  { pkg: 'Pro', price: '$4,000 / mo', when: 'Established and multi platform, high volume, wants video production and a hands on partnership.', gets: '4+ platforms, 30+ posts, heavy video, community management, shoot coordination, quarterly brand check, biweekly strategy.' },
]
