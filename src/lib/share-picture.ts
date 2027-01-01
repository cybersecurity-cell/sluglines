/**
 * The picture a shared link shows (D-147). Next does not merge a page's
 * `openGraph` with the layout's, so a page that sets its own names this too.
 * The address is relative: Next adds the site's own production domain, so the
 * picture loads both before and after sluglines.com moves (#25).
 */
export const SHARE_PICTURE = {
  url: '/images/share.jpg',
  width: 1200,
  height: 630,
  alt: 'Riders waiting beside a yellow Slug Pickup sign. Sluglines: find your slug line.',
}
