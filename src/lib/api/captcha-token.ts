/** Cloudflare's documented maximum Turnstile token length. */
const MAX_TOKEN_LENGTH = 2048

/**
 * The CAPTCHA token from a `send-otp` body, or `undefined` if there is none worth
 * forwarding (issue #120). This is a shape check, not a verdict: Supabase Auth
 * decides whether the token is good, and refuses a missing one with
 * `captcha_failed` whenever CAPTCHA protection is on.
 */
export function parseCaptchaToken(raw: unknown): string | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined
  const { captchaToken } = raw as Record<string, unknown>
  if (typeof captchaToken !== 'string') return undefined
  const token = captchaToken.trim()
  return token === '' || token.length > MAX_TOKEN_LENGTH ? undefined : token
}
