// What LegacyContentPage changes about an archived page when it renders it.
//
// The archive (src/data/legacy-site-content.json) is the record of the old site
// and is never edited, so a correction to what a visitor sees is made here, on
// the way out. Everything not named below renders as it was authored.

import { ARCHIVED_CONTACT_EMAIL, CONTACT_EMAIL } from './contact.ts'
import type { LegacyHeading, LegacyLink, LegacyRoute } from './legacy-content.ts'
import { sanitizeLegacyHtml, type SanitizedNode } from './legacy-html.ts'

const SIGN_IN_PATH = '/login'

/**
 * `alt` for archived images, keyed by the `src` the archive records.
 *
 * **Every entry was written from looking at the picture.** Nothing here is
 * inferred from a filename, a headline or the surrounding prose — an image this
 * session could not see is absent from this table on purpose, and the images
 * that remain undescribed are listed in `Docs/DECISIONS.md` D-122 as owner-gated
 * work rather than filled with a plausible guess.
 *
 * The first is on `/app` and its copy `/mobile-app` (issue #141): an image the
 * archive marked decorative with `alt=""` that is not. The rest are issue #210:
 * images on the other served archived pages that carry no `alt` at all.
 *
 * WHERE THE PICTURES CAME FROM
 * ---------------------------------------------------------------------------
 * `Docs/asset-register.md` names a read-only research archive at
 * `C:\Users\kalai\OneDrive\Sluglines`; its `Migration/wp-content/.../uploads`
 * tree is the WordPress media library of the old site, so an image the archive
 * serves from `/wp-content/uploads/<year>/<month>/` is in it under the same
 * name. That is how most of these were read. Nothing is copied out of it — the
 * register's rule is "never ship an image directly from the OneDrive archive
 * path", and these are `alt` strings, not assets.
 *
 * `/images/flyer-map.png` is the one identification that is not a filename
 * match: the uploads tree holds `2019/05/flyer_map.png`, and it is the same
 * picture — uploaded the month the shutdown it diagrams began, and naming the
 * same six pickup points, in the same order, that `/metro-shutdown-2019`'s own
 * prose lists. The page corroborates the image.
 */
