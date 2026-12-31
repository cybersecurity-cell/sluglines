/**
 * The member's session cookie, by name: whole or in chunks, and not the
 * `-code-verifier` beside it. One copy for the proxy, which refreshes it, the
 * header, which looks for it, and sign-out, which removes it (D-143).
 *
 * Finding one says that this browser has signed in, never that the session is
 * still good. Every page and route asks Supabase for that itself.
 */
const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/

export function isSessionCookie(name: string): boolean {
  return SESSION_COOKIE.test(name)
}

/** The same question of a whole `document.cookie` string. */
export function hasSessionCookie(cookies: string): boolean {
  return cookies.split(';').some((pair) => isSessionCookie(pair.split('=')[0].trim()))
}
