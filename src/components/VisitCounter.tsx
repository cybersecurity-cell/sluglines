'use client'

import { Analytics } from '@vercel/analytics/next'
import type { BeforeSendEvent } from '@vercel/analytics/next'

/** Keeps the page's path and drops the rest, which can hold what somebody searched for. */
function pathOnly(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url)
  return { ...event, url: `${url.origin}${url.pathname}` }
}

/** Counts page views without cookies (D-147). The layout renders it on the live site only. */
export default function VisitCounter() {
  return <Analytics beforeSend={pathOnly} />
}
