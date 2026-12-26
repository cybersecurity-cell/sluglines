/**
 * What a member must read and accept before the first message goes to
 * `POST /api/agent` (issue #144).
 *
 * No screen calls that route today, so nothing renders this yet. The first one
 * that does must show every field below and send nothing until the member
 * chooses `accept`. `tests/privacy-page.test.mjs` fails if a file under `src/`
 * names the route without importing this module. The route itself does not
 * check for consent.
 *
 * Kept out of `src/lib/ai/`, which screens may not import (D-10).
 */
export const ASSISTANT_CONSENT = {
  /** Store this with the member's choice, and ask again when it changes. */
  version: '2026-12-26',
  title: 'Before you use the assistant',
  points: [
    'The assistant runs on AI from Anthropic. We blank out phone numbers and email addresses, then send your messages to Anthropic.',
    'That filter can miss some and doesn’t cover names or street addresses, so leave out anything private.',
    'To answer you, it also sends Anthropic ride posts, check-in counts, incident reports and lost-and-found posts, mostly for your home spot.',
    'We keep your messages and the replies for 30 days. Moderators can read them.',
    'It can get things wrong, so check the board. It can’t post, reserve or cancel a ride for you.',
  ],
  accept: 'Agree and continue',
  decline: 'Not now',
  declineNote: 'The board works the same without it.',
  privacyLink: { href: '/privacy#assistant', label: 'How we handle your data' },
} as const
