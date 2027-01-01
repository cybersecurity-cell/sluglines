/**
 * Queues calls until Vercel's script loads, and sends each page's path without the part after `?`,
 * which can hold what somebody searched for.
 */
const SETUP = `window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};
window.va('beforeSend',function(event){var url=new URL(event.url);return Object.assign({},event,{url:url.origin+url.pathname})});`

/**
 * Counts page views without cookies (D-147). The layout renders it on the live site only.
 * Plain script tags, because the `@vercel/analytics` package puts every page's JavaScript over its
 * size budget.
 */
export default function VisitCounter() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SETUP }} />
      <script defer src="/_vercel/insights/script.js" />
    </>
  )
}
