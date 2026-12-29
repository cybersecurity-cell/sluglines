import ArticleSearch from '@/components/ArticleSearch'
import { articleEntries } from '@/lib/article-index'

export const metadata = {
  title: 'Search articles - Sluglines',
  description: 'Search every article in the Sluglines archive: slug lines, HOV changes, Metro work, parking, and commuting.',
}

export default function SearchPage() {
  return (
    <div className="bg-white text-[#17202A]">
      <section className="bg-[#FAFAF8]">
        <div className="mx-auto max-w-6xl px-4 pt-10">
          <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#2E7D46]">Sluglines archive</p>
          <h1 className="h-display text-4xl text-[#17202A] md:text-5xl">Search articles</h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-600">
            Search the full text of every blog and news article, from 2013 to 2021. Older articles may be out of date.
          </p>
        </div>
      </section>

      <ArticleSearch articles={articleEntries()} />
    </div>
  )
}
