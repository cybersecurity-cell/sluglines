import type { ReactNode } from 'react'
import { Photo, type Picture } from '@/components/PageParts'

export const SLUG_LINE_PICTURE: Picture = {
  src: '/images/design/slug-line-vienna.jpg',
  alt: 'Riders waiting at a yellow Slug Pickup sign as a car pulls up',
  width: 1024,
  height: 768,
}

/**
 * One short form beside a photograph: the three sign-in steps (D-143). A phone
 * gets a yellow strip instead of the photograph, so the form is on the first
 * screen; the picture is lazy, so a phone does not fetch it either.
 */
export default function SplitPage({
  title,
  text,
  picture,
  position,
  children,
}: {
  title: string
  text: string
  picture: Picture
  /** An `object-[x_y]` class: the part of the photograph that must stay in view. */
  position: string
  children: ReactNode
}) {
  return (
    <section className="relative border-t-8 border-[#F7D417] bg-white text-[#17202A] lg:border-t-0">
      <div className="hidden lg:absolute lg:inset-y-0 lg:left-1/2 lg:right-0 lg:block">
        <Photo picture={picture} sizes="50vw" className={`h-full w-full object-cover ${position}`} />
      </div>
      <div className="mx-auto max-w-6xl px-4 lg:min-h-[660px]">
        <div className="max-w-[460px] pb-12 pt-8 lg:w-1/2 lg:max-w-none lg:py-[72px] lg:pr-16">
          <div className="max-w-[460px]">
            <h1 className="h-display text-4xl md:text-5xl">{title}</h1>
            <p className="mt-3 text-lg md:text-xl">{text}</p>
            <div className="mt-7">{children}</div>
          </div>
        </div>
      </div>
    </section>
  )
}
