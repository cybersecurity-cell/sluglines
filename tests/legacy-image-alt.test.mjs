// Alt text on the served archived pages (issue #210), and the accessible name of
// a link whose only content is an image.
//
// Issue #210 counted 43 images with no `alt` on 34 served archived pages. 29 now
// have one, written from looking at the picture; the other 14 are blocked on
// someone who can see them, and are listed below so the gap is pinned rather
// than merely absent. See Docs/DECISIONS.md D-122.
//
// BLOCKED is asserted by exact equality, both directions on purpose:
//   - an undescribed image that is NOT on the list is a regression — either a new
//     image, or one whose `alt` was dropped;
//   - an image ON the list that has gained an `alt` means the blocker shrank and
//     the list is stale. That is good news, and the test still fails, because a
//     list of blocked work that quietly includes finished work stops being true.

import assert from 'node:assert/strict'
import test from 'node:test'
import { parseFragment } from 'parse5'
import { LEGACY_SITE_INVENTORY, normalizeLegacyPath } from '../src/lib/legacy-content.ts'
import { renderLegacyContentHtml } from '../src/lib/legacy-render.ts'
import { classifyLegacyPath } from '../src/lib/legacy-redirects.ts'

const attr = (node, name) => node.attrs?.find((each) => each.name === name)?.value
const find = (node, tagName) =>
  (node.childNodes ?? []).flatMap((child) => [
    ...(child.tagName === tagName ? [child] : []),
    ...find(child, tagName),
  ])
const text = (node) => (node.value ?? (node.childNodes ?? []).map(text).join('')).replace(/\s+/g, ' ').trim()

// `/` and these four are served by hand-written modern pages, not by
// LegacyContentPage, so their markup is not the archive's to fix.
const MODERN_PUBLIC_PATHS = new Set([
  '/',
  '/blog/',
  '/news/',
  '/slug_pickup/',
  '/slugging-rules-and-etiquette/',
])

/** Every archived route that LegacyContentPage actually renders to a visitor. */
function servedArchivedPages() {
  return LEGACY_SITE_INVENTORY.routes
    .map((route) => ({ path: normalizeLegacyPath(route.path), route }))
    .filter(({ path }) => !MODERN_PUBLIC_PATHS.has(path))
    .filter(({ path }) => classifyLegacyPath(path).kind === 'render')
    .map(({ path, route }) => ({ path, route, body: parseFragment(renderLegacyContentHtml(route)) }))
}

/** `path src` for each image on a served page that has no `alt` attribute. */
function undescribedImages() {
  return servedArchivedPages()
    .flatMap(({ path, body }) =>
      find(body, 'img')
        .filter((image) => attr(image, 'alt') === undefined)
        .map((image) => `${path} ${attr(image, 'src')}`)
    )
    .sort()
}

