'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Search } from 'lucide-react'
import { searchArticles, searchWords, type ArticleEntry, type ArticleTexts } from '@/lib/article-search'

interface ArticleSearchProps {
  articles: ArticleEntry[]
}

/**
 * The prerendered page holds the whole list, so it is readable before (or
 * without) any script; `?q=` is only known in the browser.
 */
export default function ArticleSearch({ articles }: ArticleSearchProps) {
  return (
    <Suspense fallback={<Results articles={articles} query="" />}>
      <LiveSearch articles={articles} />
    </Suspense>
  )
}

function LiveSearch({ articles }: ArticleSearchProps) {
  const asked = useSearchParams().get('q') ?? ''
  const [query, setQuery] = useState(asked)
  const [seen, setSeen] = useState(asked)
  const [written, setWritten] = useState<string[]>([])

  // The address keeps the search, so Back from an article returns to it. It
  // follows the box rather than driving it: Next applies an address change late,
  // and a box that waited for it lost letters under fast typing.
  useEffect(() => {
    if (query === asked) return
    const timer = setTimeout(() => {
      setWritten((earlier) => [...earlier, query])
      window.history.replaceState(null, '', query ? `/search?q=${encodeURIComponent(query)}` : '/search')
    }, 200)
    return () => clearTimeout(timer)
    // Only typing writes the address; a link that changes it is handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  // A link to another search, such as the one in the footer, changes the box.
  if (asked !== seen) {
    setSeen(asked)
    // Our own change arriving late is used up here, with any it overtook, so the
    // same words arriving again later are known to come from a link.
    const own = written.indexOf(asked)
    if (own === -1) setQuery(asked)
    else setWritten(written.slice(own + 1))
  }

  return <Results articles={articles} query={query} onQuery={setQuery} />
}

function Results({ articles, query, onQuery }: ArticleSearchProps & { query: string; onQuery?: (next: string) => void }) {
  const [texts, setTexts] = useState<ArticleTexts | 'failed' | null>(null)
  const searching = searchWords(query).length > 0

  // The full text is fetched on the first search, not on every visit.
  useEffect(() => {
    if (!searching || texts) return
    let current = true
    fetch('/search/articles.json')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((loaded: ArticleTexts) => current && setTexts(loaded))
      .catch(() => current && setTexts('failed'))
    return () => {
      current = false
    }
  }, [searching, texts])

  const matches = useMemo(
    () => searchArticles(articles, texts && texts !== 'failed' ? texts : {}, query),
    [articles, texts, query]
  )

  return (
    <>
      <section className="border-b border-stone-200 bg-[#FAFAF8]">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-6">
          <form role="search" onSubmit={(event) => event.preventDefault()}>
            <label className="relative block max-w-xl">
              <span className="sr-only">Search articles</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                name="q"
                value={query}
                readOnly={!onQuery}
                onChange={(event) => onQuery?.(event.target.value)}
                placeholder="Try Pentagon, tolls, or parking"
                className="h-11 w-full rounded-lg border border-stone-500 bg-white pl-9 pr-3 text-base text-[#17202A] outline-none focus:border-[#2E7D46] focus:ring-2 focus:ring-[#2E7D46]"
              />
            </label>
          </form>
          <p role="status" className="mt-3 text-sm text-slate-600">
            {statusText(searching, texts, matches.length, articles.length)}
          </p>
        </div>
      </section>

      <section aria-label="Articles" className="mx-auto max-w-6xl px-4 py-8">
        <ul className="divide-y divide-stone-200">
          {matches.map(({ article, excerpt }) => (
            <li key={article.path} className="py-5">
              <h2 className="h-display text-lg leading-snug">
                <Link href={article.path} prefetch={false} className="text-[#17202A] underline-offset-4 hover:text-[#2E7D46] hover:underline">
                  {article.title}
                </Link>
              </h2>
              <p className="mt-1 font-mono text-xs font-semibold text-slate-600">{article.date}</p>
              {excerpt && <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{excerpt}</p>}
            </li>
          ))}
        </ul>
        {searching && matches.length === 0 && texts && (
          <p className="text-sm text-slate-600">
            Try fewer or different words. For a pickup location, use the{' '}
            <Link href="/spots" className="font-semibold text-[#2E7D46] underline">
              location search
            </Link>
            .
          </p>
        )}
      </section>
    </>
  )
}

function statusText(searching: boolean, texts: ArticleTexts | 'failed' | null, found: number, total: number) {
  if (!searching) return `All ${total} articles, newest first.`
  if (!texts) return 'Searching…'
  const count = found === 0 ? 'No articles match.' : found === 1 ? '1 article matches.' : `${found} articles match.`
  return texts === 'failed' ? `${count} The full text could not be loaded, so only titles and summaries were searched.` : count
}
