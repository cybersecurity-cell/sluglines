import type { ReactNode } from 'react'
import { Car, Check, Users } from 'lucide-react'
import Link from 'next/link'
import { ETIQUETTE_ICONS, ETIQUETTE_SIGN } from '@/lib/etiquette'
import { optimizedImageProps } from '@/lib/image-props'

export const metadata = {
  title: 'Slugging Rules & Etiquette | Sluglines',
  description:
    "The official slugging rules and etiquette for Northern Virginia slug lines. Learn the do's and don'ts for a smooth, respectful ride.",
}

const RIDER_RULES = [
  'Confirm your destination with the driver',
  'First come, first served in the line',
  'Say hello and thank you',
  'No money exchanged, ever',
  'Feel free to pass on a ride',
  'Buckle up',
  'Come clean and tidy',
  'Keep phone calls under 2 minutes',
  'Do not eat, drink, smoke or groom in the car',
  'Do not force conversation',
  'Do not operate the car',
]

const DRIVER_RULES = [
  'Confirm the destination before riders board',
  'Say hello and thank you',
  'No money exchanged, ever',
  'Feel free to pass on a rider',
  'Buckle up and drive safely',
  'Keep the car clean',
  'Windows up, at a comfortable temperature',
  'Play news or music everyone can accept',
  'Keep phone calls under 2 minutes',
  'Do not smoke in the car',
  'Drop riders off at the agreed location',
]

const HEADING = 'h-display mb-6 text-3xl text-[#17202A] md:mb-8 md:text-4xl'
const BUTTON = 'h-display inline-flex min-h-[52px] items-center justify-center rounded-lg px-6 pt-1 text-base'

export default function SluggingRulesPage() {
  return (
    <div className="bg-white text-[#17202A]">
      <section className="bg-[#0B5A3C] text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 md:py-16 lg:grid-cols-2 lg:gap-14">
          <div>
            <h1 className="h-display text-4xl md:text-6xl">Slugging rules and etiquette</h1>
            <p className="mt-5 max-w-lg text-lg">
              Riders and drivers run the slug lines themselves. A few shared customs keep every ride quick, safe and
              friendly.
            </p>
            <a
              href={ETIQUETTE_SIGN.download}
              download="Sluglines-Etiquette.png"
              className={`${BUTTON} mt-6 bg-[#F7D417] text-[#17202A] hover:bg-[#FFE34D]`}
            >
              Download the sign
            </a>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- props from getImageProps; see lib/image-props */}
          <img
            {...optimizedImageProps({
              src: ETIQUETTE_SIGN.src,
              alt: ETIQUETTE_SIGN.alt,
              width: ETIQUETTE_SIGN.width,
              height: ETIQUETTE_SIGN.height,
              sizes: '(min-width: 1024px) 550px, 100vw',
              priority: true,
            })}
            alt={ETIQUETTE_SIGN.alt}
            className="h-auto w-full rounded-md"
          />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h2 className={HEADING}>Not in the car</h2>
        <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-7 lg:gap-5">
          {ETIQUETTE_ICONS.map((icon) => (
            <li key={icon.label} className="flex items-center gap-4 lg:flex-col lg:text-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- props from getImageProps; see lib/image-props */}
              <img
                {...optimizedImageProps({ src: icon.src, alt: '', width: 116, height: 116 })}
                alt=""
                className="h-16 w-16 lg:h-[116px] lg:w-[116px]"
              />
              <span className="h-display text-lg">{icon.label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-[#F2F5F2]">
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <h2 className={HEADING}>Slugging rules</h2>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
            <RuleCard
              title="For riders"
              icon={<Users aria-hidden className="h-9 w-9" />}
              color="bg-[#0B5A3C]"
              photo={{
                src: '/images/design/slug-line-vienna.jpg',
                alt: 'Riders waiting at a Slug Pickup sign as a car pulls up',
                width: 1024,
                height: 768,
              }}
              rules={RIDER_RULES}
            />
            <RuleCard
              title="For drivers"
              icon={<Car aria-hidden className="h-9 w-9" />}
              color="bg-[#2C5282]"
              photo={{
                src: '/images/design/i-395-traffic.jpg',
                alt: 'Heavy traffic on I-395 beside a Seminary Rd exit sign',
                width: 1024,
                height: 450,
              }}
              rules={DRIVER_RULES}
            />
          </div>
        </div>
      </section>

      <section className="bg-[#F7D417]">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-10 md:py-12 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="h-display text-3xl md:text-4xl">Something feels wrong? It is fine to pass.</h2>
            <p className="mt-3 text-2xl">
              <strong>Riders:</strong> wait for the next car.
            </p>
            <p className="mt-1 text-2xl">
              <strong>Drivers:</strong> take the next rider.
            </p>
          </div>
          <Link href="/spots" className={`${BUTTON} shrink-0 bg-[#0B5A3C] text-white hover:bg-[#084530]`}>
            Find a pickup spot
          </Link>
        </div>
      </section>
    </div>
  )
}

interface RuleCardProps {
  title: string
  icon: ReactNode
  color: string
  photo: { src: string; alt: string; width: number; height: number }
  rules: string[]
}

function RuleCard({ title, icon, color, photo, rules }: RuleCardProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-stone-300 bg-white">
      {/* eslint-disable-next-line @next/next/no-img-element -- props from getImageProps; see lib/image-props */}
      <img
        {...optimizedImageProps({ ...photo, sizes: '(min-width: 1024px) 560px, 100vw' })}
        alt={photo.alt}
        className="h-48 w-full object-cover object-[50%_58%] md:h-64"
      />
      <div className={`flex items-center gap-4 px-5 py-3.5 text-white md:px-7 ${color}`}>
        {icon}
        <h3 className="h-display pt-1 text-2xl md:text-3xl">{title}</h3>
      </div>
      <ul className="px-5 py-2 md:px-7 md:pb-5">
        {rules.map((rule) => (
          <li key={rule} className="flex gap-3.5 border-b border-stone-200 py-3 last:border-0">
            <span aria-hidden className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${color}`}>
              <Check className="h-4 w-4" strokeWidth={3} />
            </span>
            {rule}
          </li>
        ))}
      </ul>
    </section>
  )
}