// The 14 of issue #210's 43 that are hot-linked from third parties, so neither the
// research archive nor the old site holds them.
const BLOCKED = [
  '/2-metro-stations-on-red-line-closed-for-major-capital-project/ https://www.wmata.com/service/status/images/2018-Ft-Totten-NoMa-map_1.png',
  '/a-new-slug-line-for-commuters-opens-in-gainesville-heres-what-you-need-to-know/ https://static-40.sinclairstoryline.com/resources/media/930613f9-c778-4258-862d-bdcce0c21659-large16x9_Newsluglinelocation.PNG?1572352442246',
  '/another-use-for-drones-investigating-car-wrecks/ https://www.pewtrusts.org/-/media/post-launch-images/2018/08/sln_aug6_1/16x9_m.jpg',
  '/elon-musk-dismisses-induced-demand-a-phenomenon-first-witnessed-in-1866/ https://specials-images.forbesimg.com/imageserve/1181926068/960x0.jpg?fit=scale',
  '/first-on-wtop-what-24-7-shutdown-will-mean-for-orange-silver-line-riders-in-summer-2020/ https://wtop.com/wp-content/uploads/2016/11/East-Falls-church-metro-station-768x1024.jpg',
  '/how-the-major-blue-and-yellow-line-shutdown-is-going/ https://dcist.com/wp-content/uploads/sites/3/2019/06/IMG_6782-768x576.jpg',
  '/impacts-of-impending-metro-strike-in-d-c/ https://static.pjmedia.com/trending/user-content/51/files/2018/07/Washington-D.C.-Chinatown-Metro.sized-770x415xc.jpg',
  '/interesting-title-from-wtop-wtop-track-work-guide/ https://wtop.com/wp-content/uploads/2018/11/Yellow-Blue-Line-Nov-2018-Extended-Weekend-Shutdown-Map_1-780x399.jpg',
  '/metro-stations-closed-free-shuttle-buses-wmata-weekend-schedule/ https://patch.com/img/cdn20/getty/23121104/20190621/042710/styles/patch_image/public/gettyimages-515763036-1542396952-5132___21162657475.jpg',
  '/more-than-half-of-dc-metros-tunnels-are-wired-for-cellular-and-data-service/ https://assets.simpleviewinc.com/simpleview/image/upload/crm/alexandria/WMATA-logo_3e6c2ea3-5056-a36a-067e633f4d371dd2.jpg',
  '/this-company-is-trying-to-teach-computers-to-forecast-traffic-like-the-weather/ https://www.washingtonpost.com/wp-apps/imrs.php?src=https://arc-anglerfish-washpost-prod-washpost.s3.amazonaws.com/public/MRYA3MRB6QI6VMBU3Z64FNIZTM.jpg&w=1440',
  '/traffic-advisory-2018-national-christmas-tree-lighting-ceremony/ https://www.philliptanzilo.com/wp-content/uploads/2018/01/dc-gov-Logo.jpg',
  '/trump-to-close-government-dec-5/ https://federalnewsnetwork.com/wp-content/uploads/2018/12/Trump_Argentina_G20_Summit_05709.jpg',
  '/virginia-state-police-intensify-hov-enforcement-on-i-66-express-lanes-inside-the-beltway-friday/ https://bloximages.newyork1.vip.townnews.com/richmond.com/content/tncms/assets/v3/editorial/b/75/b75e6e9d-16eb-5b83-a189-5eefe9e6a578/5855bd25e2b76.image.jpg',
].sort()

test('no image on a served archived page is undescribed except the blocked 14', () => {
  assert.deepEqual(undescribedImages(), BLOCKED)
})

test('the blocked set is the size D-122 records', () => {
  // 43 was issue #210's count. If this drifts, D-122's arithmetic is out of date.
  assert.equal(BLOCKED.length, 14)
  assert.equal(new Set(BLOCKED.map((entry) => entry.split(' ')[0])).size, 14)
})

test('no image the archive left without `alt` is passed off as decorative', () => {
  // `alt=""` claims a picture is decorative, and none of issue #210's are. The
  // archive's own `alt=""` (commenters' avatars, mostly) is not judged here.
  const empty = servedArchivedPages().flatMap(({ path, route, body }) => {
    const undescribed = new Set(
      find(parseFragment(route.contentHtml), 'img')
        .filter((image) => attr(image, 'alt') === undefined)
        .map((image) => attr(image, 'src'))
    )
    return find(body, 'img')
      .filter((image) => undescribed.has(attr(image, 'src')) && attr(image, 'alt')?.trim() === '')
      .map((image) => `${path} ${attr(image, 'src')}`)
  })
  assert.deepEqual(empty, [])
})

test('a link whose only content is an image is named, unless that image is blocked', () => {
  const blockedSrcs = new Set(BLOCKED.map((entry) => entry.slice(entry.indexOf(' ') + 1)))

  const unnamed = servedArchivedPages().flatMap(({ path, body }) =>
    find(body, 'a')
      .filter((link) => !text(link))
      .filter((link) => {
        const images = find(link, 'img')
        return images.length > 0 && !images.some((image) => attr(image, 'alt')?.trim())
      })
      .filter((link) => !find(link, 'img').every((image) => blockedSrcs.has(attr(image, 'src'))))
      .map((link) => `${path} ${attr(link, 'href')}`)
  )

  assert.deepEqual(unnamed, [])
})
