// What LegacyContentPage changes about an archived page when it renders it.
//
// The archive (src/data/legacy-site-content.json) is the record of the old site
// and is never edited, so a correction to what a visitor sees is made here, on
// the way out. Everything not named below renders as it was authored.

import type { LegacyLink, LegacyRoute } from './legacy-content.ts'
import { sanitizeLegacyHtml, type SanitizedNode } from './legacy-html.ts'

const SIGN_IN_PATH = '/login'

/**
 * Images on `/app` (and its copy, `/mobile-app`) that the archive marked as
 * decorative with `alt=""` and are not. Written from looking at each picture.
 */
const DESCRIBED_IMAGES: Record<string, string> = {
  'https://sluglines.com/images/android-605x1024.png':
    'Home screen of the Sluglines app on an Android phone: a search box and a “Tap to check in” button',
  'https://sluglines.com/images/android-link-300x122.png': 'Get it on Google Play',
  'https://sluglines.com/images/iphone-link-300x122.png': 'Available on the App Store',
}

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
  return sanitizeLegacyHtml(page.contentHtml, (nodes) =>
    demoteBodyTitles(describeImages(retargetDeadLinks(nodes)))
  )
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

/** Rewrites every element, children first. */
function mapElements(nodes: SanitizedNode[], change: (node: SanitizedNode) => SanitizedNode): SanitizedNode[] {
  return nodes.map((node) =>
    node.tagName ? change({ ...node, childNodes: mapElements(node.childNodes ?? [], change) }) : node
  )
}

function attrOf(node: SanitizedNode, name: string): string | undefined {
  return node.attrs?.find((attr) => attr.name === name)?.value
}

function withAttr(node: SanitizedNode, name: string, value: string): SanitizedNode {
  return { ...node, attrs: [...(node.attrs ?? []).filter((attr) => attr.name !== name), { name, value }] }
}

function textOf(node: SanitizedNode): string {
  return (node.value ?? (node.childNodes ?? []).map(textOf).join('')).replace(/\s+/g, ' ').trim()
}

/**
 * LegacyContentPage renders the page's own H1, so an H1 in the body is a second
 * one (issue #141). It becomes an H2 that keeps the H1's 2rem from
 * `.legacy-content h1`, which makes the change invisible on screen.
 */
function demoteBodyTitles(nodes: SanitizedNode[]): SanitizedNode[] {
  return mapElements(nodes, (node) =>
    node.tagName === 'h1'
      ? withAttr({ ...node, nodeName: 'h2', tagName: 'h2' }, 'class', `${attrOf(node, 'class') ?? ''} text-[2rem]!`.trim())
      : node
  )
}

/**
 * The archive never gave its press thumbnails an `alt` (issue #141). Each one
 * links to an article whose headline is another link on the same page, so the
 * headline names it: that says where the link goes and claims nothing about the
 * picture. An image no headline accounts for is left as it was, not guessed at.
 */
function describeImages(nodes: SanitizedNode[]): SanitizedNode[] {
  const headlines = new Map<string, string>()
  mapElements(nodes, (node) => {
    const href = node.tagName === 'a' && attrOf(node, 'href')
    const text = textOf(node)
    if (href && text && !headlines.has(href)) headlines.set(href, text)
    return node
  })

  return mapElements(nodes, (node) => {
    const described = node.tagName === 'img' && DESCRIBED_IMAGES[attrOf(node, 'src') ?? '']
    if (described) return withAttr(node, 'alt', described)

    const headline = node.tagName === 'a' && !textOf(node) && headlines.get(attrOf(node, 'href') ?? '')
    if (!headline) return node
    const childNodes = mapElements(node.childNodes ?? [], (child) =>
      child.tagName === 'img' && attrOf(child, 'alt') === undefined ? withAttr(child, 'alt', headline) : child
    )
    return { ...node, childNodes }
  })
}
