import type { Metadata } from 'next'
import { Overpass, Source_Sans_3 } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/Navbar'
import SiteLogo from '@/components/SiteLogo'
import VisitCounter from '@/components/VisitCounter'
import Link from 'next/link'
import { CONTACT_EMAIL } from '@/lib/contact'
import { PRIVACY_PUBLISHED } from '@/lib/privacy-policy'
import { SHARE_PICTURE } from '@/lib/share-picture'
import { TERMS_PUBLISHED } from '@/lib/terms'

// Self-hosted through next/font rather than the `@import url(fonts.googleapis.com)`
// that used to sit at the top of globals.css. That import is render-blocking and
// serialises HTML -> CSS -> font CSS -> font files against a third-party origin;
// it was the largest single contributor to the homepage LCP, which the issue #20
// budget (< 2.0s) failed on its first run at 2026 ms. next/font inlines the
// @font-face rules and preloads the files from our own origin.
//
// `display: 'optional'`, not 'swap', and that is the whole LCP fix. With 'swap'
// the measured LCP element -- a paragraph -- painted in the fallback at FCP 0.9s
// and then REPAINTED when the web font arrived, and Lighthouse records the later
// paint: 2.6s against a 2.0s budget while every other metric was excellent
// (FCP 0.9s, Speed Index 1.0s, TBT 30ms). 'optional' gives the font ~100ms to
// arrive and otherwise keeps the fallback for that page load, so there is no late
// repaint. For a commuter opening this on a lot cell signal, text readable
// immediately in a system font beats the right typeface arriving two seconds in.
//
// Overpass is drawn from the lettering on U.S. highway signs; Source Sans 3 is
// the reading face (D-141).
const heading = Overpass({ subsets: ['latin'], weight: ['700', '800'], display: 'optional', variable: '--font-heading' })
const body = Source_Sans_3({ subsets: ['latin'], weight: ['400', '600', '700'], display: 'optional', variable: '--font-body' })

const FOOTER_COLUMNS = [
  {
    title: 'Riding',
    links: [
      { label: 'Pickup spots', href: '/spots' },
      { label: 'How it works', href: '/how-it-works' },
      { label: 'Rules and etiquette', href: '/slugging-rules-and-etiquette' },
      { label: 'Ride board', href: '/board' },
      { label: 'Lost and found', href: '/lostfound' },
      { label: 'Sign in', href: '/login' },
    ],
  },
  {
    title: 'Reading',
    links: [
      { label: 'News', href: '/news' },
      { label: 'Blog archive', href: '/blog' },
      { label: 'Search articles', href: '/search' },
      { label: 'About slugging', href: '/about-slugging' },
      { label: 'About us', href: '/about-us' },
      { label: 'The old app', href: '/app' },
      ...(PRIVACY_PUBLISHED ? [{ label: 'Privacy', href: '/privacy' }] : []),
      ...(TERMS_PUBLISHED ? [{ label: 'Terms of use', href: '/terms' }] : []),
    ],
  },
]

// `https` throughout: the legacy inventory's Facebook link was http, and
// facebook.com only ever answered that through a redirect.
const SOCIAL_LINKS = [
  { label: 'Facebook', href: 'https://facebook.com/sluglines' },
  { label: 'Twitter / X', href: 'https://twitter.com/sluglines' },
  { label: 'YouTube', href: 'https://www.youtube.com/sluglines' },
]

const FOOTER_HEADING = 'h-display mb-3 text-lg text-white'
const FOOTER_LINK = 'inline-block py-1.5 text-white underline-offset-4 hover:underline'

const SITE_DESCRIPTION =
  'Find your slug line: pickup spots on I-95, I-395 and I-66, with directions and the rules. Free, and no account needed.'

export const metadata: Metadata = {
  title: 'Sluglines - Slug lines in Northern Virginia',
  description: SITE_DESCRIPTION,
  keywords: 'slug lines, slugging, HOV-3, carpool, Northern Virginia, commute, I-95, I-395, I-66, Pentagon',
  openGraph: {
    title: 'Sluglines - Slug lines in Northern Virginia',
    description: SITE_DESCRIPTION,
    // No `url`: every page that sets no Open Graph of its own would name the
    // home page as its address, and a share of it would become a share of `/`.
    siteName: 'Sluglines',
    type: 'website',
    images: [SHARE_PICTURE],
  },
  twitter: { card: 'summary_large_image', images: [SHARE_PICTURE] },
  // Lets a feed reader find the feed from the site's address (D-137).
  alternates: { types: { 'application/rss+xml': 'https://sluglines.com/feed' } },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body>
        {/* Issue #141: a skip link, visible on focus, ahead of the nav. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-[#0B5A3C] focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-white"
        >
          Skip to content
        </a>
        <header>
          <Navbar />
        </header>
        <main id="main" className="min-h-screen relative z-10">
          {children}
        </main>
        <footer className="relative z-10 bg-black text-white">
          <div className="mx-auto max-w-6xl px-4 py-14">
            <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
              <div className="col-span-2 md:col-span-1">
                <Link href="/" className="inline-block">
                  <SiteLogo className="h-auto w-[230px]" />
                </Link>
                <p className="mt-4 max-w-72 text-sm">
                  Connecting drivers and riders for a better commute on I-95, I-395 and I-66.
                </p>
              </div>
              {FOOTER_COLUMNS.map((column) => (
                <div key={column.title}>
                  <h2 className={FOOTER_HEADING}>{column.title}</h2>
                  <ul className="space-y-1 text-sm">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} className={FOOTER_LINK}>
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="col-span-2 md:col-span-1">
                <h2 className={FOOTER_HEADING}>Follow</h2>
                <ul className="space-y-1 text-sm">
                  {SOCIAL_LINKS.map((link) => (
                    <li key={link.href}>
                      <a href={link.href} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK}>
                        {link.label}
                      </a>
                    </li>
                  ))}
                  <li>
                    <a href={`mailto:${CONTACT_EMAIL}`} className={`${FOOTER_LINK} break-all`}>
                      {CONTACT_EMAIL}
                    </a>
                  </li>
                </ul>
              </div>
            </div>
            <p className="mt-10 text-xs">&copy; Sluglines {new Date().getFullYear()}</p>
          </div>
        </footer>
        {process.env.VERCEL_ENV === 'production' && <VisitCounter />}
      </body>
    </html>
  )
}
