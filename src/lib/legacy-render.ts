// What LegacyContentPage changes about an archived page when it renders it.
//
// The archive (src/data/legacy-site-content.json) is the record of the old site
// and is never edited, so a correction to what a visitor sees is made here, on
// the way out. Everything not named below renders as it was authored.

import type { LegacyLink, LegacyRoute } from './legacy-content.ts'
import { sanitizeLegacyHtml, type SanitizedNode } from './legacy-html.ts'

const SIGN_IN_PATH = '/login'

/**
 * Where a link to WordPress's `/wp-login.php` goes now (issue #190). That path is
 * a 410, so nothing may link to it:
 *
 * - the bare URL was the LOGIN button, and `/login` is what replaced it;
 * - every other form (`?action=register`, the "Connect with Facebook" links under
 *   a post's comment form) did something this site does not do, so it has no
 *   target — `null` — rather than a misleading one.
 *
 * Any other href is returned as it is.
 */
export function resolveLegacyHref(href: string): string | null {
  const [path, query] = href.split('#')[0].split('?')
  if (!/^(?:https?:\/\/(?:www\.)?sluglines\.com)?\/+wp-login\.php\/?$/i.test(path)) return href
  return query ? null : SIGN_IN_PATH
}

/** The buttons under an archived page's title: its first four on-site links. */
export function getLegacyPrimaryCtas(page: LegacyRoute): LegacyLink[] {
  return page.ctas
    .flatMap((cta) => {
      const href = resolveLegacyHref(cta.href)
      return href === null ? [] : [{ ...cta, href }]
    })
    .filter((cta) => cta.href.startsWith('/') && cta.href !== page.path && !cta.href.startsWith('/forum'))
    .slice(0, 4)
}

/** The archived body, sanitized and corrected, ready for dangerouslySetInnerHTML. */
export function renderLegacyContentHtml(page: LegacyRoute): string {
  return sanitizeLegacyHtml(page.contentHtml, retargetDeadLinks)
}

function retargetDeadLinks(nodes: SanitizedNode[]): SanitizedNode[] {
  return nodes.flatMap((node) => {
    const childNodes = node.childNodes && retargetDeadLinks(node.childNodes)
    const attr = node.tagName === 'a' ? node.attrs?.find(({ name }) => name === 'href') : undefined
    if (!attr) return [{ ...node, childNodes }]

    const href = resolveLegacyHref(attr.value)
    if (href === null) return childNodes ?? [] // keep the words, drop the link

    const attrs = node.attrs?.map((each) => (each === attr ? { ...each, value: href } : each))
    return [{ ...node, attrs, childNodes }]
  })
}
