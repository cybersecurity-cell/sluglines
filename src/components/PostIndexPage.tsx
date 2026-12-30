import Link from 'next/link'
import { OUTLINE_BUTTON, TEXT_LINK } from '@/components/PageParts'
import { optimizedImageProps } from '@/lib/image-props'
import { getLegacyHeadline, type LegacyRoute } from '@/lib/legacy-content'
import { articlePicture } from '@/lib/legacy-pictures'
import {
  formatLegacyPostDate,
  getLegacyPostHref,
  getRelatedLegacyPosts,
  publishedAt,
  summarizeLegacyPost,
} from '@/lib/legacy-posts'

type Topic = 'blog' | 'news'

const LISTS = {
  blog: { title: 'Blog', about: 'New lines, new lots and stories from the commute' },
  news: { title: 'News', about: 'Metro work, HOV and toll changes, and lots that moved' },
}

/** Articles under the featured one, before the reader has to pick a year. */
const LATEST = 6

function postsByYear(topic: Topic) {
  const years = new Map<number, LegacyRoute[]>()
  for (const post of getRelatedLegacyPosts(topic, Infinity)) {
    const year = publishedAt(post).getUTCFullYear()
    years.set(year, [...(years.get(year) ?? []), post])
  }
  return years
}

export function postIndexYearParams(topic: Topic) {
  return Array.from(postsByYear(topic).keys(), (year) => ({ year: String(year) }))
}

export function postIndexYearMetadata(topic: Topic, year: string) {
  const { title, about } = LISTS[topic]
  return { title: `${title} ${year} - Sluglines`, description: `${about}: every article from ${year}.` }
}

