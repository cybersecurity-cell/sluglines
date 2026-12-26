/**
 * Phone and OTP-code shape validation for rev. 5.3 §8 M2 identity.
 *
 * Pure and IO-free, so it belongs in `lib/domain` under the §8 boundary rule
 * (`lib/domain/**` imports `lib/supabase` only, never React, never `lib/ai`).
 * It never stores or logs a phone number — it only classifies the shape of one
 * on its way to Supabase Auth, which is the sole durable store (§6 identity
 * invariant, `Docs/DECISIONS.md` — no application table holds a phone column,
 * enforced for the whole migration set by `tests/sql-migration-harness.test.mjs`).
 */

/** Supabase Auth's own phone format: E.164, no separators. */
const E164 = /^\+[1-9]\d{7,14}$/

const OTP_CODE = /^\d{6}$/

export function isE164Phone(value: unknown): value is string {
  return typeof value === 'string' && E164.test(value)
}

/**
 * Best-effort normalisation for the common case this pilot actually serves —
 * a Northern Virginia commuter typing a 10-digit US number with no country
 * code, with or without the punctuation a phone keypad's autofill adds. Any
 * input that already looks like E.164 is passed through unchanged rather than
 * reinterpreted; anything else that is not clearly a US number is refused
 * rather than guessed, because a wrong country code is a wrong phone number.
 */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null

  const digitsOnly = raw.trim().replace(/[\s().-]/g, '')

  if (isE164Phone(digitsOnly)) return digitsOnly
  if (/^\d{10}$/.test(digitsOnly)) return `+1${digitsOnly}`
  if (/^1\d{10}$/.test(digitsOnly)) return `+${digitsOnly}`

  return null
}

export function isOtpCode(value: unknown): value is string {
  return typeof value === 'string' && OTP_CODE.test(value)
}

/**
 * Phone-shaped substrings inside free text — a run of digits and the
 * separators a phone keypad's autofill adds, long enough to be a number and
 * short enough not to swallow a sentence. `normalizePhone` (above) is the
 * arbiter of "is this actually a phone number": a candidate that does not
 * normalise is text this function leaves alone, so "2 seats at 3:15" is never
 * mistaken for one. The leading `[+(]?` / trailing `\)?` admit a US area
 * code's parentheses without pulling them into the digit-count decision —
 * `normalizePhone` strips them the same way it strips any other separator.
 */
const PHONE_CANDIDATE = /[+(]?\d[\d\s().-]{6,}\d\)?/g

/**
 * A number written in its usual groups, whatever follows it. `PHONE_CANDIDATE`
 * alone runs on into the next digits, so in "703-555-0100 2 seats" it sees eleven
 * digits, decides that is no phone number, and leaves it in place.
 */
const SEPARATOR = '[\\s().\\-\\u2010-\\u2015/]{0,3}'
const GROUPED_PHONE = new RegExp(`(?<!\\d)(?:\\+?1${SEPARATOR})?\\(?\\d{3}${SEPARATOR}\\d{3}${SEPARATOR}\\d{4}(?!\\d)`, 'g')

/**
 * A `+` and any country code but 1, which the pattern above covers. It may take a
 * few digits too many from whatever follows, which is better than leaving the number.
 */
const INTERNATIONAL_PHONE = new RegExp(`\\+[2-9](?:${SEPARATOR}\\d){7,14}`, 'g')

/** A bare `local@domain` email, redacted the same way — no normalisation step needed, the shape is the whole test. */
const EMAIL_CANDIDATE = /[\w.+-]+@[\w-]+\.[\w.-]+/g

/** Record ids are skipped: a run of digits inside one can look like a phone number. */
const UUID = /([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})/i

/**
 * Redacts phone numbers and email addresses out of member free text before it
 * leaves the server or is written anywhere durable.
 *
 * `0001`'s identity invariant is that Supabase Auth holds the only copy of a phone
 * number. A member typing one into a chat turn would put it in `agent_traces` and
 * send it to Anthropic. It recognises shapes, so a number spelled out in words
 * still gets through.
 */
export function redactPii(text: string): string {
  return text
    .split(UUID)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part
            .replace(EMAIL_CANDIDATE, '[redacted-email]')
            .replace(INTERNATIONAL_PHONE, '[redacted-phone]')
            .replace(GROUPED_PHONE, '[redacted-phone]')
            .replace(PHONE_CANDIDATE, (match) => (normalizePhone(match) ? '[redacted-phone]' : match))
    )
    .join('')
}

/** `redactPii` over every string value in a JSON-shaped value. */
export function redactPiiDeep(value: unknown): unknown {
  if (typeof value === 'string') return redactPii(value)
  if (Array.isArray(value)) return value.map(redactPiiDeep)
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, redactPiiDeep(item)]))
  }
  return value
}
