/**
 * The words on `/privacy` (issue #144), as data so `tests/privacy-page.test.mjs`
 * can hold them against the code and schema they describe.
 *
 * Every sentence here states what this repo does. If a change makes one untrue,
 * change the sentence in the same PR. The retention periods are the owner's
 * decision and depend on a deletion job: the page must not be published until
 * that job runs.
 */

/**
 * `null` until the owner approves the wording and the deletion jobs run. Until
 * then the live site has no such page and nothing links to it, and a preview
 * shows it with a draft notice. Set the date, e.g. 'January 15, 2027', to
 * publish the page and its links.
 */
export const PRIVACY_EFFECTIVE_DATE: string | null = null

export const PRIVACY_PUBLISHED = PRIVACY_EFFECTIVE_DATE !== null

export interface PrivacyEntry {
  readonly term: string
  readonly detail: string
}

export interface PrivacySection {
  readonly id: string
  readonly title: string
  readonly intro?: string
  readonly entries: readonly PrivacyEntry[]
}

export const PRIVACY_SUMMARY: readonly string[] = [
  'Other members never see your phone number, unless you type it somewhere they can read.',
  'Any signed-in member can see an open ride post, including its spots and times.',
  'We don’t use your device’s location. You pick your spot yourself.',
  'We don’t run ads. We count visits without cookies, and the counts don’t say who you are.',
]

