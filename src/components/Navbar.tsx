'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import clsx from 'clsx'
import SiteLogo from '@/components/SiteLogo'
import { hasSessionCookie } from '@/lib/domain/session-cookie'
import { MORE_NAV, PRIMARY_NAV } from '@/lib/site-content'

const SIGN_IN = { href: '/login', label: 'Sign in' }
const DASHBOARD = { href: '/dashboard', label: 'Dashboard' }

const noSubscription = () => () => {}

export default function Navbar() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  // The cookie is read in the browser, so the public pages stay static and ship
  // no Supabase client. React reads it again on every render, and signing in or
  // out always changes `pathname`, so nothing has to be subscribed to. It only
  // picks a label: /dashboard makes its own check (D-143).
  const signedIn = useSyncExternalStore(noSubscription, () => hasSessionCookie(document.cookie), () => false)
  const account = signedIn ? DASHBOARD : SIGN_IN

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  // The current page is marked by a bar and `aria-current`, not by colour alone
  // (WCAG 1.4.1).
  const item = 'inline-flex min-h-[44px] items-center border-b-4 text-sm font-semibold text-white'
  const current = 'border-[#FF8C00]'
  const idle = 'border-transparent hover:border-white/50'
  const sheetItem = 'flex min-h-[44px] items-center border-l-4 pl-3 text-base font-semibold text-white'
  const accountLink =
    'h-display inline-flex min-h-[44px] items-center justify-center rounded-lg border-2 border-white px-5 pt-0.5 text-sm text-white hover:bg-white hover:text-black'

  return (
    <nav aria-label="Main" className="sticky top-0 z-50 bg-black text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
        <Link href="/" className="shrink-0" onClick={() => setMenuOpen(false)}>
          <SiteLogo className="h-auto w-[214px] xl:w-[250px]" />
        </Link>

        <div className="hidden items-center gap-6 lg:flex">
          {PRIMARY_NAV.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={clsx(item, isActive(link.href) ? current : idle)}
            >
              {link.label}
            </Link>
          ))}
          <Link href={account.href} aria-current={isActive(account.href) ? 'page' : undefined} className={accountLink}>
            {account.label}
          </Link>
        </div>

        <button
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-white hover:bg-white/10 lg:hidden"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X aria-hidden className="h-7 w-7" /> : <Menu aria-hidden className="h-7 w-7" />}
        </button>
      </div>

      {menuOpen && (
        <div id="site-menu" className="max-h-[calc(100dvh-80px)] overflow-y-auto border-t border-white/20 px-4 py-4 lg:hidden">
          {[PRIMARY_NAV, MORE_NAV].map((links, index) => (
            <ul key={index} className={clsx(index > 0 && 'mt-3 border-t border-white/20 pt-3')}>
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={isActive(link.href) ? 'page' : undefined}
                    className={clsx(sheetItem, isActive(link.href) ? current : 'border-transparent')}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
          <Link
            href={account.href}
            onClick={() => setMenuOpen(false)}
            aria-current={isActive(account.href) ? 'page' : undefined}
            className={clsx(accountLink, 'mt-4 w-full')}
          >
            {account.label}
          </Link>
        </div>
      )}
    </nav>
  )
}
