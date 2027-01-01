import { Search } from 'lucide-react'

/** A plain form that opens `/search`, so it needs no script on the page it sits on. */
export default function ArticleSearchBox({ className = '' }: { className?: string }) {
  return (
    <form action="/search" role="search" className={`flex gap-2 ${className}`}>
      <label className="relative block min-w-0 flex-1">
        <span className="sr-only">Search articles</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          name="q"
          placeholder="Search articles"
          className="h-11 w-full rounded-lg border border-stone-500 bg-white pl-9 pr-3 text-base text-[#17202A] outline-none focus:border-[#0B5A3C] focus:ring-2 focus:ring-[#0B5A3C]"
        />
      </label>
      <button
        type="submit"
        className="h-11 rounded-lg bg-[#0B5A3C] px-4 text-sm font-bold text-white transition-colors hover:bg-[#084530]"
      >
        Search
      </button>
    </form>
  )
}