export const PRIVACY_SECTIONS: readonly PrivacySection[] = [
  {
    id: 'collect',
    title: 'What we collect',
    intro: 'If you only read the guide and never sign in, just the last two apply to you.',
    entries: [
      {
        term: 'Phone number',
        detail: 'You give it to sign in. It stays in our sign-in system, separate from your ride records.',
      },
      {
        term: 'Display name and home spot',
        detail: 'You choose the name. The home spot is optional.',
      },
      {
        term: 'Rides',
        detail:
          'Whether you’re driving or riding, the pickup and drop-off spots, the time window, the number of seats, and any seat you reserve or wait for. If you add a vehicle description, pickup notes or an arrival note, we keep those too.',
      },
      {
        term: 'Completed rides',
        detail: 'Whether you drove or rode, the starting spot, the time, and an estimate of the money saved.',
      },
      {
        term: 'Check-ins',
        detail: 'The spot you checked in at, and whether it was morning or afternoon.',
      },
      {
        term: 'Activity log',
        detail:
          'A record of actions such as posting or cancelling a ride. It uses an account ID, not your name or number.',
      },
      {
        term: 'Reports and lost items',
        detail:
          'What you write in an incident report, a lost-and-found post or its messages, and who reported a no-show. These have no page yet.',
      },
      {
        term: 'Cookies',
        detail:
          'Only the ones that sign you in. One holds your phone number for up to 10 minutes while you enter your code.',
      },
      {
        term: 'Visit counts',
        detail:
          'Which page was opened and when, the site you came from, your rough location (such as your city), and your type of browser and device. We leave out anything you typed into a search.',
      },
      {
        term: 'Technical data',
        detail:
          'Your IP address and browser details, which reach us with every page you load. To limit repeated sign-in attempts, we also store a scrambled copy of your phone number and IP address.',
      },
    ],
  },
  {
    id: 'who-sees',
    title: 'Who can see it',
    entries: [
      {
        term: 'Anyone, without an account',
        detail:
          'How many people are checked in and how many rides are posted at each spot. These are numbers only. At a quiet spot, the number can be one.',
      },
      {
        term: 'Any signed-in member',
        detail:
          'Open ride posts: the spots, times, seats, and whether the poster is driving or riding. Each post carries an account ID, not a name. No page shows your display name to other members today.',
      },
      {
        term: 'People on your ride',
        detail:
          'Once a ride fills up, only the poster and the riders holding a seat can see it. The poster can see the account ID of anyone holding or waiting for a seat. Only the poster and confirmed riders can see the vehicle description and pickup notes.',
      },
      {
        term: 'Members with the same home spot',
        detail:
          'Incident reports and lost-and-found posts for that spot, with the account ID of whoever wrote them. Lost-and-found messages go only to the two people in the conversation.',
      },
      {
        term: 'Moderators',
        detail:
          'The activity log, ride history, waitlists, no-show reports, incident reports, lost-and-found posts and messages, and assistant chats. They can’t see phone numbers. A no-show report is also visible to the person who filed it and the rider it names.',
      },
      {
        term: 'The people who run the site',
        detail: 'They can reach the whole database and the sign-in system, including phone numbers.',
      },
    ],
  },
  {
    id: 'services',
    title: 'Services that handle it for us',
    entries: [
      { term: 'Supabase', detail: 'Runs our database and sign-in. It holds what we store about you, including your phone number.' },
      { term: 'Twilio', detail: 'Sends the sign-in text. It gets your phone number and the code.' },
      {
        term: 'Cloudflare',
        detail:
          'Runs the security check on the sign-in pages, if it’s switched on. Your browser loads the check from Cloudflare, which gets your IP address and browser details, not the phone number you type. Supabase then checks the result with Cloudflare.',
      },
      {
        term: 'Vercel',
        detail:
          'Hosts the site. Everything you send us passes through it, and it keeps technical logs. It also counts visits for us. To tell visitors apart it uses a code made from your request, not a cookie, and discards the code after 24 hours.',
      },
      { term: 'Anthropic', detail: 'Runs the AI behind the assistant. It gets data only when the assistant is used.' },
      {
        term: 'Websites in our archive',
        detail:
          'Some pages saved from the old Sluglines site load pictures from other websites, such as Google, Facebook, Gravatar and news sites. Those websites can see your IP address when you open one of those pages.',
      },
    ],
  },
  {
    id: 'assistant',
    title: 'The AI assistant',
    intro: 'The assistant has no page yet. This is what happens when it’s used.',
    entries: [
      {
        term: 'What Anthropic gets from you',
        detail:
          'Your message, with phone numbers and email addresses blanked out. The filter can miss some and doesn’t cover names or street addresses, so leave out anything private.',
      },
      {
        term: 'What else Anthropic gets',
        detail:
          'Details the assistant looks up to answer you: check-in counts, ride posts, incident reports and lost-and-found posts, mostly for your home spot. That includes descriptions other members wrote, so yours can be sent when someone else asks. They go through the same filter. We don’t add your phone number, display name or account ID.',
      },
      {
        term: 'What we keep',
        detail:
          'Your message, the reply and a record of what the assistant looked up, all put through the same filter.',
      },
      {
        term: 'What it can’t do',
        detail: 'It can’t post, reserve or cancel a ride for you.',
      },
    ],
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    entries: [
      { term: 'Phone number, display name and home spot', detail: 'As long as you have an account.' },
      {
        term: 'Check-ins',
        detail: 'A check-in stops counting after 20 minutes. We delete it within a few minutes of that.',
      },
      {
        term: 'Assistant chats',
        detail: '30 days. Anthropic handles its own copy under its own terms, not our 30 days.',
      },
      {
        term: 'Incident reports and lost-and-found posts',
        detail:
          '90 days after they close, including lost-and-found messages. A lost-and-found post nobody closes expires after 30 days, so it goes about 120 days after you post it.',
      },
      {
        term: 'Rides',
        detail:
          '12 months after the ride is completed, cancelled or expired. That includes its seats, waitlist, arrival notes, no-show reports and completed-ride record.',
      },
      {
        term: 'Anything still open',
        detail: 'Unless your account is deleted, we keep a ride, report or lost-and-found post until it closes, however old it is.',
      },
      {
        term: 'Activity log',
        detail: 'We delete each entry after 12 months. Until then it keeps your account ID, even after your account is deleted.',
      },
      { term: 'Repeating rides', detail: '12 months after you cancel them. Unless your account is deleted, we keep active and paused ones. They have no page yet.' },
      {
        term: 'Scrambled sign-in records',
        detail: 'About two days. We clear old ones as new sign-in attempts come in.',
      },
      { term: 'Backups', detail: 'Deleted data can stay in our daily backups for about a week.' },
    ],
  },
  {
    id: 'choices',
    title: 'Your choices',
    intro: 'During the pilot, we handle these requests by email.',
    entries: [
      { term: 'Get a copy', detail: 'Ask us to send you the data tied to your account.' },
      { term: 'Correct it', detail: 'Ask us to change your display name or home spot.' },
      {
        term: 'Delete it',
        detail:
          'Ask us to delete your account. This isn’t automatic. We handle each request by hand, and we’ll tell you if there’s anything we can’t remove.',
      },
      {
        term: 'How to ask',
        detail:
          'Email us and include the phone number you sign in with, so we can find your account. We may ask you to confirm that it’s yours.',
      },
    ],
  },
]
