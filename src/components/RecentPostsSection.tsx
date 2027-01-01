import Link from 'next/link'
import homeArchive from '@/data/home-archive.json'

/**
 * The archive index: title and date, and deliberately no summary. The list reads
 * a small extract (issue #144) that carries none; `/blog` and `/news` show them.
 */
export default function RecentPostsSection() {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14 md:py-20">
        <h2 className="h-display text-3xl text-[#17202A] md:text-4xl">From the archive</h2>
        <p className="mt-3 max-w-3xl text-slate-600">
          Posts from the retired Sluglines blog, kept for reference. None of this is current.
        </p>
        <ul className="mt-5">
          {homeArchive.recentPosts.map((post) => (
            <li key={post.href} className="border-b border-stone-300">
              <Link
                href={post.href}
                className="group flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <span className="min-w-0 flex-1 text-lg font-semibold text-[#17202A] group-hover:text-[#0B5A3C] group-hover:underline">
                  {post.title}
                </span>
                <span className="shrink-0 text-sm text-slate-600">{post.date}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/blog" className="mt-4 inline-flex min-h-[44px] items-center font-semibold text-[#0B5A3C] underline underline-offset-4 hover:text-[#084530]">
          All archived posts
        </Link>
      </div>
    </section>
  )
}