const DESCRIBED_IMAGES: Record<string, string> = {
  'https://sluglines.com/images/android-605x1024.png':
    'Home screen of the Sluglines app on an Android phone: a search box and a “Tap to check in” button',

  'https://sluglines.com/wp-content/uploads/2014/09/Regular-2BLanes.jpg':
    'Rush-hour traffic at dusk, stopped bumper to bumper in the regular lanes while the barrier-separated lanes alongside carry only a few cars',
  'https://sluglines.com/wp-content/uploads/2013/06/Sluglines-2Bdot-2Bcom-300x154.jpg':
    'Screenshot of the sluglines.com map: a From and To search panel beside a map of the Washington, D.C. region covered in red pins, with a legend for slug lines and parking lots',
  'https://sluglines.com/wp-content/uploads/2015/10/Pope-300x218.png':
    '“Following the Papal Visit, September 22-24, 2015” information sheet: a photograph of Pope Francis waving beside two maps of central Washington marked with event locations and street closures',
  'https://sluglines.com/wp-content/uploads/2018/09/I-66-Tolls-09052018-0830-600x400.jpg':
    'Overhead toll sign on I-66 east showing $15.25 to Washington Boulevard and $46.75 to Washington, with “HOV 2+ NO TOLL” beneath',
  'https://sluglines.com/wp-content/uploads/2014/09/I-95-2BHOT-2BLanes.jpg':
    'Overhead highway sign at sunset reading “Express lanes open in December”, under an E-ZPass Express Only panel and above a half-mile marker',
  'https://sluglines.com/wp-content/uploads/2014/09/Clean-2BFuel-2Bplate-2B2006.gif':
    'A Virginia “Clean Special Fuel” licence plate, reading 9999CF',
  'https://sluglines.com/wp-content/uploads/2019/12/Vienna-Metro-Station-scaled.jpeg':
    'The Metro pylon at Vienna/Fairfax-GMU station, with the covered walkway to the platform behind it',
  'https://sluglines.com/wp-content/uploads/2020/03/DC-Metro.jpg':
    'Close-up of a Metro station pylon: a large white “M” above an orange stripe, against an overcast sky',
  'https://sluglines.com/wp-content/uploads/2014/11/Staffordboro_Boulevard_Park_Ride_Map-232x300.jpg':
    'VDOT plan titled “Staffordboro Boulevard (Route 684) Commuter Lot Expansion”: an aerial view of the lot with the expansion areas outlined in colour, and a legend',
  'https://sluglines.com/wp-content/uploads/2015/11/PRTC-262x300.jpg':
    'PRTC diagram “Routes Serving Mark Center”: the Dale City and Lake Ridge OmniRide routes running up the I-95 express lanes past their commuter-lot stops, with one-way fares of $8.30 cash or $6.20 SmarTrip',
  'https://sluglines.com/wp-content/uploads/2016/01/IMG_1255-300x225.jpg':
    'The sun low behind a stack of highway overpasses, photographed from a car in traffic',
  'https://sluglines.com/wp-content/uploads/2018/01/Vienna-2BSlug-2BLInes-300x225.jpg':
    'A small group of commuters waiting beside a sign post on the sidewalk at the Vienna slug line',
  'https://sluglines.com/wp-content/uploads/2019/11/Potomac-Neabsco-Mills-Commuter-Garage.jpg':
    'Map marking the site of the Potomac/Neabsco Mills commuter garage beside the I-95 express lanes, off Opitz Boulevard near the Sentara Northern Virginia Medical Center',
  'https://sluglines.com/wp-content/uploads/2019/12/National-Christmas-Tree-Lighting-scaled.jpg':
    'The National Christmas Tree lit at night, ringed by smaller lit trees',
  'https://sluglines.com/images/petition/New-PRTC-OmniRide-Double-Deck-Bus-600x400.jpg':
    'A blue OmniRide double-decker bus seen from the side, lettered omniride.com and (703) 730-6664',
  'https://sluglines.com/wp-content/uploads/2016/05/3.-2Bwheels-2Bstripped-2B-2BMar-2B3-2B2016-300x225.jpg':
    'A white sedan in a commuter lot, propped on blocks with all four wheels stolen',
  'https://sluglines.com/wp-content/uploads/2016/05/Telegraph-2BRd.-2BCommuter-2BLot-2B-2BMay-2B18-252C-2B2016-300x235.jpg':
    'A dark sports coupe in a commuter lot, resting on blocks with its wheels stolen',
  'https://sluglines.com/wp-content/uploads/2015/10/parking-2Blot-2Bsurveillance-2Bcamera-196x300.jpg':
    'A trailer-mounted surveillance camera raised on a tall mast at the Horner Road parking lot',
  'https://sluglines.com/wp-content/uploads/2019/12/I-95-Southbound-Auxiliary-Lane-Project--scaled.jpg':
    'Traffic on I-95 approaching Exit 160 for Route 123 north to Occoquan and Lake Ridge, under a “Lane ends 1500 feet” warning sign',
  'https://sluglines.com/images/flyer-map.png':
    'Diagram of the shutdown sluglines: morning and afternoon pickup points at Franconia-Springfield Metro Kiss & Ride, Van Dorn Street Kiss & Ride and Landmark Mall, running up the I-95 and I-395 HOV lanes to L’Enfant Plaza, 14th and Madison Avenue, and 19th and F Street',

  // Read from the live WordPress site, which still serves its own `/images/`.
  'https://sluglines.com/images/petition/New-Traffic-Pattern-at-the-Pentagon-South-Parking-Lot-600x400.png':
    'Two maps of the new traffic pattern at Pentagon South Parking from January 22nd, morning and afternoon rush hour, captioned “Expect traffic congestion. No impact on slug pickup locations.”',

  // The archive marked these four decorative with `alt=""`. Each is the only
  // content of a link, so the link had no name.
  'https://sluglines.com/wp-content/uploads/2019/05/Pentagon-Sluglines.jpg':
    'Table of vehicles and slugs leaving the Pentagon from 3 to 6 PM on eight slug lines, totalling 1,240 vehicles and 2,455 slugs. Horner Road/Potomac Mills is the busiest, with 315 vehicles and 600 slugs.',
  'https://sluglines.com/wp-content/uploads/2018/07/Rosslyn-Slug-Pickup-Sign.jpg':
    'Slug pickup signs for Fredericksburg Route 3 and Stafford on North Moore Street in Rosslyn, with one person waiting',
  'https://sluglines.com/wp-content/uploads/2018/07/Mark-Center-Slug-Pickup-Sign.jpg':
    'A white post with a sign reading “Slug line here”, circled, beside a building at Mark Center',
  'https://sluglines.com/wp-content/uploads/2018/07/Stafford-Slug-Pickup-Sign.jpg':
    'A green sign reading “Pentagon - NOVA” in a commuter parking lot',
}

