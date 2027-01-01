// Issue #144 — `/privacy` and the AI consent text say what the code does.
//
// Each check pairs a sentence with the source it describes. When one fails, the
// product changed: fix the sentence, not only the assertion.

import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { ASSISTANT_CONSENT } from '../src/lib/assistant-consent.ts'
import { redactPii } from '../src/lib/domain/phone.ts'
import { getLegacyRouteForPath } from '../src/lib/legacy-content.ts'
import { classifyLegacyPath } from '../src/lib/legacy-redirects.ts'
import {
  PRIVACY_EFFECTIVE_DATE,
  PRIVACY_PUBLISHED,
  PRIVACY_SECTIONS,
  PRIVACY_SUMMARY,
} from '../src/lib/privacy-policy.ts'
import { TURNSTILE_SCRIPT_URL } from '../src/lib/turnstile.ts'

const root = process.cwd()
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '')
const walk = (dir) =>
  fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`
    return entry.isDirectory() ? walk(rel) : [rel]
  })

function detail(sectionId, term) {
  const entry = PRIVACY_SECTIONS.find((section) => section.id === sectionId)?.entries.find((item) => item.term === term)
  assert.ok(entry, `/privacy must keep "${term}" under #${sectionId}`)
  return entry.detail
}

const migrations = fs
  .readdirSync(path.join(root, 'supabase/migrations'))
  .filter((name) => name.endsWith('.sql'))
  .map((name) => read(`supabase/migrations/${name}`).replace(/--.*$/gm, ''))
  .join('\n')

const retention0036 = read('supabase/migrations/0036_audit_and_recurring_retention.sql').replace(/--.*$/gm, '')

// The page is wrong on any database without these, so it cannot take effect first.
const notOnProduction = fs
  .readdirSync(path.join(root, 'supabase/migrations'))
  .filter((name) => /^00(?:26|29|32|33|35|36)_.*\.sql$/.test(name))
  .filter((name) => !/^-- APPLIED:.*\bproduction\b/m.test(read(`supabase/migrations/${name}`)))

