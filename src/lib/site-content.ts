export interface NavItem {
  label: string
  href: string
}

/**
 * The header's five entries (D-141). The rest of the old WordPress menu is in
 * `MORE_NAV`, which the phone menu lists and the footer repeats. Sign-in is a
 * separate control in `Navbar`, so it can sit apart from the content links.
 */
export const PRIMARY_NAV: NavItem[] = [
  { label: 'Pickup spots', href: '/spots' },
  { label: 'How it works', href: '/how-it-works' },
  { label: 'Rules', href: '/slugging-rules-and-etiquette' },
  { label: 'News', href: '/news' },
  { label: 'Ride board', href: '/board' },
]

export const MORE_NAV: NavItem[] = [
  { label: 'Lost and found', href: '/lostfound' },
  { label: 'Blog archive', href: '/blog' },
  { label: 'Search articles', href: '/search' },
  { label: 'About slugging', href: '/about-slugging' },
  { label: 'About us', href: '/about-us' },
  { label: 'The old app', href: '/app' },
]