/**
 * Archived images that no page shows any more, by the `src` the archive records
 * (D-129, D-130), each with the words that take its place. Most need none: the
 * text beside them already says it. The store badges were the only content of
 * the links to the app, so those links keep a name.
 */
const REMOVED_IMAGES = new Map<string, string>([
  // The file credits WMATA's photographer.
  ['https://sluglines.com/wp-content/uploads/2019/10/Springfield-Metrobus.png', ''],
  // The rest are not in the old site's export, so nothing can serve them.
  ['https://sluglines.com/images/Franconia-Springfield.jpg', ''],
  ['https://sluglines.com/images/Landmark-Mall.jpg', ''],
  ['https://sluglines.com/images/Van-Dorn-St.jpg', ''],
  ['https://sluglines.com/images/android-link-300x122.png', 'Get it on Google Play'],
  ['https://sluglines.com/images/iphone-link-300x122.png', 'Available on the App Store'],
  ['https://sluglines.com/images/media-news-image/Metro_safe_image.jpg', ''],
  ['https://sluglines.com/images/media-news-image/news1.jpg', ''],
  ['https://sluglines.com/images/media-news-image/news2.jpg', ''],
  ['https://sluglines.com/images/media-news-image/news3.jpg', ''],
  ['https://sluglines.com/images/media-news-image/news4.jpg', ''],
  ['https://sluglines.com/images/media-news-image/news5.gif', ''],
  ['https://sluglines.com/images/media-news-image/news6.jpg', ''],
  ['https://sluglines.com/images/media-news-image/news7.jpg', ''],
  ['https://sluglines.com/images/media-news-image/news8.jpg', ''],
  ['https://sluglines.com/images/media-news-image/news9.jpg', ''],
])

/**
 * Links to two Fairfax County maps go to the county's own presentation, which
 * the same page already links to and which covers both locations (D-130).
 */
const COUNTY_SLIDES =
  'https://www.fairfaxcounty.gov/transportation/sites/transportation/files/Assets/Documents/PDF/Transportation%20Projects%2C%20Studies%20and%20Plans/Springfield%20Garage/Slug%20Presentation%2011-20-19.pdf'
const REPLACED_LINKS = new Map<string, string>([
  [`mailto:${ARCHIVED_CONTACT_EMAIL}`, `mailto:${CONTACT_EMAIL}`],
  [
    'https://sluglines.com/wp-content/uploads/2019/11/18th-Street-Slug-line-at-the-Springfield-United-Methodist-Church.jpg',
    `${COUNTY_SLIDES}#page=14`,
  ],
  [
    'https://sluglines.com/wp-content/uploads/2019/11/14th-Street-Slug-Line-at-the-Springfield-Town-Center.jpg',
    `${COUNTY_SLIDES}#page=15`,
  ],
])

/** Links to old-site PDFs that no surviving copy can serve (D-132). The words stay. */
const DEAD_LINKS = new Set([
  '/docs/Metro-Summer-Shutdown-Slugging-Options.pdf',
  '/a/wp-content/uploads/2018/01/I-66-Sluglines.pdf',
])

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
  const replaced = REPLACED_LINKS.get(href)
  if (replaced) return replaced
  if (DEAD_LINKS.has(href)) return null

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

