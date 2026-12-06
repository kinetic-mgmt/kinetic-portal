// Kinetic Sales Academy. Written for people who have never sold before.
// Every lesson: plain teaching, an example, key takeaways, one "do this now"
// action inside the portal, and a short quiz (80% to pass).

export type QuizQ = { q: string; options: string[]; answer: number; why: string }
export type Section = { heading: string; body?: string[]; bullets?: string[]; example?: { label: string; text: string } }
export type Lesson = {
  id: string
  title: string
  minutes: number
  summary: string
  sections: Section[]
  takeaways: string[]
  action: string
  quiz: QuizQ[]
}
export type Module = { id: string; title: string; blurb: string; lessons: Lesson[] }

export const PASS_SCORE = 80

export const MODULES: Module[] = [
  // ------------------------------------------------------------------ 1
  {
    id: 'm1',
    title: 'Welcome to Kinetic',
    blurb: 'Who we are, who we help, what your job is, and how you get paid.',
    lessons: [
      {
        id: 'm1l1',
        title: 'What Kinetic does (in one breath)',
        minutes: 6,
        summary: 'You cannot sell something you cannot explain simply. By the end of this lesson you can explain Kinetic in one sentence.',
        sections: [
          {
            heading: 'The one sentence',
            body: [
              'Kinetic Management is a done for you social media and brand studio for founder led businesses. We plan, create, post and report on their content every month so the owner can get back to running the business.',
              'Memorize that. When someone at a barbecue asks what you do, that is your answer. When a prospect asks what Kinetic is, that is your answer. Short beats clever.',
            ],
          },
          {
            heading: 'Who we help',
            body: [
              'Our best clients are established, OWNER LED businesses: the person who decides and pays is also the face of the business. Our three model clients show you exactly what to look for, in order of priority:',
            ],
            bullets: [
              'FIRST CHOICE, businesses like Bank on Brooke: a top producer whose name IS the brand. Mortgage lenders and loan officers, real estate agents and teams, financial advisors, insurance agents with their own book. They pay out of their own pocket and decide on the spot.',
              'Businesses like OWL: firms that sell to other business owners. Employee benefits, workers comp, insurance agencies, PEOs and payroll, staffing, CPAs and bookkeepers, commercial lenders, business attorneys, IT companies.',
              'Businesses like SRS (a roofing company): owner run trades and home services with big tickets. Roofing, HVAC, plumbing, electrical, remodeling, restoration, solar, pools, fencing, concrete, commercial contractors.',
              'Not our focus: hobby pages, brand new startups with no revenue, franchises where corporate controls marketing, and big companies with an in house team.',
            ],
          },
          {
            heading: 'The problem we solve',
            body: [
              'Almost every owner knows they "should be posting more." They are not, because they are busy, they do not know what to post, or they tried and it did not work. Their social looks stale, and they are losing attention (and customers) to competitors who show up every day.',
              'We fix that by taking the whole job off their plate. Strategy, content, captions, posting, monitoring comments, and a monthly report that shows what worked.',
            ],
          },
          {
            heading: 'Proof you can point to',
            body: [
              'We already do this for real clients, including a mortgage lender with a personal brand and a workplace benefits advisory firm. Craig has one page case studies on both. Ask him for the latest versions and keep them handy for calls. Never share a client\'s private numbers beyond what is in an approved case study.',
            ],
          },
        ],
        takeaways: [
          'Kinetic = done for you social and brand for founder led businesses.',
          'Our buyer is a busy owner who knows they should post more and is not.',
          'We sell time back, consistency, and attention that turns into customers.',
        ],
        action: 'Say the one sentence out loud three times, then text it to Craig from memory.',
        quiz: [
          {
            q: 'Which description of Kinetic is best for a prospect?',
            options: [
              'A full service omnichannel digital marketing agency leveraging content synergy',
              'A done for you social media and brand studio for founder led businesses',
              'A company that gets you more followers',
              'A software tool for scheduling posts',
            ],
            answer: 1,
            why: 'Simple and accurate wins. Jargon loses people, and we never promise follower counts.',
          },
          {
            q: 'Which of these is our ideal client?',
            options: ['A Fortune 500 company with an in house team', 'The owner of a 25 person roofing company who has never posted a job site video', 'A college student starting a hobby page', 'A government agency'],
            answer: 1,
            why: 'Established, owner led businesses like Bank on Brooke, OWL and SRS are our sweet spot.',
          },
          {
            q: 'Can you share a current client\'s private results on a sales call?',
            options: ['Yes, it helps close', 'Only if the prospect asks', 'No, only what is in an approved case study', 'Yes, if you round the numbers'],
            answer: 2,
            why: 'Client data is confidential. Use only approved case studies.',
          },
        ],
      },
      {
        id: 'm1l2',
        title: 'Your role as a Velocity Partner',
        minutes: 7,
        summary: 'Exactly what you own, what you hand off, and the seven steps of every deal.',
        sections: [
          {
            heading: 'What you own',
            body: [
              'You are the person who turns a stranger into a qualified opportunity. You find the right owners, start conversations, run the discovery call, qualify them, and book them with Craig, who closes. When Craig closes your deal, the commission is yours.',
              'You do NOT write proposals or contracts, set prices, or deliver the work. Craig closes and sends the agreement, and the Kinetic delivery team does the content.',
            ],
          },
          {
            heading: 'The 7 steps of every deal',
            bullets: [
              '1. Find. Claim leads in the Lead Bank or add businesses you find yourself.',
              '2. Reach out. Short, personal message that leads with something specific about their business.',
              '3. Discovery call. Learn their goals, pain, and budget. Listen more than you talk.',
              '4. Qualify and recommend. Confirm the 8 READY checks, share the price range, and suggest a likely package.',
              '5. Hand off to Craig. Book his closing call live, then click "Hand off to Craig" on the deal. Craig closes.',
              '6. Craig marks it Closed Won and sends the agreement. Your commission is calculated automatically.',
              '7. Stay close for 3 months. Check in. That is when your sign on bonus vests.',
            ],
          },
          {
            heading: 'Where everything lives',
            body: [
              'The Kinetic Portal is your CRM. CRM means "customer relationship management": it is simply the place where every lead, every call, every note and every deal lives. If it is not in the portal, it did not happen. That rule protects you, because the portal is also your commission record.',
            ],
          },
        ],
        takeaways: [
          'You find, start conversations, run discovery and qualify. Craig closes. You earn the commission.',
          'Craig sends contracts. Delivery does the work. You stay close for 3 months.',
          'If it is not logged in the portal, it did not happen.',
        ],
        action: 'Open the Sales Pipeline and read the guidance at the top of each column.',
        quiz: [
          {
            q: 'A qualified owner wants to move forward. What do you do?',
            options: ['Send them a contract you wrote', 'Book Craig\'s closing call live and fill in "Hand off to Craig" on the deal', 'Tell them to email the delivery team', 'Invoice them'],
            answer: 1,
            why: 'Craig runs the close and sends every agreement. You hand off.',
          },
          {
            q: 'Why log every call and email in the portal?',
            options: ['Craig likes reports', 'It is your commission record and the team\'s memory', 'It is optional', 'Only for big deals'],
            answer: 1,
            why: 'If it is not in the portal, it did not happen, including your commission.',
          },
          {
            q: 'When does your sign on bonus vest?',
            options: ['The day they sign', 'After the client\'s first paid month', 'After the client completes three paid months', 'At the end of the year'],
            answer: 2,
            why: 'Three paid months, then it pays in the next commission run.',
          },
        ],
      },
      {
        id: 'm1l3',
        title: 'How you get paid',
        minutes: 8,
        summary: 'Commission only, uncapped, with residual income that keeps coming. Learn the tiers so you know what every deal is worth.',
        sections: [
          {
            heading: 'Two ways to earn on every client',
            bullets: [
              'Sign on bonus: a one time payment, a percentage of the client\'s first month.',
              'Residual: a percentage of the client\'s monthly fee, every month they stay.',
            ],
          },
          {
            heading: 'Your tier climbs as you close',
            bullets: [
              'Tier 1, clients 1 to 3: 50% sign on, 5% residual',
              'Tier 2, clients 4 to 6: 60% sign on, 7% residual',
              'Tier 3, clients 7 to 10: 75% sign on, 10% residual',
              'Tier 4, clients 11 to 15: 85% sign on, 12% residual',
              'Tier 5, clients 16 to 20: 100% sign on, 15% residual',
              'Tier 6, client 21 and up: 100% sign on, 20% residual',
            ],
            body: ['Each client locks at the tier you were in when they signed, for the life of that client.'],
          },
          {
            heading: 'Worked example',
            example: {
              label: 'Five Growth clients ($2,500 a month)',
              text: 'Clients 1 to 3 are Tier 1: $1,250 sign on and $125 a month each. Clients 4 and 5 are Tier 2: $1,500 sign on and $175 a month each. Total: $6,750 in sign on bonuses plus $725 every month in residual for as long as they stay.',
            },
          },
          {
            heading: 'The rules',
            bullets: [
              'Paid twice a month, on the 10th and the 25th, on money Kinetic has actually collected.',
              'Residual starts with the client\'s first paid month.',
              'Sign on bonus vests after three paid months. If a client cancels before then, no bonus on that client, but you keep residual already earned.',
              'You are a 1099 independent contractor. No taxes are withheld, so set some aside.',
              'Your signed agreement is the governing document. The Commissions page in the portal tracks all of this for you.',
            ],
          },
        ],
        takeaways: [
          'Sign on bonus (once) plus residual (monthly, for life of client).',
          'More clients means a higher tier, and each client locks at its tier.',
          'Clients who stay are worth far more than clients who leave, so sell honestly.',
        ],
        action: 'Open the Commissions page and use the calculator to see what 3 Growth clients pay you.',
        quiz: [
          {
            q: 'Your first client signs Starter at $1,500 a month. What is your sign on bonus?',
            options: ['$75', '$750', '$1,500', '$150'],
            answer: 1,
            why: 'Tier 1 is 50% of the first month: $750.',
          },
          {
            q: 'Same client, what is your monthly residual?',
            options: ['$75', '$150', '$750', '$15'],
            answer: 0,
            why: 'Tier 1 residual is 5% of $1,500 = $75 a month.',
          },
          {
            q: 'A client cancels after two paid months. What happens?',
            options: ['You owe money back', 'No sign on bonus, but you keep residual already earned', 'You still get the full bonus', 'You lose everything'],
            answer: 1,
            why: 'Bonus needs 3 paid months. Earned residual is yours.',
          },
          {
            q: 'Why does selling honestly make you more money?',
            options: ['It does not', 'Happy clients stay, and residual pays every month they stay', 'Craig pays a honesty bonus', 'Honest deals close faster every time'],
            answer: 1,
            why: 'Residual rewards clients who stick. Overpromising creates cancellations.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ 2
  {
    id: 'm2',
    title: 'Sales Fundamentals for First Timers',
    blurb: 'The mindset, the math, and the truth about rejection.',
    lessons: [
      {
        id: 'm2l1',
        title: 'Selling is helping (the mindset)',
        minutes: 7,
        summary: 'Good selling is not pushy. It is finding people with a problem you can fix and helping them decide.',
        sections: [
          {
            heading: 'Forget the stereotype',
            body: [
              'You are probably picturing a pushy car salesman. That is not this job. The best salespeople are curious, honest helpers. They ask good questions, they listen, and they only recommend what fits.',
              'If a business genuinely needs help with social and we can give it, helping them say yes is a favor. If they do not need us, telling them so builds trust and often earns a referral later.',
            ],
          },
          {
            heading: 'The three beliefs of a great rep',
            bullets: [
              'I believe in what I sell. (Kinetic does real work for real clients.)',
              'My job is to find the fit, not force it.',
              'No is not personal. It is information, and it gets me closer to yes.',
            ],
          },
          {
            heading: 'What you can and cannot promise',
            body: ['You CAN promise what is in the package: the platforms, post counts, reports and calls. You can NOT promise specific results like "10,000 followers" or "20 new customers a month." Results depend on many things. Overpromising is the fastest way to lose a client and your residual.'],
          },
        ],
        takeaways: ['Curious and honest beats pushy.', 'Recommend only what fits.', 'Promise the work, never guaranteed results.'],
        action: 'Write down, in one sentence, why a busy owner is better off with Kinetic. Keep it near your desk.',
        quiz: [
          {
            q: 'A prospect asks: "Can you guarantee I will get 5,000 followers?" Best answer?',
            options: [
              'Yes, easily',
              'We cannot guarantee follower counts, but here is exactly what we will deliver and how we measure progress every month',
              'Probably',
              'Only on the Pro plan',
            ],
            answer: 1,
            why: 'Promise the work and the reporting, never specific outcomes.',
          },
          {
            q: 'A prospect clearly does not need us. What do you do?',
            options: ['Push harder', 'Tell them honestly and leave the door open', 'Offer a huge discount', 'Ignore it'],
            answer: 1,
            why: 'Honesty builds trust and future referrals.',
          },
        ],
      },
      {
        id: 'm2l2',
        title: 'Sales is a numbers game (the funnel)',
        minutes: 8,
        summary: 'Activity creates results. Learn the funnel and the daily numbers that guarantee you a pipeline.',
        sections: [
          {
            heading: 'The funnel',
            body: ['Every sale moves through the same stages. At each one, some people drop out. That is normal.'],
            bullets: [
              'Touches: calls, emails, texts, DMs you send',
              'Conversations: a real two way exchange with the decision maker',
              'Discovery calls booked',
              'Proposals sent',
              'Clients closed',
            ],
          },
          {
            heading: 'A realistic example for a new rep',
            example: {
              label: 'Rough math (your numbers will improve with practice)',
              text: '150 touches a week leads to about 15 conversations. 15 conversations lead to about 3 booked discovery calls. 3 calls lead to about 1 proposal, and every 2 to 3 proposals close one client. So roughly one new client every 2 to 3 weeks if you hit your activity every single day.',
            },
          },
          {
            heading: 'Your daily targets',
            bullets: [
              '30 touches a day (any mix of calls, emails, texts, DMs)',
              '3 real conversations a day',
              '3 discovery calls booked a week',
            ],
            body: ['My Day tracks these live. You control activity. You do not control who says yes. Hit the activity and the results come.'],
          },
        ],
        takeaways: ['Results come from activity.', '30 touches, 3 conversations a day, 3 calls booked a week.', 'Track it in My Day every day.'],
        action: 'Open My Day and look at your target bars. That is your scoreboard.',
        quiz: [
          {
            q: 'What do you control most directly?',
            options: ['Who says yes', 'Your daily activity', 'The client\'s budget', 'The economy'],
            answer: 1,
            why: 'Focus on activity. Results follow.',
          },
          {
            q: 'What is a "touch"?',
            options: ['Only a closed deal', 'Any outreach: call, email, text, DM', 'Only phone calls', 'A meeting in person'],
            answer: 1,
            why: 'Every outreach attempt counts as a touch.',
          },
          {
            q: 'What is the daily touch target?',
            options: ['5', '10', '30', '100'],
            answer: 2,
            why: '30 touches a day keeps your pipeline full.',
          },
        ],
      },
      {
        id: 'm2l3',
        title: 'Handling rejection and staying consistent',
        minutes: 6,
        summary: 'Most people will say no or not answer. Here is how to keep going without burning out.',
        sections: [
          {
            heading: 'The truth',
            body: [
              'Most of your outreach will get no reply. Some people will say no. A few will be rude. That is every sales job, everywhere, for everyone. Top reps hear no more than anyone, because they ask more than anyone.',
            ],
          },
          {
            heading: 'Habits that keep you going',
            bullets: [
              'Time block. Pick the same 2 hours every day for outreach and treat it like a meeting you cannot miss.',
              'Do the hardest thing first: phone calls before email.',
              'Count touches, not wins. A day with 30 touches is a good day, even with zero yeses.',
              'Celebrate conversations. Every real conversation is a skill rep.',
              'Never argue. Thank them, log it, move on.',
            ],
          },
          {
            heading: 'When you feel stuck',
            body: ['Message Craig. Ask to listen in on a call, or role play a tough objection. Asking for help is a strength, not a weakness.'],
          },
        ],
        takeaways: ['No is normal and not personal.', 'Time block your outreach daily.', 'Count touches, not wins.'],
        action: 'Put a recurring 2 hour outreach block on your calendar for every weekday.',
        quiz: [
          {
            q: 'A prospect is rude on the phone. You should:',
            options: ['Argue back', 'Thank them, log it as not interested, and move on', 'Call back to explain', 'Post about it online'],
            answer: 1,
            why: 'Stay professional, log it, keep moving.',
          },
          {
            q: 'What makes a good day?',
            options: ['Only a closed deal', 'Hitting your activity targets', 'Zero rejections', 'Sending one perfect email'],
            answer: 1,
            why: 'Activity is the scoreboard you control.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ 3
  {
    id: 'm3',
    title: 'Know What You Sell',
    blurb: 'Packages, add ons, campaigns, and exactly which one to recommend.',
    lessons: [
      {
        id: 'm3l1',
        title: 'The three packages',
        minutes: 9,
        summary: 'Know Starter, Growth and Pro cold. All packages are month to month.',
        sections: [
          {
            heading: 'Starter, $1,500 a month',
            bullets: ['2 social platforms', '12 posts a month, phone first content', 'Captions, hashtags, scheduling', '1 revision round', 'Monthly performance report'],
            body: ['Best for: solo founders and small local businesses who need to get consistent on 1 or 2 platforms, with no video.'],
          },
          {
            heading: 'Growth, $2,500 a month (most popular, your default)',
            bullets: ['3 platforms', '20 posts a month including short form video', 'Stories', 'Comment and DM monitoring', 'Monthly strategy call', 'Monthly report'],
            body: ['Best for: businesses ready to actually grow, who want video and want engagement and strategy handled.'],
          },
          {
            heading: 'Pro, $4,000 a month',
            bullets: ['4 or more platforms', '30 plus posts a month, heavy short form video', 'Stories and active community management', 'Content shoot coordination', 'Quarterly brand check', 'Biweekly strategy and priority support'],
            body: ['Best for: established, multi platform businesses that want high volume and video production handled.'],
          },
          {
            heading: 'Month to month',
            body: ['There is no long contract. We earn the business every month. This is a powerful point when someone is nervous about commitment.'],
          },
        ],
        takeaways: ['Starter $1,500, Growth $2,500, Pro $4,000.', 'Growth is the default recommendation.', 'Everything is month to month.'],
        action: 'Without looking, write the price and three features of each package. Check yourself against the Scripts page.',
        quiz: [
          { q: 'Price of Growth?', options: ['$1,500', '$2,500', '$4,000', '$2,000'], answer: 1, why: 'Growth is $2,500 a month.' },
          { q: 'Which package includes content shoot coordination?', options: ['Starter', 'Growth', 'Pro', 'All of them'], answer: 2, why: 'Shoot coordination is a Pro feature.' },
          { q: 'Which package should you anchor on by default?', options: ['Starter', 'Growth', 'Pro', 'Whatever is cheapest'], answer: 1, why: 'Start at Growth and only move off it for a reason.' },
          { q: 'How long is the contract?', options: ['12 months', '6 months', 'Month to month', '3 months minimum'], answer: 2, why: 'All packages are month to month.' },
        ],
      },
      {
        id: 'm3l2',
        title: 'Add ons and campaigns',
        minutes: 6,
        summary: 'How to grow a deal without being pushy.',
        sections: [
          {
            heading: 'Monthly add ons',
            bullets: [
              'Additional social platform: $300 a month',
              'Short form video pack, 8 reels: $500 a month',
              'Community management: $400 a month',
              'Paid ads management: $600 a month plus ad spend',
              'Podcast production: from $800 a month',
            ],
          },
          {
            heading: 'One time projects',
            bullets: ['Social build out: from $2,000', 'Website design and build: from $2,500', 'Brand identity package: from $2,000', 'Webinar or live event production: from $750 each'],
          },
          {
            heading: 'Campaigns',
            bullets: ['Two weeks: $850', 'One month: $1,500', 'Seasonal, three months: $3,500'],
            body: ['Campaigns are a great entry point for someone who wants to "try us" around a launch or event. Paid ad spend is always billed at cost on top.'],
          },
          {
            heading: 'How to offer add ons',
            body: ['Only offer an add on when it solves something they told you on discovery. "You mentioned you want to run ads for the spring launch. We can manage those for $600 a month plus your ad budget." Never list every add on. That overwhelms people.'],
          },
        ],
        takeaways: ['Add ons solve specific needs they mentioned.', 'Campaigns are a low commitment way in.', 'Prices outside the rate card need Craig\'s approval.'],
        action: 'Pick one lead in the Lead Bank and write which package plus add on you would guess fits them, and why.',
        quiz: [
          { q: 'When should you offer an add on?', options: ['Always offer all of them', 'When it solves something they told you', 'Never', 'Only on Pro'], answer: 1, why: 'Tie add ons to real needs.' },
          { q: 'Can you offer a custom discount on your own?', options: ['Yes', 'No, custom pricing needs Craig\'s approval', 'Up to 50%', 'Only on Starter'], answer: 1, why: 'Stick to the rate card. Craig approves anything custom.' },
        ],
      },
      {
        id: 'm3l3',
        title: 'Choosing the right package',
        minutes: 6,
        summary: 'A simple decision rule you can use live on a call.',
        sections: [
          {
            heading: 'The rule of thumb',
            bullets: [
              'Start at Growth.',
              'Drop to Starter if budget is tight, or they only need 1 or 2 platforms and no video.',
              'Go to Pro if they are multi platform, want high volume, and want video production handled.',
            ],
          },
          {
            heading: 'Three quick examples',
            example: {
              label: 'Practice',
              text: 'A loan officer like Bank on Brooke who wants a personal brand on Instagram, Facebook and TikTok with weekly Reels: Growth. A two person bookkeeping firm that wants to show up on LinkedIn and Facebook: Starter. A benefits agency like OWL that wants LinkedIn, Facebook, Instagram and short videos explaining costs to employers: Growth. A roofing company like SRS with three crews that wants job site video every week, storm season campaigns, and 5 platforms: Pro.',
            },
          },
          {
            heading: 'Recommend ONE package',
            body: ['Do not give people a menu. Say: "Based on what you told me, I recommend Growth. Here is why." Confidence helps people decide. If they push back on price, then you can step down.'],
          },
        ],
        takeaways: ['Anchor on Growth.', 'Recommend one package with reasons tied to what they said.', 'Step down only if needed.'],
        action: 'Read the Package Picker on the Scripts page.',
        quiz: [
          {
            q: 'An HVAC owner wants Reels, Stories and DMs handled on 3 platforms. Recommend:',
            options: ['Starter', 'Growth', 'Pro', 'A two week campaign'],
            answer: 1,
            why: 'Video, stories, engagement on 3 platforms is Growth.',
          },
          {
            q: 'What is better on a call?',
            options: ['Show all three packages and let them pick', 'Recommend one package with your reasons', 'Avoid talking about price', 'Send the price list by email and wait'],
            answer: 1,
            why: 'A confident single recommendation helps people decide.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ 4
  {
    id: 'm4',
    title: 'Finding the Right Leads',
    blurb: 'Who to go after, how to use the Lead Bank and fit scores, and how to research an angle in 5 minutes.',
    lessons: [
      {
        id: 'm4l0',
        title: 'Who to go after: the ideal client',
        minutes: 12,
        summary: 'The most important skill in sales is picking the right people to talk to. Talk to the wrong people and even perfect scripts fail. This lesson tells you exactly who is worth your time.',
        sections: [
          {
            heading: 'Rule one: talk to the OWNER',
            body: [
              'We sell to owners. Not marketing coordinators, not office managers, not "the person who does our Facebook." The owner is the one who feels the pain, controls the money and can say yes on the call.',
              'For a personal brand like Bank on Brooke, the "owner" is the producer themself: the loan officer, agent or advisor whose name is on the brand. They pay from their own commissions, so they ARE the decision maker.',
              'If you cannot reach the owner, you do not have a lead yet. You have a phone number. Your first job on every lead is to find out who the owner is and how to reach them directly.',
            ],
          },
          {
            heading: 'The Ideal Client checklist',
            body: ['A great lead checks at least 5 of these 7 boxes. Use it to set the fit score on every lead you add.'],
            bullets: [
              '1. Owner led: the owner (or the producer whose name is the brand) makes the buying decisions.',
              '2. Established: in business 3 or more years. For companies, usually 5 to 100 employees and $1M to $20M a year. For producers, a proven track record (a loan officer closing 50 or more loans a year, an agent with a steady stream of deals).',
              '3. Big ticket: one new customer is worth $5,000 or more (a roof, an HVAC system, a benefits contract, a year of bookkeeping).',
              '4. Trust based: customers buy because they trust the company. Reputation and referrals drive the business.',
              '5. Has a story to tell: real crews, real job sites, real results, real people, but nobody is showing it.',
              '6. Weak or stale social: posting rarely, no video, or the last post is months old.',
              '7. Anywhere in the US: Kinetic is a national brand and works with clients remotely. Big metros and fast growing cities have the most owners to call.',
            ],
          },
          {
            heading: 'Model 1 (FIRST CHOICE): businesses like Bank on Brooke',
            body: [
              'Bank on Brooke is the personal brand of Brooke, a mortgage loan officer in Oklahoma City. She is the business: people hire Brooke, not "a lender." That makes her the perfect Kinetic client, and the type Craig most wants more of.',
              'Look for: mortgage loan officers and branch managers, real estate agents and team leads, financial advisors and wealth managers, insurance agents with their own agency or book, and similar producers whose income depends on people knowing and trusting THEM.',
              'Why they are the best fit: they make the decision alone and fast, they pay from their own commissions, one closed loan or sale is worth thousands to them, and their whole business runs on staying top of mind with past clients and referral partners. Consistent content is their pipeline.',
              'What they usually look like online: a great reputation, lots of reviews on Zillow or Google, but an Instagram that is all rate graphics, stock photos and "Just closed!" posts with no personality.',
            ],
          },
          {
            heading: 'Model 2: businesses like OWL',
            body: [
              'OWL (Optimal WorkLife) helps employers cut the painful costs of benefits and workers comp. They sell to OTHER BUSINESS OWNERS. Companies like this live and die on trust and expertise, and most of them hide behind a dull website.',
              'Look for: employee benefits brokers, workers comp specialists, insurance agencies (commercial and personal), PEOs and payroll companies, staffing agencies, CPAs and bookkeepers, fractional CFOs, commercial lenders and bankers, business attorneys, IT and cybersecurity companies, commercial cleaning and facilities companies.',
              'Why they buy: one new business client is worth thousands every year. LinkedIn and Facebook content that explains costs, risks and savings in plain language makes them the trusted expert before the first meeting.',
            ],
          },
          {
            heading: 'Model 3: businesses like SRS',
            body: [
              'SRS (Superior Roofing) is an owner run roofing company. Trades and home service companies like this do great work every single day, take almost no photos or video of it, and lose jobs to competitors who simply show up more online.',
              'Look for: roofing, HVAC, plumbing, electrical, remodeling and kitchen and bath, storm restoration, solar, pools, fencing and decks, concrete, landscaping companies with crews, garage doors, foundation repair, commercial general contractors.',
              'Why they buy: a single roof or system is $8,000 to $30,000 or more. Homeowners check Facebook, Instagram and Google before they call. Before and after videos, crew spotlights and storm season posts turn into phone calls.',
            ],
          },
          {
            heading: 'Also good',
            bullets: ['Owner led medical, dental and veterinary practices with several providers, and boutique law firms where the founder is well known.'],
          },
          {
            heading: 'Skip these (or ask Craig first)',
            bullets: [
              'Franchises where corporate controls the marketing. The local owner usually cannot hire us.',
              'Startups with no revenue yet. They want results they cannot pay for.',
              'Hobby pages, influencers and solo side hustles.',
              'Big companies with an in house marketing team.',
              'Single location restaurants and small retail shops. Margins are thin and budgets are tiny.',
              'Anyone happily working with another agency. Leave them a friendly door open and move on.',
            ],
          },
          {
            heading: 'Where to find owner led businesses',
            bullets: [
              'Google Maps: pick any US city and search "roofing company Columbus" or "mortgage lender Dallas." Look at reviews (lots of reviews means established), then check their social.',
              'Chamber of commerce member directories and local business journal lists (Best Places to Work, Fastest Growing, 40 Under 40).',
              'LinkedIn: search titles like Owner, Founder, President, Principal, with a city filter.',
              'Trade and professional groups: roofing and contractor associations, insurance and benefits associations, BNI chapters.',
              'Referrals from our happy clients. Owners know owners. This is the best source of all.',
              'Always check the business website "About" or "Team" page to find the owner by name.',
            ],
          },
          {
            heading: 'Selling nationally from Ohio',
            body: [
              'Kinetic is a national brand, so your leads can be anywhere in the US. Everything happens by phone, email, DM and video call, so a loan officer in Phoenix is just as good a lead as one in Columbus.',
              'The one thing to watch is time zones. Always call in THEIR local time. Only call between 8 AM and 8 PM their time, never outside that.',
            ],
            bullets: [
              'Eastern (New York, Florida, Ohio): same as you.',
              'Central (Texas, Chicago, Tennessee, Oklahoma): one hour behind. Their 8 AM is your 9 AM.',
              'Mountain (Denver, Utah, Arizona): two hours behind. Their 8 AM is your 10 AM.',
              'Pacific (California, Washington, Oregon): three hours behind. Their 8 AM is your 11 AM, and their 5 PM is your 8 PM.',
              'Tip: call Eastern and Central owners in your morning, Mountain and Pacific owners late morning and early evening.',
              'Always put the city and state on every lead so you know their time zone.',
            ],
          },
          {
            heading: 'How owners think (and how to talk to them)',
            body: [
              'Owners care about three things: more good customers, their time, and their reputation. They do not care about followers, likes, algorithms or hashtags.',
              'Talk about jobs, calls, clients and trust. Say "homeowners check your Facebook before they call" not "boost your engagement." Say "employers want to know you understand their costs before they meet you" not "grow your LinkedIn."',
              'Respect their time. Owners are busy. Short emails, short calls, a clear next step.',
            ],
          },
        ],
        takeaways: [
          'Always the owner. No owner access, no lead.',
          'First choice: producers whose name is the brand, like Bank on Brooke.',
          'Then: OWL (sells to business owners) and SRS (owner run trades).',
          'A great lead checks 5 of the 7 boxes on the Ideal Client checklist.',
          'Talk about customers, time and reputation. Never followers.',
        ],
        action: 'Find 5 new leads (at least 3 like Bank on Brooke, the rest like OWL or SRS), add them to the Lead Bank with the owner\'s name, and score each one with the checklist.',
        quiz: [
          {
            q: 'The best person to contact at a roofing company is:',
            options: ['The receptionist', 'The owner', 'Their current marketing agency', 'Anyone who answers'],
            answer: 1,
            why: 'Owners decide and sign. Find them by name before you reach out.',
          },
          {
            q: 'Which lead is MOST like our favorite client, Bank on Brooke?',
            options: [
              'A loan officer who closes 80 loans a year, has 150 five star reviews, and posts only rate graphics',
              'A national bank\'s corporate marketing department',
              'A new crypto startup',
              'A coffee shop',
            ],
            answer: 0,
            why: 'A proven producer whose name is the brand, with a great reputation and a weak, impersonal social presence.',
          },
          {
            q: 'Which lead is most like OWL?',
            options: ['A food truck', 'An insurance agency that sells workers comp to local employers', 'A teenage gaming streamer', 'A national retail chain'],
            answer: 1,
            why: 'OWL style businesses sell trusted services to other business owners.',
          },
          {
            q: 'Which lead is most like SRS?',
            options: ['An HVAC company with 4 trucks and 300 Google reviews and no Instagram videos', 'A new candle shop on Etsy', 'A Fortune 500 manufacturer', 'A franchise location whose corporate office runs all marketing'],
            answer: 0,
            why: 'Owner run trade, established, big tickets, great work nobody is showing.',
          },
          {
            q: 'An owner asks how many followers you will get them. Best answer:',
            options: [
              '"We guarantee 10,000 followers."',
              '"Followers are not the goal. The goal is that when people check you out before calling, they see a company they trust."',
              '"Lots."',
              '"I do not know."',
            ],
            answer: 1,
            why: 'Owners buy customers, time and reputation. Never promise follower counts.',
          },
          {
            q: 'A local franchise owner says corporate handles all their marketing. You:',
            options: ['Push harder', 'Thank them, mark it Dead or ask Craig, and move on', 'Call corporate pretending to be them', 'Offer a discount'],
            answer: 1,
            why: 'If the owner cannot hire us, it is not a lead.',
          },
        ],
      },
      {
        id: 'm4l1',
        title: 'Working the Lead Bank',
        minutes: 7,
        summary: 'How to claim, prioritize, and never lose track of a lead.',
        sections: [
          {
            heading: 'Claiming',
            body: [
              'Open Lead Bank, then the "Up for grabs" tab. Click Claim on a lead to make it yours. Once you claim it, nobody else works it. Never work a lead someone else owns.',
              'You can hold up to 50 open leads at a time. If you are not working a lead, release it so a teammate can.',
            ],
          },
          {
            heading: 'Prioritize by fit score',
            bullets: [
              '5 stars: looks just like OWL or SRS. Owner led, established, big ticket, weak social. Work these first.',
              '4 stars: owner led and established, but a smaller ticket or already posting a little.',
              '3 stars: decent. Work when the 4s and 5s are done.',
              '1 or 2 stars: missing something big (no owner access, no budget). Only with a strong angle.',
              'Score your own leads the same way using the Ideal Client checklist in the next lesson.',
            ],
          },
          {
            heading: 'Every open lead has a next follow up date',
            body: ['When you log a touch, you set the next follow up date. My Day shows you every lead that is due today or overdue. That is your to do list every morning. No lead should ever sit without a date.'],
          },
          {
            heading: 'Adding leads you find',
            body: [
              'You are expected to find your own leads, not just work the Lead Bank. Found a great owner on Instagram, LinkedIn or Google? Click Add lead on the web, or Add a lead in the app. It is automatically yours and shows up in My Leads with a follow up for today.',
              'Every lead you add needs: the business name, the owner\'s name, a phone or email, the city and state (for their time zone), which client it looks like (Bank on Brooke, OWL or SRS), and your angle.',
              'The portal checks for duplicates. If the business is already in the Lead Bank and another rep owns it, hands off. If it is unclaimed, claim it from Up for grabs instead of adding it again.',
            ],
          },
        ],
        takeaways: ['Claim before you work.', 'Highest fit score first.', 'Every open lead has a follow up date.'],
        action: 'Claim your first 10 leads, starting with the highest fit scores.',
        quiz: [
          { q: 'Another rep owns a lead you like. You:', options: ['Work it anyway', 'Leave it alone, or ask Craig', 'Release it', 'Email them both'], answer: 1, why: 'Never work a lead someone else owns.' },
          { q: 'Which lead do you work first?', options: ['Newest', '5 star fit score', 'Alphabetical', 'Random'], answer: 1, why: 'Fit score first.' },
          { q: 'What must every open lead have?', options: ['A phone number', 'A next follow up date', 'A closed deal', 'Three emails sent'], answer: 1, why: 'Dates drive My Day.' },
        ],
      },
      {
        id: 'm4l2',
        title: 'Research an angle in 5 minutes',
        minutes: 8,
        summary: 'The difference between ignored outreach and a reply is one specific, true observation.',
        sections: [
          {
            heading: 'What an angle is',
            body: ['An angle is one specific, true observation about their business that shows you looked and connects to what we do. It goes in your first sentence.'],
          },
          {
            heading: 'The 5 minute research checklist',
            bullets: [
              'Instagram: when was the last post? How many posts a week? Any video?',
              'Facebook and LinkedIn: active or abandoned?',
              'Google reviews: are customers raving about something they never post about?',
              'Website: is there news (new location, new service, an award) nobody is talking about online?',
              'Competitors: is a nearby competitor posting daily while they are quiet?',
            ],
          },
          {
            heading: 'Good vs bad angles',
            example: {
              label: 'Compare',
              text: 'Bad: "I love your business and think you could grow on social!" (generic, could be sent to anyone). Good: "Your Google reviews keep mentioning how fast your team turns around kitchen remodels, but your last Instagram post was in August." (specific, true, points to the gap).',
            },
          },
          {
            heading: 'Never fake it',
            body: ['Only use real, public information. Never guess emails or buy lists. If you cannot find a real angle, use a simple honest one: "I came across your company while looking at businesses in [their city]."'],
          },
        ],
        takeaways: ['One specific, true observation.', 'Five minutes of research per lead.', 'Never guess emails or buy lists.'],
        action: 'Write a fresh angle for 3 of your claimed leads and save it in the angle field.',
        quiz: [
          {
            q: 'Which is the best angle?',
            options: [
              '"Your business looks great!"',
              '"You have 200 five star reviews about your service but have not posted on Instagram since spring."',
              '"Everyone needs social media."',
              '"We are the best agency."',
            ],
            answer: 1,
            why: 'Specific, true, points to the gap.',
          },
          { q: 'You cannot find their email. You should:', options: ['Guess first@company.com', 'Buy a list', 'Call or DM instead', 'Skip outreach forever'], answer: 2, why: 'Real contact info only. Switch channels.' },
        ],
      },
      {
        id: 'm4l3',
        title: 'Industry playbooks: Bank on Brooke, OWL and SRS style',
        minutes: 18,
        summary: 'What these owners worry about, what to look for in 5 minutes, what we would make for them, and exactly what to say. Reread this before every call until you know it cold.',
        sections: [
          {
            heading: 'Playbook 1 (FIRST CHOICE): businesses like Bank on Brooke (the person is the brand)',
            body: [
              'Who: mortgage loan officers, real estate agents and teams, financial advisors, insurance agents with their own book.',
              'What keeps them up at night: a slow month with nothing in the pipeline, depending on a few realtor or referral partners, rates and markets they cannot control, and looking exactly like every other lender or agent. Their past clients forget their name within a year unless they stay visible.',
            ],
          },
          {
            heading: '1: what to look for in 5 minutes',
            bullets: [
              'Instagram and Facebook: is it all rate graphics, listing flyers and stock photos? Is THEIR face on it? Any video?',
              'Reviews: Zillow, Google, Experience.com. Lots of five star reviews means a proven producer with a story to tell.',
              'Personality: are they known for something (a niche like first time buyers, VA loans, luxury, investors, a community cause)? That becomes the brand.',
              'Team pages and NMLS or license lookups confirm they are active and producing.',
            ],
          },
          {
            heading: '1: what we would make for them',
            bullets: [
              'A personal brand with a name, look and tagline (like "Bank on Brooke, Your Move. Your Moment.").',
              'Short videos of them explaining one money or home buying topic in plain language.',
              'Client story posts, behind the scenes, community events, and partner spotlights that make realtors and referral partners want to send business.',
              'A monthly report so they see what is working.',
            ],
          },
          {
            heading: '1: discovery questions that work',
            bullets: [
              '"Where does most of your business come from today? Realtor partners, past clients, online?"',
              '"What happens to your month if one of your top referral partners goes quiet?"',
              '"When a past client thinks about refinancing or moving, how do they remember you?"',
              '"What is one closed loan (or sale) worth to you?"',
              '"What do you want to be known for?"',
            ],
          },
          {
            heading: '1: example opener',
            example: {
              label: 'DM or email first line',
              text: '"Hi Jessica, 140 five star reviews and clients keep saying you made their first home feel easy, but your Instagram is mostly rate graphics. People hire YOU, so your feed should look like you."',
            },
          },
          {
            heading: '1: compliance (important)',
            body: [
              'Lenders, advisors and insurance agents are regulated. Their posts often need their company\'s approval and the right disclosures (like NMLS numbers). Never promise rates, approvals or returns in anything you say or write. If a prospect asks about compliance, say "We build that into our process, and Craig will walk you through it." Then loop in Craig.',
            ],
          },
          {
            heading: 'Playbook 2: businesses like OWL (they sell to business owners)',
            body: [
              'Who: benefits brokers, workers comp and insurance agencies, PEOs and payroll, staffing, CPAs and bookkeepers, commercial lenders, business attorneys, IT companies.',
              'What keeps the owner up at night: getting in front of more business owners, standing out from the agency down the street that sells the same thing, and proving they are the expert before the first meeting. Most of their new business comes from referrals and relationships, and they have no steady way to create more.',
            ],
          },
          {
            heading: '2: what to look for in 5 minutes',
            bullets: [
              'LinkedIn: does the owner post? Does the company page have recent posts? Most are empty or only share holiday graphics.',
              'Facebook: last post date. Lots of these are frozen in 2022.',
              'Website: do they have real expertise (blog, guides, awards, years in business) that never shows up on social?',
              'Google reviews: what do clients praise them for? That is the content story.',
            ],
          },
          {
            heading: '2: what we would make for them',
            bullets: [
              'Plain language posts that explain a cost employers hate ("Why your workers comp premium went up this year").',
              'Short videos of the owner answering one common question in 60 seconds.',
              'Client wins told as stories (with permission), team spotlights, community involvement.',
              'A campaign like OWL\'s "Cost of Doing Nothing" that shows what ignoring the problem really costs.',
            ],
          },
          {
            heading: '2: discovery questions that work',
            bullets: [
              '"Where do most of your new clients come from today?" (Almost always: referrals.)',
              '"What happens to your growth if referrals slow down for six months?"',
              '"When a business owner checks you out online before a meeting, what do they find?"',
              '"What is one new client worth to you over a year?"',
            ],
          },
          {
            heading: '2: example opener',
            example: {
              label: 'Email first line',
              text: '"Hi Dana, your team has 60 Google reviews praising how you saved employers money on benefits, but your LinkedIn has not posted since spring. Business owners check you out before they take the meeting."',
            },
          },
          {
            heading: 'Playbook 3: businesses like SRS (owner run trades and home services)',
            body: [
              'Who: roofing, HVAC, plumbing, electrical, remodeling, restoration, solar, pools, fencing, concrete, foundation, commercial contractors.',
              'What keeps the owner up at night: keeping crews busy all year, slow seasons, competitors with flashy marketing winning bids, paying too much for leads from lead sites, and hiring good workers. They do incredible work and almost none of it is ever shown.',
            ],
          },
          {
            heading: '3: what to look for in 5 minutes',
            bullets: [
              'Google: number of reviews and star rating. 100 plus reviews means busy and established.',
              'Facebook and Instagram: any job site photos or before and after video? Last post date?',
              'Trucks, signs and crew: do they look professional in photos? That is content waiting to happen.',
              'Competitors: search their service in their city. Is a competitor posting weekly while they are quiet?',
            ],
          },
          {
            heading: '3: what we would make for them',
            bullets: [
              'Before and after videos and time lapses from real job sites.',
              'Crew spotlights (also great for hiring).',
              'Owner on camera: "3 signs your roof needs attention after a hail storm."',
              'Seasonal and storm campaigns timed to when homeowners are searching.',
              'Review highlights turned into posts.',
            ],
          },
          {
            heading: '3: discovery questions that work',
            bullets: [
              '"How do most of your jobs come in today? Referrals, Google, lead sites, door knocking?"',
              '"What is an average job worth to you?"',
              '"What happens to your crews in the slow months?"',
              '"Are you paying for leads right now? How do you feel about that cost?"',
              '"When a homeowner looks you up before calling, what do they see?"',
            ],
          },
          {
            heading: '3: example opener',
            example: {
              label: 'Email first line',
              text: '"Hi Mike, 280 Google reviews keep mentioning how clean your crews leave a job site, but there is not one video of your work on Facebook. Homeowners check before they call."',
            },
          },
          {
            heading: 'The ROI math owners understand',
            body: [
              'Always tie the price to one customer. "Growth is $2,500 a month. You said an average roof is $14,000. If being visible online wins you one extra roof every few months, it has paid for itself several times over."',
              'For Bank on Brooke style producers: "You said a closed loan pays you about $4,000. Two extra loans a quarter from past clients and partners who see you every week covers Growth."',
              'For OWL style firms: "You said one new employer client is worth about $20,000 a year. One extra client a year covers the whole investment."',
              'Never promise a number of jobs or clients. Show the math and let them decide.',
            ],
          },
          {
            heading: 'Name drops: be careful',
            body: [
              'You can say "we work with a mortgage lender, a benefits advisory firm and a roofing company." Ask Craig before naming Bank on Brooke, OWL, SRS or any client to a prospect, and never share their numbers beyond an approved case study.',
            ],
          },
        ],
        takeaways: [
          'Bank on Brooke style (first choice): the person is the brand. They decide fast and pay from their own commissions. Never promise rates or returns.',
          'OWL style: they need to look like the expert before the meeting. Referrals alone are a risky growth plan.',
          'SRS style: great work nobody sees, slow seasons, expensive lead sites.',
          'Tie the price to the value of ONE customer.',
          'Ask Craig before naming a client to a prospect.',
        ],
        action: 'Pick one Bank on Brooke style lead, one OWL style lead and one SRS style lead from your list. Write a first line for each using the examples above, and save them in the angle field.',
        quiz: [
          {
            q: 'A loan officer asks if you can post "Rates as low as 5.5 percent this week!" for them. You:',
            options: ['Post it, they asked', 'Do not promise rates. Loop in Craig on what their compliance allows', 'Make the number lower to get attention', 'Ignore them'],
            answer: 1,
            why: 'Lending is regulated. Never promise rates; Craig handles compliance.',
          },
          {
            q: 'Why are Bank on Brooke style producers our favorite clients?',
            options: [
              'They have the most followers',
              'They decide fast, pay from their own commissions, and their whole business runs on people knowing and trusting them',
              'They never ask questions',
              'They only need one post a month',
            ],
            answer: 1,
            why: 'The person is the brand, so consistent content directly drives their pipeline.',
          },
          {
            q: 'An insurance agency owner says all their business comes from referrals. Best next question:',
            options: [
              '"Great, so you do not need us?"',
              '"What happens to your growth if referrals slow down for six months?"',
              '"How many followers do you have?"',
              '"Can I talk to your marketing person?"',
            ],
            answer: 1,
            why: 'It makes the risk of relying only on referrals real, without arguing.',
          },
          {
            q: 'The best content for a roofing company is usually:',
            options: ['Stock photos of houses', 'Before and after job site videos and crew spotlights', 'Motivational quotes', 'Memes'],
            answer: 1,
            why: 'Real work builds trust and gets calls.',
          },
          {
            q: 'A remodeler says $2,500 a month is a lot. You:',
            options: [
              'Drop the price right away',
              'Tie it to one job: "You said an average remodel is $40,000. How many extra jobs a year would make this worth it?"',
              'Promise 10 new jobs a month',
              'Hang up',
            ],
            answer: 1,
            why: 'Show the ROI math on one customer. Never promise results.',
          },
          {
            q: 'Can you tell a prospect "we do the marketing for Superior Roofing"?',
            options: ['Yes, always', 'Ask Craig first', 'Only on Fridays', 'Only if they are a roofer'],
            answer: 1,
            why: 'Client names and results are shared only with Craig\'s okay.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ 5
  {
    id: 'm5',
    title: 'Outreach That Gets Replies',
    blurb: 'Email, phone, DMs and the follow up cadence.',
    lessons: [
      {
        id: 'm5l1',
        title: 'The cold email',
        minutes: 9,
        summary: 'Short, human, specific. Four sentences max.',
        sections: [
          {
            heading: 'The structure',
            bullets: [
              'Line 1: the angle (the specific observation).',
              'Line 2: why it matters to them.',
              'Line 3: what we do, in one line.',
              'Line 4: a small, easy ask (a 15 minute call, or "worth a look?").',
            ],
          },
          {
            heading: 'Example',
            example: {
              label: 'First touch email',
              text: 'Subject: your reviews vs your Instagram\n\nHi Dana, your Google reviews keep raving about how fast your team turns around remodels, but your Instagram has been quiet since August. Homeowners scroll before they call, and right now they cannot see any of that. Kinetic handles social for owner run businesses start to finish, so it actually gets done. Worth a 15 minute call next week?\n\n[Your name], Kinetic Management',
            },
          },
          {
            heading: 'Sound like a human',
            body: [
              'Prospects can smell a template or AI written email instantly, and it kills trust. We have lost a deal because emails read as robotic. Rules: write like you talk, use their name and a real detail, no buzzwords ("synergy", "leverage", "elevate your brand"), no long paragraphs, no fake "Re:" subject lines.',
              'Use the templates on the Scripts page as a starting point, then rewrite the first line for every single person.',
            ],
          },
        ],
        takeaways: ['Four sentences max.', 'Open with the angle.', 'Write like a human. Rewrite every first line.'],
        action: 'Draft a first touch email for your highest fit lead using the Scripts page, then log it.',
        quiz: [
          {
            q: 'What should the first line of a cold email be?',
            options: ['Your company history', 'The specific angle about their business', 'Your pricing', '"I hope this finds you well"'],
            answer: 1,
            why: 'Lead with the specific observation.',
          },
          { q: 'Ideal length?', options: ['One long paragraph', 'Four short sentences', 'A full page', 'Just a link'], answer: 1, why: 'Short gets read.' },
          {
            q: 'Why avoid robotic, buzzword emails?',
            options: ['They are too short', 'People spot them and lose trust', 'Craig does not like them', 'They cost more'],
            answer: 1,
            why: 'Trust is everything in a cold email.',
          },
        ],
      },
      {
        id: 'm5l2',
        title: 'Cold calls and voicemails',
        minutes: 10,
        summary: 'The phone is scary at first and the fastest path to a booked call. Here is the exact opener.',
        sections: [
          {
            heading: 'Why call',
            body: ['A two minute call often does what ten emails cannot. Owners of small businesses frequently answer their own phone.'],
          },
          {
            heading: 'The opener (permission based)',
            example: {
              label: 'Say this',
              text: '"Hi Dana, this is [Your name] with Kinetic Management. I know I am calling out of the blue. Can I take 30 seconds to tell you why I called, and you can tell me if it is worth talking more?"\n\n(They usually say "sure.")\n\n"I was looking at your business and noticed [angle]. We run social media for owner led businesses start to finish. Most owners I talk to know they should be posting more but never have the time. Is that true for you, or do you have it handled?"',
            },
          },
          {
            heading: 'What happens next',
            bullets: [
              'If they say it is a problem: ask one or two questions, then book the discovery call. "Let\'s grab 30 minutes so I can understand what you need. Does Tuesday or Thursday work better?"',
              'If they say they have it handled: "Great. Who handles it now?" Sometimes that opens a door. If not, thank them and log it.',
              'If they are busy: "When is a better time to call back?" Log the date.',
            ],
          },
          {
            heading: 'Voicemail (under 20 seconds)',
            example: {
              label: 'Voicemail',
              text: '"Hi Dana, [Your name] with Kinetic Management. I noticed [short angle] and had an idea for you. I will send you a quick email too. My number is [number]. Again, [Your name], [number]."',
            },
          },
          {
            heading: 'Tips',
            bullets: ['Stand up and smile. It changes your voice.', 'Have the lead open in the portal while you call.', 'Log the call outcome immediately after.', 'Best times: 8 to 10 AM and 4 to 6 PM THEIR time, not yours. Check their time zone first. Avoid Monday mornings.'],
          },
        ],
        takeaways: ['Ask permission for 30 seconds.', 'Angle, what we do, a question.', 'Always book a specific time.'],
        action: 'Practice the opener out loud 5 times, then make 5 real calls today and log each one.',
        quiz: [
          {
            q: 'Best way to open a cold call?',
            options: ['Launch straight into the pitch', 'Ask permission for 30 seconds', 'Ask "Is this a bad time?"', 'Read the price list'],
            answer: 1,
            why: 'Permission lowers their guard.',
          },
          { q: 'Ideal voicemail length?', options: ['Under 20 seconds', '1 minute', '2 minutes', 'Do not leave one'], answer: 0, why: 'Short and clear, then follow with email.' },
          {
            q: 'How do you book the call?',
            options: ['"Let me know when you are free"', '"Does Tuesday or Thursday work better?"', '"I will email you sometime"', '"Call me back"'],
            answer: 1,
            why: 'Offer two specific options.',
          },
        ],
      },
      {
        id: 'm5l3',
        title: 'DMs, texts, and the follow up cadence',
        minutes: 7,
        summary: 'Most replies come from follow ups. Here is exactly when and how.',
        sections: [
          {
            heading: 'Social DMs',
            body: ['For businesses that live on Instagram, a DM can beat email. Follow them, engage genuinely with a post first (a real comment, not "nice!"), then DM. Keep it to 2 or 3 sentences with your angle and a question.'],
          },
          {
            heading: 'The cadence: 3 touches, then done',
            bullets: [
              'Day 0: first touch (email or call plus voicemail, then email).',
              'Day 4: follow up. Add something new: a quick idea, a question.',
              'Day 10: final follow up. A polite close the loop message.',
              'No reply after that: mark the lead Dead. Two follow ups max. We do not spam.',
            ],
          },
          {
            heading: 'The close the loop message',
            example: {
              label: 'Day 10',
              text: '"Hi Dana, I have reached out a couple of times, so I will assume now is not the right time. If social ever moves up the list, I am easy to find. Wishing you a great quarter. [Your name]"',
            },
            body: ['This message gets a surprising number of replies.'],
          },
          {
            heading: 'Mix channels',
            body: ['Use different channels across the cadence: call and email on day 0, a DM on day 4, an email on day 10. Different people respond to different channels.'],
          },
        ],
        takeaways: ['Day 0, day 4, day 10.', 'Two follow ups max, then Dead.', 'Mix channels.'],
        action: 'Set follow up dates on every lead you touched this week using the 4d and 1w buttons.',
        quiz: [
          { q: 'How many follow ups after the first touch?', options: ['As many as it takes', 'Two max', 'Zero', 'Ten'], answer: 1, why: 'Two follow ups max, then mark Dead.' },
          { q: 'When is the first follow up?', options: ['Same day', 'Day 4', 'Day 30', 'Never'], answer: 1, why: 'Day 4, then day 10.' },
          {
            q: 'Before DMing on Instagram you should:',
            options: ['Send 5 DMs in a row', 'Engage genuinely with one of their posts', 'Tag them in a post', 'Comment "check your DMs"'],
            answer: 1,
            why: 'Warm the DM with a genuine comment first.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ 6
  {
    id: 'm6',
    title: 'The Discovery Call',
    blurb: 'The most important 30 minutes in sales. Learn the structure and the questions.',
    lessons: [
      {
        id: 'm6l1',
        title: 'Structure of a great discovery call',
        minutes: 10,
        summary: 'A 30 minute call with six parts. Follow it every time.',
        sections: [
          {
            heading: 'Before the call (10 minutes)',
            bullets: ['Re read the lead and all logged touches in the portal.', 'Look at their socials again. Note two specific things.', 'Open the Discovery script on the Scripts page.', 'Have the Packages page and case studies ready.'],
          },
          {
            heading: 'The six parts',
            bullets: [
              '1. Rapport (2 min): real, brief small talk.',
              '2. Set the agenda (1 min): "I want to learn about your business and where social fits. If it makes sense I will share how we would help. If not, I will tell you. Sound good?"',
              '3. Situation (7 min): what they do, who their customer is, what they post now.',
              '4. Pain and impact (10 min): what is not working, and what it costs them.',
              '5. Recommend (7 min): one package, tied to what they said.',
              '6. Next step (3 min): a clear yes, or a booked follow up with a date.',
            ],
          },
          {
            heading: 'The 70/30 rule',
            body: ['They should talk 70% of the time. If you are talking more, ask another question. People buy from people who understand them.'],
          },
          {
            heading: 'After the call',
            body: ['Within 10 minutes: log the call as a Meeting, write notes (goals, pain, budget, decision maker, timeline), set the next step and date, and send the recap email.'],
          },
        ],
        takeaways: ['Prep for 10 minutes.', 'Six parts, every time.', 'They talk 70%.', 'Log and recap within 10 minutes.'],
        action: 'Read the full Discovery Call script on the Scripts page twice.',
        quiz: [
          { q: 'Who should talk most on discovery?', options: ['You', 'The prospect, about 70%', 'Craig', 'Equal'], answer: 1, why: 'Listen more than you talk.' },
          { q: 'What happens right after the call?', options: ['Nothing', 'Log notes, set next step and date, send recap', 'Wait for them to call', 'Move to Closed Won'], answer: 1, why: 'Within 10 minutes, always.' },
          {
            q: 'Why set an agenda at the start?',
            options: ['To sound formal', 'It makes them comfortable and gives you permission to recommend', 'It is required by law', 'To fill time'],
            answer: 1,
            why: 'Agenda builds trust and frames the recommendation.',
          },
        ],
      },
      {
        id: 'm6l2',
        title: 'Questions that uncover the real need',
        minutes: 10,
        summary: 'The questions are the whole game. Memorize the core eight.',
        sections: [
          {
            heading: 'The core eight',
            bullets: [
              'What are you trying to grow right now?',
              'Who is your ideal customer, and where do they spend time online?',
              'Where are you showing up today, and what is or is not working?',
              'Who handles social now, and how much time does it take?',
              'What happens if nothing changes in the next 6 months?',
              'What would more visibility and more leads be worth to you?',
              'What has stopped you from fixing this already?',
              'Besides you, who else is involved in a decision like this?',
            ],
          },
          {
            heading: 'Go one level deeper',
            body: ['The first answer is rarely the real answer. Follow up with: "Tell me more about that." "Why is that important?" "What does that cost you?"'],
            example: {
              label: 'Example',
              text: 'Prospect: "We just are not consistent." You: "Tell me more about that." Prospect: "I post when I remember, maybe twice a month." You: "What does that cost you?" Prospect: "Honestly, I think we lose people to the shop down the street. They are on Instagram every day." Now you know the real pain: losing customers to a competitor.',
            },
          },
          {
            heading: 'Budget, without the awkwardness',
            body: ['Ask: "Our packages run from $1,500 to $4,000 a month depending on volume and video. Is that in the range you were thinking about?" Simple. If they flinch, ask what they were expecting.'],
          },
          {
            heading: 'Decision maker',
            body: ['If someone else decides (a partner, a spouse), ask to include them on the next call. Deals die when you pitch someone who cannot say yes.'],
          },
        ],
        takeaways: ['Use the core eight.', 'Go one level deeper.', 'Ask about budget and the decision maker on every call.'],
        action: 'Role play the core eight with a friend or Craig and log it as a note.',
        quiz: [
          {
            q: 'A prospect says "We are just not consistent." Best next move?',
            options: ['Pitch Growth immediately', '"Tell me more about that."', 'Change the subject', 'Quote the price'],
            answer: 1,
            why: 'Dig deeper before recommending.',
          },
          {
            q: 'Why ask who else is involved in the decision?',
            options: ['To be polite', 'Deals die when the real decision maker is not involved', 'For the CRM', 'You do not need to'],
            answer: 1,
            why: 'Talk to whoever can say yes.',
          },
          {
            q: 'Best way to ask about budget?',
            options: ['Never ask', 'Share our range and ask if it fits what they expected', '"What is your budget?" at the start', 'Ask by email later'],
            answer: 1,
            why: 'Give the range and check fit.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ 7
  {
    id: 'm7',
    title: 'Recommending and Presenting Price',
    blurb: 'How to recommend a package and share the price range with confidence, so Craig walks into a warm closing call.',
    lessons: [
      {
        id: 'm7l1',
        title: 'The recommendation',
        minutes: 8,
        summary: 'Repeat their words back, recommend one package, connect each feature to a pain.',
        sections: [
          {
            heading: 'The formula',
            bullets: [
              '1. Summarize: "Let me make sure I have this right..." Repeat their goals and pain in their words.',
              '2. Confirm: "Did I miss anything?"',
              '3. Recommend: "Based on that, I recommend Growth."',
              '4. Connect: tie 2 or 3 features to what they said.',
              '5. Price: state it plainly, then stop talking.',
              '6. Ask: "How does that sound?"',
            ],
          },
          {
            heading: 'Example',
            example: {
              label: 'Say this',
              text: '"So you want more bookings for the new location, you post maybe twice a month, and you are watching the spa down the street win on Instagram. Did I miss anything? Based on that, I recommend Growth. You get 20 posts a month including short form video, so you show up consistently. We monitor comments and DMs, so no booking question goes unanswered. And we have a monthly strategy call to push the new location. It is $2,500 a month, month to month. How does that sound?"',
            },
          },
          {
            heading: 'Say the price and stop',
            body: ['After you say the price, stay quiet. Silence feels long, but it lets them think. The first person to fill the silence with a discount loses.'],
          },
        ],
        takeaways: ['Summarize in their words.', 'One recommendation, features tied to pain.', 'Say the price, then be quiet.'],
        action: 'Write a recommendation script for one of your real leads based on what you know so far.',
        quiz: [
          {
            q: 'What do you do right after stating the price?',
            options: ['Offer a discount', 'Stay quiet and let them respond', 'Explain all add ons', 'Apologize for the cost'],
            answer: 1,
            why: 'Silence lets them think.',
          },
          {
            q: 'Why summarize their pain before recommending?',
            options: ['To fill time', 'It proves you listened and makes the recommendation obviously relevant', 'It is required', 'To delay price'],
            answer: 1,
            why: 'People buy when they feel understood.',
          },
        ],
      },
      {
        id: 'm7l2',
        title: 'Talking about value and ROI',
        minutes: 6,
        summary: 'Make $2,500 feel small next to what it is worth.',
        sections: [
          {
            heading: 'Customer value math',
            body: ['Ask what one new customer is worth to them. Then do simple math with them, using their numbers.'],
            example: {
              label: 'Example',
              text: '"What is a new client worth to you over a year?" "About $3,000." "So if consistent social brings you even one extra client a month, Growth pays for itself. Everything after that is upside." Never promise the extra client. Let the math make the point.',
            },
          },
          {
            heading: 'Time value',
            body: ['"How many hours a week would you spend doing this yourself? What is an hour of your time worth?" Most owners realize they are paying a lot to do it badly.'],
          },
          {
            heading: 'The cost of doing nothing',
            body: ['Remind them of what they told you: what happens in 6 months if nothing changes. Not deciding is also a decision, with a cost.'],
          },
        ],
        takeaways: ['Use their numbers.', 'Time is money for owners.', 'Doing nothing has a cost.'],
        action: 'Add the question "What is a new customer worth to you?" to your discovery notes template.',
        quiz: [
          {
            q: 'Best way to show value?',
            options: ['Promise 10 new clients a month', 'Use their own numbers to show what one customer is worth', 'Compare to other agencies\' prices', 'Avoid the topic'],
            answer: 1,
            why: 'Their math, not our promises.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ 8
  {
    id: 'm8',
    title: 'Handling Objections',
    blurb: 'Objections are questions in disguise. Here is how to answer every common one.',
    lessons: [
      {
        id: 'm8l1',
        title: 'The LAER method',
        minutes: 8,
        summary: 'Listen, Acknowledge, Explore, Respond. Works on every objection.',
        sections: [
          {
            heading: 'Objections are good news',
            body: ['An objection means they are thinking about it seriously. People who are not interested do not object, they disappear.'],
          },
          {
            heading: 'LAER',
            bullets: [
              'Listen: let them finish. Do not interrupt.',
              'Acknowledge: "That makes total sense." (You are not agreeing, you are showing respect.)',
              'Explore: ask a question to find the real concern. "Can I ask what is behind that?"',
              'Respond: answer the real concern, then check: "Does that help?"',
            ],
          },
          {
            heading: 'Example',
            example: {
              label: '"I need to think about it"',
              text: 'Listen. Acknowledge: "Totally fair, it is a real investment." Explore: "Usually when someone says that, there is one specific thing they want to be sure about. What is it for you?" They say: "I am worried it will not work for my type of business." Respond: talk about clients in similar businesses, what the first 90 days look like, and that it is month to month. "Does that help?"',
            },
          },
        ],
        takeaways: ['Objections mean interest.', 'Listen, Acknowledge, Explore, Respond.', 'Find the real concern before answering.'],
        action: 'Memorize LAER. Write it on a sticky note on your monitor.',
        quiz: [
          { q: 'What does the E in LAER stand for?', options: ['Explain', 'Explore', 'Escalate', 'Exit'], answer: 1, why: 'Explore: ask to find the real concern.' },
          {
            q: 'Why acknowledge before responding?',
            options: ['To agree with them', 'It shows respect and lowers defensiveness', 'To stall', 'It is optional'],
            answer: 1,
            why: 'People listen once they feel heard.',
          },
        ],
      },
      {
        id: 'm8l2',
        title: 'The 10 most common objections',
        minutes: 12,
        summary: 'Word for word responses to what you will hear every week. All of these are also on the Scripts page.',
        sections: [
          {
            heading: '1. "It is too expensive."',
            body: ['"I hear you. Can I ask, too expensive compared to what?" Then: compare to the value of one customer, or to hiring someone. If budget is truly tight, step down: "Starter at $1,500 gets you consistent on two platforms, and you can move up anytime."'],
          },
          { heading: '2. "I can do it myself."', body: ['"You absolutely can. The question is, will you, every week, for the next year? Most owners tell me it is the first thing that slips. We make sure it actually happens, and you get your time back."'] },
          { heading: '3. "I need to think about it."', body: ['"Totally fair. What specifically do you want to be sure about?" Then address that one thing. Book a follow up date before you hang up.'] },
          { heading: '4. "Send me some information."', body: ['"Happy to. So I send the right thing, what would you want to see in it?" Then book a 15 minute follow up to walk through it. Information without a next step dies in an inbox.'] },
          { heading: '5. "We already have someone."', body: ['"Great, who handles it? How is it going?" If they are happy, leave the door open. If there is hesitation, explore it: "What would you change if you could?"'] },
          { heading: '6. "Social media does not work for my business."', body: ['"What have you tried so far?" Usually they posted inconsistently with no strategy. "That is the most common story we hear. Consistency plus a plan is what changes it."'] },
          { heading: '7. "I do not want a long contract."', body: ['"Good news, there is none. Every package is month to month. We earn your business every month."'] },
          { heading: '8. "Now is not a good time."', body: ['"Understood. When would be a better time to revisit?" Set that date as the follow up. If they have a launch or busy season coming, point out that starting before it is ideal.'] },
          { heading: '9. "I need to talk to my partner."', body: ['"Of course. Would it help if I joined that conversation so I can answer their questions directly?" Book it.'] },
          { heading: '10. "Can you do it cheaper?"', body: ['"Our pricing is the same for every client, which is fair to everyone. What I can do is match the package to your budget." Never invent a discount. Anything custom goes to Craig.'] },
        ],
        takeaways: ['Every common objection has a proven answer.', 'Always end with a next step and a date.', 'Never invent discounts.'],
        action: 'Practice all 10 out loud. Ask Craig to fire them at you in a role play.',
        quiz: [
          {
            q: '"Send me some information." Best response?',
            options: ['Email the price sheet and wait', '"What would you want to see in it?" then book a short follow up', '"No"', 'Send every document we have'],
            answer: 1,
            why: 'Always attach a next step.',
          },
          {
            q: '"I do not want a long contract." You say:',
            options: ['"We require 12 months"', '"There is none, every package is month to month"', '"Let me ask Craig"', '"Then we cannot help"'],
            answer: 1,
            why: 'Month to month is a strength.',
          },
          {
            q: '"Can you do it cheaper?" You:',
            options: ['Offer 30% off', 'Explain pricing is the same for everyone and match the package to budget', 'End the call', 'Promise a discount next month'],
            answer: 1,
            why: 'No invented discounts. Step down packages if needed.',
          },
          {
            q: '"I need to talk to my partner." Best move?',
            options: ['Wait for them to call back', 'Offer to join that conversation and book it', 'Lower the price', 'Mark Closed Lost'],
            answer: 1,
            why: 'Get in front of the real decision maker.',
          },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ 9
  {
    id: 'm9',
    title: 'Handing Off to Craig',
    blurb: 'You open the door and qualify. Craig closes. How to know a deal is ready, book Craig, and make the handoff feel seamless.',
    lessons: [
      {
        id: 'm9l1',
        title: 'How our team sells: you open, Craig closes',
        minutes: 9,
        summary: 'Your job is to find the right owners, start real conversations, qualify them, and book a closing call with Craig. Craig runs the proposal and the close. You still earn the full commission.',
        sections: [
          {
            heading: 'Why we sell this way',
            body: [
              'Owners like to buy from the founder. Craig builds every plan personally, knows exactly what the team can deliver, and can make decisions on price and custom work on the spot. You are new to sales, so you focus on what wins deals in the first place: finding the right people, getting real conversations, and qualifying them well.',
              'You stay the owner of the deal from start to finish. When Craig closes it, the sign on bonus and the residual are yours, exactly as the pay sheet says.',
            ],
          },
          {
            heading: 'Who does what',
            bullets: [
              'YOU: find and research leads, reach out, book and run the discovery call, qualify, share the starting price range, book Craig\'s closing call, fill in the handoff, send the intro email, confirm the call.',
              'CRAIG: runs the closing call, builds and sends the proposal, handles pricing, custom requests and the contract, and marks the deal Closed Won.',
              'BOTH: after the close, Craig links the client to you, and you check in every 14 days to keep them happy.',
            ],
          },
          {
            heading: 'A deal is READY for Craig when',
            bullets: [
              '1. OWNER: you spoke directly with the owner or the person whose name is the brand.',
              '2. FIT: they look like Bank on Brooke, OWL or SRS.',
              '3. WANT: they told you what they want, in their own words.',
              '4. PAIN: you know why now, and what happens if nothing changes.',
              '5. VALUE: you know what one customer is worth to them.',
              '6. PRICE: they have heard our starting range ($1,500 to $4,000 a month) and did not run.',
              '7. TIMELINE: they want to start within about 90 days.',
              '8. BOOKED: the closing call is on Craig\'s calendar, booked live with them.',
            ],
          },
          {
            heading: 'NOT ready yet',
            bullets: [
              'You only spoke with an assistant or office manager.',
              'They said "just send me some info."',
              'They have not heard any price yet.',
              'They want to start "sometime next year."',
              'In these cases keep working the deal yourself: follow up, ask the missing questions, then hand off.',
            ],
          },
          {
            heading: 'Talking about price before Craig',
            body: [
              'Always share the range so Craig never walks into a surprise: "Our packages start at $1,500 a month, and most owners like you land around $2,500. Craig will tailor the exact plan."',
              'Never offer discounts, custom prices, free extras or contract terms. If they ask, use the transition script: "That is exactly what Craig covers. Let\'s get you on his calendar."',
            ],
          },
        ],
        takeaways: [
          'You open and qualify. Craig closes. The commission is still yours.',
          'Ready = owner, fit, want, pain, value, price heard, timeline, call booked.',
          'Share the price range. Never discount or customize.',
        ],
        action: 'Write the 8 READY checks on a sticky note next to your screen.',
        quiz: [
          {
            q: 'Who marks a deal Closed Won?',
            options: ['You', 'Craig', 'The client', 'Whoever is free'],
            answer: 1,
            why: 'Craig runs the close. The portal only lets Craig move deals past With Craig.',
          },
          {
            q: 'When Craig closes your deal, who gets the commission?',
            options: ['Craig', 'You, the deal owner', 'Split 50/50', 'Nobody'],
            answer: 1,
            why: 'You stay the owner, so the sign on bonus and residual are yours.',
          },
          {
            q: 'An office manager loves the idea and wants to meet Craig. Ready to hand off?',
            options: ['Yes, book it', 'Not yet. Get to the owner first', 'Yes, and skip the form', 'Send them a contract'],
            answer: 1,
            why: 'Check 1 is the owner. Craig should meet the person who decides.',
          },
          {
            q: 'A prospect asks for a 20 percent discount. You say:',
            options: ['"Sure"', '"That is exactly what Craig covers. Let\'s get you on his calendar."', '"No way"', '"I will give you 10"'],
            answer: 1,
            why: 'Pricing decisions belong to Craig.',
          },
        ],
      },
      {
        id: 'm9l2',
        title: 'The warm handoff, step by step',
        minutes: 9,
        summary: 'A great handoff feels like one smooth conversation to the client. A sloppy one loses deals you already won.',
        sections: [
          {
            heading: 'The 7 steps',
            bullets: [
              '1. On the discovery call, summarize what you heard and recommend a likely package.',
              '2. Book Craig\'s closing call LIVE, while you are still on the phone. Use Craig\'s calendar link. Read the time back to them.',
              '3. Within 1 hour, open the deal and click "Hand off to Craig." Fill in every field. Craig gets an alert, and the deal moves to With Craig.',
              '4. Send the double intro email (Scripts, Discovery Call) to the client with Craig copied.',
              '5. The day before, text the client to confirm the call.',
              '6. If Craig asks you to join the call: introduce Craig warmly, then let him lead. Take notes. Speak when he invites you.',
              '7. After the call, Craig updates the deal. If he sends a proposal he may ask you to follow up. Do what he asks, nothing more.',
            ],
          },
          {
            heading: 'What makes the handoff form great',
            body: [
              'Craig reads it right before the call. Write it like you are briefing him in the hallway: their words, their pain, what one customer is worth, and every concern you heard. "Owner wants more leads" is useless. "Mike wants his crews busy in winter; he pays HomeAdvisor about $3,000 a month and hates it; average roof is $14,000" wins deals.',
            ],
          },
          {
            heading: 'Never',
            bullets: [
              'Send a contract, invoice or proposal yourself.',
              'Promise anything that is not in a package.',
              'Take payment details.',
              'Book Craig without filling in the handoff.',
              'Disappear after the handoff. The client still knows you, so stay warm.',
            ],
          },
        ],
        takeaways: [
          'Book Craig live on the call.',
          'Handoff form plus double intro email within 1 hour.',
          'Confirm the day before. Let Craig lead the call.',
        ],
        action: 'Read the four handoff scripts on the Scripts page (Discovery Call group), then practice the booking line out loud.',
        quiz: [
          {
            q: 'When should you book the closing call with Craig?',
            options: ['Later by email', 'Live, while you are still on the phone with them', 'After Craig approves', 'Never, Craig books it'],
            answer: 1,
            why: 'Booking live keeps momentum. Emails get lost.',
          },
          {
            q: 'Which handoff note is best?',
            options: [
              '"Good lead, wants social."',
              '"Owner Mike wants crews busy in winter, pays about $3,000 a month for leads and hates it, average roof $14,000, worried about being locked in."',
              '"Call him."',
              '"Seems nice."',
            ],
            answer: 1,
            why: 'Their words, the pain, the value of a customer and the concerns.',
          },
          {
            q: 'You join the closing call. Your role is:',
            options: ['Run the whole call', 'Introduce Craig, then let him lead and take notes', 'Stay silent and leave camera off', 'Negotiate the price'],
            answer: 1,
            why: 'Warm intro, then Craig leads.',
          },
        ],
      },
      {
        id: 'm9l3',
        title: 'After Craig closes: your first 90 days',
        minutes: 6,
        summary: 'How the yes turns into a happy client, and how your bonus vests.',
        sections: [
          {
            heading: 'Step by step',
            bullets: [
              '1. Craig marks the deal Closed Won. Your commission is calculated automatically. You will see it on Commissions.',
              '2. Craig sends the agreement and links the new client to you. They appear in My Clients.',
              '3. Send the client a short thank you message (Scripts, New client thank you).',
              '4. The delivery team runs a welcome call. Join if invited.',
              '5. Check in every 14 days for the first 90 days. Log each one. Your sign on bonus vests after their third paid month.',
            ],
          },
        ],
        takeaways: ['Craig closes and sends the agreement.', 'The client shows up in My Clients.', 'Check in every 14 days for 90 days.'],
        action: 'Open Commissions and My Clients so you know where to look after your first close.',
        quiz: [
          { q: 'After a close, who sends the agreement?', options: ['You', 'Craig', 'The client', 'The delivery team'], answer: 1, why: 'Craig sends every agreement.' },
          { q: 'Can you take a client\'s card number to speed things up?', options: ['Yes', 'No, never', 'Only for Pro', 'If they insist'], answer: 1, why: 'You never handle payment details.' },
        ],
      },
    ],
  },

  // ------------------------------------------------------------------ 10
  {
    id: 'm10',
    title: 'Your Daily System in the Portal',
    blurb: 'Exactly how to run your day in the Kinetic Portal, and the rules that keep it clean.',
    lessons: [
      {
        id: 'm10l1',
        title: 'Your daily routine',
        minutes: 8,
        summary: 'Run the same routine every day and you will never wonder what to do next.',
        sections: [
          {
            heading: 'Morning (15 minutes)',
            bullets: ['Open My Day.', 'Look at follow ups due today and overdue. These come first.', 'Check deals with a next step today.', 'Check your target bars from yesterday.'],
          },
          {
            heading: 'Power block (2 hours)',
            bullets: ['Calls first: work through due follow ups by phone.', 'Then emails and DMs.', 'Log every touch right after it happens (it takes 10 seconds).', 'Set the next follow up date every time.'],
          },
          {
            heading: 'Afternoon',
            bullets: ['Discovery calls and follow up calls.', 'Research angles for tomorrow\'s new leads.', 'Claim new leads if you are under 30 open.'],
          },
          {
            heading: 'End of day (10 minutes)',
            bullets: ['Every deal in your Pipeline has a next step and a date.', 'Nothing in My Day is still overdue (do it, reschedule it, or mark it Dead).', 'Note one thing you learned today.'],
          },
        ],
        takeaways: ['My Day first, every morning.', 'Log as you go.', 'End the day at zero overdue.'],
        action: 'Run this routine tomorrow, start to finish.',
        quiz: [
          { q: 'First thing every morning?', options: ['Check social media', 'Open My Day and work due follow ups', 'Claim 50 leads', 'Email Craig'], answer: 1, why: 'Due follow ups come first.' },
          { q: 'When do you log a touch?', options: ['End of week', 'Right after it happens', 'Only if they reply', 'Never'], answer: 1, why: 'Log as you go.' },
        ],
      },
      {
        id: 'm10l2',
        title: 'The golden rules',
        minutes: 6,
        summary: 'Seven rules that keep the CRM accurate, the team fair, and Kinetic\'s reputation clean.',
        sections: [
          {
            heading: 'The rules',
            bullets: [
              '1. Claim before you work. Never work someone else\'s lead.',
              '2. Log every touch, same day.',
              '3. Every open lead and every open deal has a next date.',
              '4. Two follow ups max, then Dead. We never spam.',
              '5. Real contact info only, from public pages. Never guess emails, never buy lists.',
              '6. Promise the package, never guaranteed results. Prices come from the rate card; anything custom goes to Craig.',
              '7. Client information is confidential. Do not share client results beyond approved case studies, and do not take client data with you if you leave.',
            ],
          },
          {
            heading: 'When in doubt',
            body: ['Ask Craig. A 30 second question is always better than a mistake with a prospect.'],
          },
        ],
        takeaways: ['Seven golden rules.', 'When in doubt, ask Craig.'],
        action: 'Read the rules one more time, then take the quiz.',
        quiz: [
          { q: 'Can you buy an email list to speed up outreach?', options: ['Yes', 'No', 'Only small lists', 'If Craig is busy'], answer: 1, why: 'Real public contact info only.' },
          { q: 'A lead has not replied after 3 touches. You:', options: ['Keep emailing weekly', 'Mark it Dead', 'Call 5 times a day', 'Give it to another rep'], answer: 1, why: 'Two follow ups max.' },
          {
            q: 'Can you take your leads with you if you leave Kinetic?',
            options: ['Yes, you found them', 'No, client and prospect data stays with Kinetic', 'Only the dead ones', 'Only with permission from the lead'],
            answer: 1,
            why: 'Data stays with Kinetic, and your agreement includes a nonsolicitation clause.',
          },
        ],
      },
    ],
  },
  // ------------------------------------------------------------------ 11
  {
    id: 'm11',
    title: 'Keeping Clients Happy',
    blurb: 'Your job does not end at yes. Check ins keep clients signed, and every month they stay pays your residual.',
    lessons: [
      {
        id: 'm11l1',
        title: 'Why the check in is worth money',
        minutes: 7,
        summary: 'A client who leaves after 3 months is worth a fraction of one who stays 2 years. You are the person who makes them stay.',
        sections: [
          {
            heading: 'The math',
            body: [
              'Your residual is paid every month the client keeps paying. A Growth client at $2,500 a month on a 5% residual is $125 a month to you. If they stay 24 months, that is $3,000 from one yes. If they leave after 3, it is $375.',
              'Your sign on bonus also only vests after their third paid month. The first 90 days are the most important stretch of the whole relationship.',
            ],
          },
          {
            heading: 'Why clients leave',
            bullets: [
              'They feel forgotten. Nobody asked how it is going.',
              'A small problem nobody heard about turned into a big one.',
              'They cannot see the results, so the invoice feels like a cost instead of an investment.',
              'Someone cheaper called them, and nobody had built a relationship strong enough to make that call bounce off.',
            ],
          },
          {
            heading: 'Your rhythm',
            body: [
              'The portal sets it for you. Every 14 days for the first 90 days, then every 30 days. Your due check ins show at the top of My Day and in My Clients. Never let one go late.',
            ],
          },
        ],
        takeaways: [
          'Residuals are paid only while the client stays.',
          'First 90 days: check in every 14 days. After that, every 30.',
          'Clients leave when they feel forgotten or cannot see results.',
        ],
        action: 'Open My Clients and look at when each check in is due.',
        quiz: [
          { q: 'How often do you check in during the first 90 days?', options: ['Never, Craig handles it', 'Every 14 days', 'Once a quarter', 'Only when they complain'], answer: 1, why: 'Every 14 days early on, then every 30.' },
          { q: 'The most common reason a client leaves is:', options: ['The weather', 'They feel forgotten or cannot see results', 'Too many posts', 'The logo'], answer: 1, why: 'Silence and invisible results drive churn.' },
          { q: 'Your residual is paid:', options: ['Once, at signing', 'Every month the client keeps paying', 'Only in December', 'Only if you upsell'], answer: 1, why: 'It is monthly and stops when they leave.' },
        ],
      },
      {
        id: 'm11l2',
        title: 'Running a great check in',
        minutes: 8,
        summary: 'A check in is a short, warm conversation. Listen more than you talk, share a win, catch problems early.',
        sections: [
          {
            heading: 'The four step check in',
            bullets: [
              '1. Ask, then listen: "How is everything feeling with Kinetic so far?"',
              '2. Share one win: a post that did well, a follower bump, a nice comment. Ask Craig if you need one.',
              '3. Ask the magic question: "Is there anything you wish we were doing more of?"',
              '4. Thank them, and tell them when you will check in next.',
            ],
            example: {
              label: 'Example',
              text: '"Hi Dana, it is Jordan from Kinetic. Just checking in, how is everything feeling so far? ... That is great to hear. By the way, your reel last Tuesday got more views than anything you posted last year. Is there anything you wish we were doing more of? ... Perfect, I will pass that to the team. Talk again in two weeks."',
            },
          },
          {
            heading: 'Log it and pick their health',
            body: [
              'Every check in gets logged in My Clients. Pick how they sounded: Happy, Okay, or At risk. That sets their health badge so Craig can see the whole book at a glance.',
              'Got a referral or they want more? Log it as "Gave me a referral" or "Wants more". Craig is alerted right away, and referrals go into your Lead Bank like any lead.',
            ],
          },
          {
            heading: 'When a client is unhappy',
            bullets: [
              'Do not argue, do not promise fixes you cannot deliver, do not offer discounts.',
              'Say: "Thank you for telling me. I want to make this right. Let me get Craig on it today."',
              'Log it as At risk with exactly what they said. Craig gets an alert.',
              'Follow up within 3 days to make sure it was handled.',
            ],
          },
          {
            heading: 'Do not be a pest',
            body: ['A check in is 5 to 10 minutes, or a short text if they prefer. Match how they like to communicate. Never sell during a check in unless they ask for more.'],
          },
        ],
        takeaways: [
          'Ask, share a win, ask what they want more of, thank them.',
          'Log every check in and pick their health.',
          'Unhappy client: listen, log At risk, loop in Craig the same day.',
        ],
        action: 'Read the Client check ins scripts on the Scripts page.',
        quiz: [
          { q: 'A client says they are frustrated with slow edits. You:', options: ['Offer a discount', 'Explain why they are wrong', 'Thank them, log At risk, get Craig on it today', 'Wait until the next check in'], answer: 2, why: 'Listen, flag it, loop in Craig, follow up in 3 days.' },
          { q: 'The magic question is:', options: ['"Want to upgrade?"', '"Is there anything you wish we were doing more of?"', '"Are you happy?"', '"Can you pay early?"'], answer: 1, why: 'It surfaces problems and upsell openings without pushing.' },
          { q: 'A happy client mentions a friend who needs help. You:', options: ['Ignore it', 'Log a referral and ask for an intro', 'Tell the friend to google us', 'Ask for a finder fee'], answer: 1, why: 'Referrals are the warmest leads you will ever get.' },
        ],
      },
    ],
  },
]

// Live role plays Craig signs off before a rep is certified.
export const ROLE_PLAYS = [
  { id: 'rp_coldcall', title: 'Cold call role play', detail: 'Permission opener, angle, one question, book a specific time. Craig plays a busy owner.' },
  { id: 'rp_discovery', title: 'Discovery call role play', detail: 'All six parts, the core eight questions, budget and decision maker, ends with a next step.' },
  { id: 'rp_objections', title: 'Objection gauntlet', detail: 'Craig fires 5 random objections. Use LAER on each.' },
  { id: 'rp_handoff', title: 'Handoff role play', detail: 'Summarize the discovery call, share the price range, book Craig live, then fill in the handoff form. Craig grades the form.' },
  { id: 'rp_portal', title: 'Portal walkthrough', detail: 'Claim a lead, log a touch, set a follow up, move a deal, read My Day and Commissions.' },
]

export const ALL_LESSONS = MODULES.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleId: m.id, moduleTitle: m.title })))
export const findLesson = (id: string) => ALL_LESSONS.find((l) => l.id === id)