/** `/blog` and `/news`, and one page per year under each. */
export default function PostIndexPage({ topic, year }: { topic: Topic; year?: string }) {
  const { title, about } = LISTS[topic]
  const byYear = postsByYear(topic)
  const years = Array.from(byYear.keys())
  const posts = Array.from(byYear.values()).flat()

  const featured = year ? null : posts[0]
  const shown = year ? (byYear.get(Number(year)) ?? []) : posts.slice(1, 1 + LATEST)
  // From "Latest", older articles start in the year of the first one not shown.
  const olderYear = year
    ? years[years.indexOf(Number(year)) + 1]
    : posts[1 + LATEST] && publishedAt(posts[1 + LATEST]).getUTCFullYear()

  return (
    <div className="bg-white text-[#17202A]">
      <section className="bg-[#0B5A3C] text-white">
        <div className="mx-auto grid max-w-6xl gap-7 px-4 py-9 md:py-14 lg:grid-cols-2 lg:items-end lg:gap-16">
          <div>
            <h1 className="h-display text-4xl md:text-6xl">{year ? `${title}, ${year}` : title}</h1>
            <p className="mt-4 text-lg">
              {about}, {years.at(-1)} to {years[0]}.
            </p>
          </div>
          <form action="/search" role="search" className="min-w-0">
            <label htmlFor="article-search" className="mb-2 block font-semibold">
              Search every article
            </label>
            <div className="flex gap-2">
              <input
                id="article-search"
                name="q"
                type="search"
                placeholder="Horner Road, tolls, Metro"
                className="h-14 min-w-0 flex-1 rounded-lg border border-white bg-white px-4 text-base text-[#17202A] outline-none placeholder:text-slate-600 focus:ring-4 focus:ring-[#F7D417]"
              />
              <button
                type="submit"
                className="h-display h-14 rounded-lg bg-[#F7D417] px-6 pt-1 text-base text-[#17202A] hover:bg-[#FFE34D]"
              >
                Search
              </button>
            </div>
          </form>
        </div>
      </section>

      {featured && (
        <section className="mx-auto max-w-6xl px-4 py-10 md:py-16">
          <Link
            href={getLegacyPostHref(featured)}
            className="group grid items-center gap-5 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] md:gap-12"
          >
            <ArticlePicture
              post={featured}
              sizes="(min-width: 1152px) 600px, (min-width: 768px) 55vw, 100vw"
              className="h-60 w-full rounded-lg md:h-[400px]"
              priority
            />
            <div>
              <p className="text-slate-600">{formatLegacyPostDate(featured)}</p>
              <h2 className="h-display mt-2 text-3xl group-hover:underline md:text-4xl">{getLegacyHeadline(featured)}</h2>
              <p className="mt-4 text-lg text-slate-700">{summarizeLegacyPost(featured, 170)}</p>
              <span className={`mt-4 inline-block text-lg ${TEXT_LINK}`}>Read the article</span>
            </div>
          </Link>
        </section>
      )}

      <section className="bg-[#F2F5F2]">
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-16">
          <h2 className="h-display text-3xl md:text-4xl">Browse by year</h2>
          <nav aria-label={`${title} by year`} className="mt-5 flex flex-wrap gap-2.5">
            <YearLink href={`/${topic}`} current={!year}>
              Latest
            </YearLink>
            {years.map((option) => (
              <YearLink key={option} href={`/${topic}/${option}`} current={String(option) === year}>
                {option}
              </YearLink>
            ))}
          </nav>

          <ul className="mt-5 grid md:mt-9 md:grid-cols-2 md:gap-x-8 md:gap-y-11 lg:grid-cols-3">
            {shown.map((post) => (
              <li key={post.path} className="border-b border-stone-300 md:border-0">
                <Link
                  href={getLegacyPostHref(post)}
                  className="group grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4 py-5 md:block md:py-0"
                >
                  <ArticlePicture
                    post={post}
                    sizes="(min-width: 1152px) 360px, (min-width: 1024px) 33vw, (min-width: 768px) 50vw, 120px"
                    className="h-[6.25rem] w-full rounded-lg md:h-[230px]"
                  />
                  <div>
                    <p className="text-sm text-slate-600 md:mt-4 md:text-base">{formatLegacyPostDate(post)}</p>
                    <h3 className="h-display mt-1 text-lg group-hover:underline md:text-2xl">{getLegacyHeadline(post)}</h3>
                    <p className="mt-2 hidden text-slate-700 md:block">{summarizeLegacyPost(post, 110)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {olderYear && (
            <p className="mt-8 flex justify-center md:mt-12">
              <Link href={`/${topic}/${olderYear}`} className={OUTLINE_BUTTON}>
                Show articles from {olderYear}
              </Link>
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

function YearLink({ href, current, children }: { href: string; current: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className={`h-display inline-flex min-h-[48px] items-center rounded-lg border-2 border-[#0B5A3C] px-4 pt-1 text-base ${
        current ? 'bg-[#0B5A3C] text-white' : 'bg-white text-[#0B5A3C] hover:bg-[#EAF2ED]'
      }`}
    >
      {children}
    </Link>
  )
}

/**
 * The article's own picture, or a road sign with its month when it has none.
 * Either way the headline beside it says what the link is, so it is decoration.
 */
function ArticlePicture({
  post,
  sizes,
  className,
  priority = false,
}: {
  post: LegacyRoute
  sizes: string
  className: string
  priority?: boolean
}) {
  const picture = articlePicture(post)

  if (!picture) {
    const [month, year] = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
      .format(publishedAt(post))
      .split(' ')
    return (
      <div aria-hidden className={`bg-[#0B5A3C] p-1.5 text-white md:p-2.5 ${className}`}>
        <div className="flex h-full flex-col items-center justify-center rounded-md border-2 border-white md:border-[3px]">
          <span className="h-display text-xl md:text-5xl">{month}</span>
          <span className="h-display text-xl md:text-5xl">{year}</span>
        </div>
      </div>
    )
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element -- props from getImageProps; see lib/image-props */
    <img
      {...optimizedImageProps({ src: picture.src, alt: '', width: 1200, height: 768, sizes, priority })}
      alt=""
      className={`${className} ${picture.showWhole ? 'bg-white object-contain' : 'object-cover'}`}
    />
  )
}