/**
 * Two posts embed a Google My Maps map (D-137). The sanitizer drops every iframe
 * and the CSP allows none, so the embed becomes a link to the same map, which
 * also keeps Google from loading for a reader who only wants the article.
 */
const EMBEDDED_MAP =
  /<iframe\b[^>]*\bsrc="https:\/\/www\.google\.com\/maps\/d\/(?:u\/0\/)?embed\?mid=([\w-]+)"[^>]*><\/iframe>/g

function linkEmbeddedMaps(html: string): string {
  return html.replace(
    EMBEDDED_MAP,
    '<a href="https://www.google.com/maps/d/viewer?mid=$1" target="_blank">Open this article’s map in Google Maps</a>'
  )
}

/**
 * Five news posts are a picture and code for a plugin that fetched the article
 * they are about (D-139). The plugin is gone, so the code becomes the link.
 */
const FETCHED_ARTICLE =
  /<p>\[insert_php\]<\/p>\s*<p>\$sites_html = file_get_contents\(&#8216;(https:\/\/([\w.-]+)\/[^&"<>]*)&#8217;\);<\/p>\s*<p>[^<]*<\/p>\s*<p>\[\/insert_php\]<\/p>/g

function linkFetchedArticles(html: string): string {
  return html.replace(FETCHED_ARTICLE, '<p><a href="$1" target="_blank">Read the full article on $2</a></p>')
}

/** The archived body, sanitized and corrected, ready for dangerouslySetInnerHTML. */
export function renderLegacyContentHtml(page: LegacyRoute): string {
  return sanitizeLegacyHtml(linkFetchedArticles(linkEmbeddedMaps(page.contentHtml)), (nodes) =>
    demoteBodyTitles(describeImages(updateContactEmail(retargetDeadLinks(dropRemovedImages(dropCommentForm(nodes))))))
  )
}

/**
 * Comments closed with the old site, and the sanitizer drops the form's fields,
 * so what was left was its labels and links that lead nowhere (D-139). The form
 * and each comment's "Reply" link go. The comments themselves stay.
 */
function dropCommentForm(nodes: SanitizedNode[]): SanitizedNode[] {
  return nodes.flatMap((node): SanitizedNode[] => {
    if (attrOf(node, 'id') === 'respond') return []
    if (node.tagName === 'a' && attrOf(node, 'href')?.includes('#comment-') && textOf(node) === 'Reply') return []
    return [{ ...node, childNodes: node.childNodes && dropCommentForm(node.childNodes) }]
  })
}

/** "On This Page", without the comment form's title. */
export function getLegacyHeadings(page: LegacyRoute): LegacyHeading[] {
  return page.headings.filter(({ text }) => text !== 'Leave a Reply Cancel reply').slice(0, 12)
}

/** A link, paragraph or table cell left with nothing in it goes with its image. */
const EMPTIED_WITH_IMAGE = new Set(['a', 'p', 'td'])

function dropRemovedImages(nodes: SanitizedNode[]): SanitizedNode[] {
  return nodes.flatMap((node): SanitizedNode[] => {
    if (node.tagName === 'img') {
      const words = REMOVED_IMAGES.get(attrOf(node, 'src') ?? '')
      if (words === undefined) return [node]
      return words ? [{ nodeName: '#text', value: words }] : []
    }
    if (!node.childNodes?.length) return [node]

    const childNodes = dropRemovedImages(node.childNodes)
    if (childNodes.length === 0 && EMPTIED_WITH_IMAGE.has(node.tagName ?? '')) return []
    return [{ ...node, childNodes }]
  })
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

/** The old address in the text becomes the one the site publishes now (D-134). */
function updateContactEmail(nodes: SanitizedNode[]): SanitizedNode[] {
  return nodes.map((node) => ({
    ...node,
    value: node.value?.replaceAll(ARCHIVED_CONTACT_EMAIL, CONTACT_EMAIL),
    childNodes: node.childNodes && updateContactEmail(node.childNodes),
  }))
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