// --- the route is new, and reachable ---------------------------------------------
assert.equal(classifyLegacyPath('/privacy').kind, 'render', 'no redirect or 410 rule claims /privacy')
assert.equal(getLegacyRouteForPath('/privacy/'), undefined, 'no archived page is shadowed by /privacy')
const layout = read('src/app/layout.tsx')
assert.equal(PRIVACY_PUBLISHED, PRIVACY_EFFECTIVE_DATE !== null)
assert.match(layout, /PRIVACY_PUBLISHED \? \[\{ label: 'Privacy', href: '\/privacy' \}\]/, 'the footer links to /privacy once it is published')
assert.match(read('src/app/login/page.tsx'), /\{PRIVACY_PUBLISHED && \([\s\S]*?href="\/privacy"/, '/login links to /privacy once it is published')

const page = read('src/app/privacy/page.tsx')
assert.match(page, /!PRIVACY_PUBLISHED && process\.env\.VERCEL_ENV === 'production'\) notFound\(\)/, 'an unapproved page is not on the live site')
assert.match(page, /\{!PRIVACY_PUBLISHED && \([\s\S]*?Draft\./, 'and says it is a draft on a preview')
assert.match(page, /mailto:\$\{CONTACT_EMAIL\}/, 'the contact address is the one the site already shows')
assert.ok(
  PRIVACY_EFFECTIVE_DATE === null || notOnProduction.length === 0,
  `the page cannot take effect before these reach production: ${notOnProduction.join(', ')}`
)

// --- phone numbers ----------------------------------------------------------------
assert.match(PRIVACY_SUMMARY[0], /never see your phone number/)
assert.equal(
  /^\s*(?:add column (?:if not exists )?)?\w*phone\w*\s+(?:text|varchar|citext)/im.test(migrations),
  false,
  'no application table has a phone column'
)
assert.match(
  migrations,
  /create policy members_select_self\s+on public\.members\s+for select\s+to authenticated\s+using \(auth\.uid\(\) = id\)/,
  'a member can read only their own profile row'
)
assert.equal((migrations.match(/create policy \w+\s+on public\.members\s/g) ?? []).length, 1, 'and no later policy widens that')
assert.match(read('src/lib/api/durable-rate-limit.ts'), /p_key: hashKey\(key\)/, 'the sign-in limiter stores a scrambled key')

assert.match(detail('collect', 'Cookies'), /up to 10 minutes/)
assert.match(read('src/lib/domain/auth-return.ts'), /OTP_PHONE_COOKIE_MAX_AGE_SECONDS = 10 \* 60/, 'the sign-in cookie lasts 10 minutes')

// --- the sign-in security check (#120) ---------------------------------------------
assert.match(detail('services', 'Cloudflare'), /if it’s switched on\..*gets your IP address and browser details, not the phone number you type\. Supabase then checks the result/)
assert.match(read('src/lib/api/send-otp-route.ts'), /options: \{ captchaToken \}/, 'the result goes to Supabase, which verifies it')
const turnstile = stripComments(read('src/lib/turnstile.ts'))
assert.equal(new URL(TURNSTILE_SCRIPT_URL).origin, 'https://challenges.cloudflare.com', 'the browser loads the check from Cloudflare')
assert.doesNotMatch(turnstile, /phone/i, 'the phone number is never handed to the check')
assert.match(read('src/components/TurnstileWidget.tsx'), /if \(TURNSTILE_SITE_KEY === ''\) return null/, 'no key, no check')

// --- who sees a ride --------------------------------------------------------------
assert.match(detail('who-sees', 'Any signed-in member'), /Open ride posts/)
assert.match(migrations, /or state in \('OPEN', 'PARTIALLY_RESERVED'\)/, 'open posts are visible to every signed-in member')

// --- visit counts, no trackers, no device location ----------------------------------------------
const { dependencies } = JSON.parse(read('package.json'))
assert.deepEqual(
  Object.keys(dependencies).filter((name) => /analytics|speed-insights|sentry|posthog|segment|mixpanel|gtag/i.test(name)),
  [],
  '/privacy names Vercel as the only service that counts visits'
)
assert.match(PRIVACY_SUMMARY[3], /We count visits without cookies/)
assert.match(detail('collect', 'Visit counts'), /We leave out anything you typed into a search/)
assert.match(read('src/components/VisitCounter.tsx'), /url:url\.origin\+url\.pathname/, 'the part of the address after ? is never sent')
assert.match(detail('services', 'Vercel'), /counts visits for us/)
const code = walk('src').filter((file) => /\.(ts|tsx|mjs)$/.test(file)).map((file) => [file, stripComments(read(file))])
assert.deepEqual(
  code.filter(([, text]) => /navigator\.geolocation|googletagmanager|google-analytics/.test(text)).map(([file]) => file),
  [],
  '/privacy says the site does not use device location or trackers'
)

// --- the assistant ----------------------------------------------------------------
// One redacted copy is both sent and stored (#200). Both texts promise that, and
// say what the filter does not catch.
const agent = read('src/lib/ai/agent.ts')
assert.match(agent, /const message = redactPii\(userMessage\)/, 'the message is redacted once')
assert.match(agent, /content: `<member_message>\\n\$\{message\}\\n<\/member_message>`/, 'Anthropic gets the redacted copy')
assert.equal(stripComments(agent).match(/\buserMessage\b(?!:)/g).length, 2, 'the typed text is only received and redacted')
assert.match(agent, /user_message: message\.slice\(/, 'and so does the stored chat')
assert.match(agent, /agent_message: redactPii\(reply\)/, 'the stored reply is redacted')
assert.match(read('src/lib/ai/tool-gate.ts'), /payload: redactPiiDeep\(evaluated\.payload\)/, 'lookups are redacted')
assert.equal(redactPii('call 555-555-0100 or a@b.com'), 'call [redacted-phone] or [redacted-email]')
assert.equal(redactPii('Jo Smith, 12 Main St'), 'Jo Smith, 12 Main St', 'names and street addresses get through')
assert.match(detail('assistant', 'What Anthropic gets from you'), /phone numbers and email addresses blanked out\. The filter can miss some and doesn’t cover names/)
assert.match(detail('assistant', 'What else Anthropic gets'), /go through the same filter/)
assert.match(detail('assistant', 'What we keep'), /all put through the same filter/)
assert.match(ASSISTANT_CONSENT.points[0], /We blank out phone numbers and email addresses, then send/)
assert.match(ASSISTANT_CONSENT.points[1], /can miss some and doesn’t cover names or street addresses/)

const tools = stripComments(read('src/lib/ai/tools.ts'))
assert.equal(/display_name|poster_id|reporter_id|phone:/.test(tools), false, 'no lookup returns a name, number or account ID')
assert.match(read('src/lib/ai/tool-gate.ts'), /MAX_TIER_THIS_PHASE: RiskTier = 'R1'/, 'the assistant cannot change a ride')
assert.match(migrations, /create policy agent_traces_select_moderator/, 'moderators can read chats, as both texts say')

// A screen that calls the route has to carry the consent text.
const callers = code.filter(([file, text]) => text.includes('/api/agent') && !file.startsWith('src/app/api/agent/'))
for (const [file, text] of callers) {
  assert.match(text, /from ['"]@\/lib\/assistant-consent(?:\.ts)?['"]/, `${file} calls /api/agent without the consent text`)
}
assert.equal(ASSISTANT_CONSENT.privacyLink.href, '/privacy#assistant')
assert.ok(PRIVACY_SECTIONS.some((section) => section.id === 'assistant'), 'and that anchor exists')

// --- retention, as the owner set it -----------------------------------------------
assert.match(detail('retention', 'Assistant chats'), /^30 days/)
assert.match(ASSISTANT_CONSENT.points[3], /for 30 days/)
assert.match(detail('retention', 'Incident reports and lost-and-found posts'), /^90 days after they close/)
assert.match(detail('retention', 'Rides'), /^12 months after the ride is completed, cancelled or expired/)
assert.match(detail('retention', 'Anything still open'), /^Unless your account is deleted/)
assert.equal(
  (migrations.match(/(?:poster_id|reporter_id)\s+uuid not null references public\.members \(id\) on delete cascade/g) ?? []).length,
  3,
  'a ride, an incident report and a lost-and-found post go with the account that wrote them'
)
assert.match(detail('retention', 'Activity log'), /after 12 months\. Until then it keeps your account ID, even after your account is deleted/)
assert.match(migrations, /create table if not exists public\.audit_events \(\s+id [^\n]+\n\s+actor_id\s+uuid,/, 'an entry outlives its account: no foreign key')
assert.match(detail('retention', 'Repeating rides'), /^12 months after you cancel them\..*we keep active and paused ones/)
assert.match(migrations, /recurring_offer_state as enum \('ACTIVE', 'PAUSED', 'CANCELLED'\)/)
assert.match(
  retention0036,
  /delete from public\.audit_events\s+where created_at < now\(\) - interval '12 months';/,
  'an activity log entry goes 12 months after it was made'
)
assert.match(
  retention0036,
  /delete from public\.recurring_offer_templates\s+where state = 'CANCELLED'\s+and updated_at < now\(\) - interval '12 months';/,
  'a repeating ride goes 12 months after it was cancelled, and no other state does'
)
assert.doesNotMatch(retention0036, /update public\.audit_events|set actor_id/, 'the account ID stays until the entry goes')
// Deleting an account is a manual job (#202), so the page doesn't call it automatic.
assert.match(detail('choices', 'Delete it'), /This isn’t automatic/)
assert.match(detail('retention', 'Check-ins'), /20 minutes/)
assert.match(migrations, /p_ttl_minutes integer default 20/, 'a check-in lasts 20 minutes')

console.log('privacy page: ok')
