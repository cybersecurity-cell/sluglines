import Link from 'next/link'
import type { ReactNode } from 'react'
import { optimizedImageProps } from '@/lib/image-props'

/** The parts the illustrated pages share: About slugging, About us, App, Lost and found (D-142). */

const BUTTON = 'h-display inline-flex min-h-[52px] items-center justify-center rounded-lg px-6 pt-1 text-base'
export const YELLOW_BUTTON = `${BUTTON} bg-[#F7D417] text-[#17202A] hover:bg-[#FFE34D]`
export const GREEN_BUTTON = `${BUTTON} bg-[#0B5A3C] text-white hover:bg-[#084530]`
export const OUTLINE_BUTTON = `${BUTTON} border-2 border-[#0B5A3C] bg-white text-[#0B5A3C] hover:bg-[#EAF2ED]`
export const WHITE_OUTLINE_BUTTON = `${BUTTON} border-2 border-white text-white hover:bg-white hover:text-[#0B5A3C]`
export const TEXT_LINK = 'font-bold text-[#0B5A3C] underline underline-offset-4 hover:text-[#084530]'

export interface Picture {
  src: string
  alt: string
  width: number
  height: number
}

export function Photo({
  picture,
  sizes,
  className,
  priority = false,
}: {
  picture: Picture
  sizes: string
  className: string
  priority?: boolean
}) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element -- props from getImageProps; see lib/image-props */
    <img {...optimizedImageProps({ ...picture, sizes, priority })} alt={picture.alt} className={className} />
  )
}

/** Words on the green, a photograph beside them, or above them on a phone. */
export function PhotoHero({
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
  children?: ReactNode
}) {
  return (
    <section className="relative bg-[#0B5A3C] text-white">
      <div className="lg:absolute lg:inset-y-0 lg:left-1/2 lg:right-0">
        <Photo
          picture={picture}
          sizes="(min-width: 1024px) 50vw, 100vw"
          className={`h-60 w-full object-cover sm:h-80 lg:h-full ${position}`}
          priority
        />
      </div>
      <div className="mx-auto max-w-6xl px-4 lg:flex lg:min-h-[460px] lg:items-center">
        <div className="py-9 lg:w-1/2 lg:py-14 lg:pr-14">
          <h1 className="h-display text-4xl md:text-6xl">{title}</h1>
          <p className="mt-5 max-w-md text-lg">{text}</p>
          {children && <div className="mt-7">{children}</div>}
        </div>
      </div>
    </section>
  )
}

export function Section({ pale = false, children }: { pale?: boolean; children: ReactNode }) {
  return (
    <section className={pale ? 'bg-[#F2F5F2]' : 'bg-white'}>
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">{children}</div>
    </section>
  )
}

/** The yellow strip that ends a page with one place to go next. */
export function NextStepBand({
  title,
  text,
  href,
  linkText,
}: {
  title: string
  text: string
  href: string
  linkText: string
}) {
  return (
    <section className="bg-[#F7D417] text-[#17202A]">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-4 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="h-display text-3xl md:text-4xl">{title}</h2>
          <p className="mt-2 text-lg">{text}</p>
        </div>
        <Link href={href} className={GREEN_BUTTON}>
          {linkText}
        </Link>
      </div>
    </section>
  )
}
