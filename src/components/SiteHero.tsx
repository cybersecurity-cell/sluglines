import { optimizedImageProps } from '@/lib/image-props'

const PHOTO = {
  src: '/images/design/slug-line-vienna.jpg',
  alt: 'Riders waiting at a yellow Slug Pickup sign as a car pulls up',
  width: 1024,
  height: 768,
}

/**
 * The home page's opening: one question and the photograph of a real line. The
 * form is a plain GET to `/spots`, so it works before any script loads.
 */
export default function SiteHero() {
  return (
    <section className="relative bg-[#0B5A3C] text-white">
      <div className="lg:absolute lg:inset-y-0 lg:left-1/2 lg:right-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- props from getImageProps; see lib/image-props */}
        <img
          {...optimizedImageProps({ ...PHOTO, sizes: '(min-width: 1024px) 50vw, 100vw', priority: true })}
          alt={PHOTO.alt}
          className="h-64 w-full object-cover object-[50%_60%] lg:h-full"
        />
      </div>
      <div className="mx-auto max-w-6xl px-4 lg:flex lg:min-h-[540px] lg:items-center">
        <div className="py-9 lg:w-1/2 lg:py-16 lg:pr-14">
          <h1 className="h-display text-4xl md:text-6xl">Find your slug line</h1>
          <p className="mt-5 max-w-md text-lg">
            See where riders and drivers meet across Northern Virginia and DC. It is free, and you do not need an account.
          </p>
          <form action="/spots" method="get" role="search" className="mt-7 max-w-md">
            <label htmlFor="home-spot-search" className="mb-2 block font-semibold">
              Where do you start?
            </label>
            <div className="flex gap-2">
              <input
                id="home-spot-search"
                name="q"
                type="search"
                placeholder="Town, road or lot"
                className="h-14 min-w-0 flex-1 rounded-lg border border-white bg-white px-4 text-base text-[#17202A] outline-none placeholder:text-slate-600 focus:ring-4 focus:ring-[#F7D417]"
              />
              <button
                type="submit"
                className="h-display h-14 rounded-lg bg-[#F7D417] px-6 pt-1 text-base text-[#17202A] hover:bg-[#FFE34D]"
              >
                Find
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
