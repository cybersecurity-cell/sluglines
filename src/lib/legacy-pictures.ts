/**
 * The picture an archived article opens with, for the blog and news lists (D-142).
 *
 * Read from the rendered article, so a picture the renderer removes (D-129, D-130)
 * or serves from another address is never offered here.
 */

import type { LegacyRoute } from './legacy-content.ts'
import { renderLegacyContentHtml } from './legacy-render.ts'

const OWN_PICTURE = /^(?:https?:\/\/(?:www\.)?sluglines\.com)?(\/(?:wp-content|images)\/.+)$/

/** Pictures made of words or lists, which lose their meaning when a card crops them. */
const SHOW_WHOLE = [
  'Sluglines-during-the-National-Emergency',
  'Parking-Lot-Closures-at-Orange-Line',
  'New-Omniride-Commuter-Bus-from-Stafford',
  'express-lanes-395-carpool',
  'Drivers-Dropping-off-Slugs-at-the-Pentagon',
  '2019/08/OmniRide.jpg',
  'Number-of-Suggers-by-lot',
  'New-Traffic-Pattern-at-the-Pentagon-South-Parking-Lot.png',
  '2019-Commuter-Benefits',
  'Pre-and-Post-Federal-Holiday',
  'New-I-66-Sluglines-map',
  'Slug-Pickup-Locations',
  'SluggingEtiquette',
]

export interface ArticlePicture {
  src: string
  showWhole: boolean
}

export function articlePicture(post: LegacyRoute): ArticlePicture | null {
  for (const [, src] of Array.from(renderLegacyContentHtml(post).matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g))) {
    const local = OWN_PICTURE.exec(src)?.[1]
    if (local) return { src: local, showWhole: SHOW_WHOLE.some((name) => local.includes(name)) }
  }
  return null
}
