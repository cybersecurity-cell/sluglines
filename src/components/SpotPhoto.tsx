import { Route } from 'lucide-react'
import { optimizedImageProps } from '@/lib/image-props'
import type { SpotImage } from '@/lib/domain/locations'

interface SpotPhotoProps {
  image?: SpotImage
  spotName: string
}

/**
 * The spot's media area — `Docs/asset-register.md`: *"reserve a stable 4:3 media
 * area, but show a neutral route graphic until a current approved photograph
 * exists."*
 *
 * The 4:3 box is reserved in **both** states, which is the whole design. A page
 * that grows a media slot only when a file exists reflows the moment one is
 * added, and reads as broken when one is missing; a page that reserves the box
 * and says what is in it reads as complete either way.
 *
 * WHAT THE POPULATED BRANCH SHOWS
 * ---------------------------------------------------------------------------
 * A lot diagram, an old map or a photograph from the legacy page (D-58, D-136).
 * It uses `object-contain`, because cropping a map to fill a box destroys the
 * legend and the labels; it sits on a light ground so a white background does
 * not appear to float; it prints what the picture is and how old; and it links
 * to the full-size file, because map labels are unreadable at 360px.
 *
 * Spots without a picture render the second branch. Most of their legacy pages
 * had a Google aerial, which is not ours to publish.
 *
 * WHY A PLAIN `<img>` WITH NEXT'S PROPS, NOT `<Image>` (issue #160, D-95)
 * ---------------------------------------------------------------------------
 * This is a server component rendering a local file of known size. Everything
 * `next/image` does for that case — the optimizer URL, the `srcset` for
 * `sizes`, `loading="lazy"`, `decoding="async"`, the reserved box — is computed
 * on the server (`lib/image-props.ts`); the `<Image>` client component adds
 * only hydration behaviour this page never uses. Importing `next/image` here at
 * all — the entry module requires the client component — made Turbopack ship
 * the whole `next/image` client runtime in every spot page's chunk, whether or
 * not the spot has a picture (most do not), and pushed `/spots/[slug]`
 * over the Lighthouse script budget. The markup below is what `<Image>` would
 * have rendered.
 */
export default function SpotPhoto({ image, spotName }: SpotPhotoProps) {
  if (image) {
    const imgProps = optimizedImageProps({
      src: image.src,
      alt: image.alt,
      width: image.width,
      height: image.height,
      sizes: '(min-width: 1024px) 360px, 100vw',
      className: 'h-full w-full object-contain',
    })
    return (
      <figure className="w-full">
        <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg border border-slate-200 bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element -- the props are next/image's own, computed server-side; see the header */}
          <img {...imgProps} alt={image.alt} />
        </div>
        <figcaption className="mt-2 text-xs leading-relaxed text-slate-600">
          {image.caption ?? (
            <>
              Transit diagram, not a photograph. Migrated from sluglines.com on {image.fetchedAt}; the
              issuing agency&rsquo;s credit, where present, is part of the image.
            </>
          )}{' '}
          <a href={image.src} className="inline-block py-1 font-semibold text-[#0B5A3C] underline hover:text-[#084530]">
            See full size<span className="sr-only">: {image.alt}</span>
          </a>
        </figcaption>
      </figure>
    )
  }

  return (
    <div className="flex aspect-4/3 w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-100 px-6 text-center">
      <RouteGraphic />
      <p className="text-sm font-semibold text-slate-700">No diagram for this spot yet</p>
      <p className="max-w-xs text-xs leading-relaxed text-slate-600">
        There is no picture of {spotName} here. Use{' '}
        <span className="font-semibold">Open in Maps</span> to see it from above.
      </p>
    </div>
  )
}

/**
 * A route line, drawn. Original and code-native, per the asset register's Phase 1
 * visual requirement — it costs no image rights, needs no network request, and
 * cannot be mistaken for a photograph of anywhere.
 */
function RouteGraphic() {
  return (
    <span
      aria-hidden
      className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-500"
    >
      <Route className="h-6 w-6" />
    </span>
  )
}
