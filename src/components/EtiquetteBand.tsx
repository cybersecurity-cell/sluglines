import Link from 'next/link'
import { ETIQUETTE_ICONS } from '@/lib/etiquette'
import { optimizedImageProps } from '@/lib/image-props'

/** The yellow band that points a new rider at the rules. */
export default function EtiquetteBand({ title, linkText }: { title: string; linkText: string }) {
  return (
    <section className="bg-[#F7D417] text-[#17202A]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="h-display text-3xl md:text-4xl">{title}</h2>
          <Link
            href="/slugging-rules-and-etiquette"
            className="mt-1 inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4 hover:no-underline"
          >
            {linkText}
          </Link>
        </div>
        <ul className="flex flex-wrap gap-2 md:gap-3">
          {ETIQUETTE_ICONS.map((icon) => (
            <li key={icon.label}>
              {/* eslint-disable-next-line @next/next/no-img-element -- props from getImageProps; see lib/image-props */}
              <img
                {...optimizedImageProps({ src: icon.src, alt: `No ${icon.label.toLowerCase()}`, width: 72, height: 72 })}
                alt={`No ${icon.label.toLowerCase()}`}
                className="h-10 w-10 md:h-[72px] md:w-[72px]"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
