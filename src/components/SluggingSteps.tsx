import { optimizedImageProps } from '@/lib/image-props'

const STEPS = [
  {
    src: '/images/design/stafford-lot-sign.jpg',
    alt: 'A green Pentagon - NOVA sign in a Stafford commuter lot',
    title: 'Line up at the sign',
    text: 'Riders wait at a known spot, first come, first served.',
  },
  {
    src: '/images/design/driver-calling-destination.jpg',
    alt: 'A driver beside a car, calling a destination to riders',
    title: 'The driver calls the destination',
    text: 'Drivers hold up a sign or call out where they are headed.',
  },
  {
    src: '/images/design/carpool-ride.jpg',
    alt: 'A driver and two riders in a car',
    title: 'Ride the express lanes together',
    text: 'Three people in the car meets the HOV-3 rule. Nobody pays anybody.',
  },
]

/** The old home page's three round photographs, with what each step is. */
export default function SluggingSteps() {
  return (
    <section className="bg-[#F2F5F2]">
      <div className="mx-auto max-w-6xl px-4 py-14 md:py-20">
        <h2 className="h-display mb-8 text-3xl text-[#17202A] md:text-4xl">How slugging works</h2>
        <ol className="grid grid-cols-1 gap-10 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.src} className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- props from getImageProps; see lib/image-props */}
              <img
                {...optimizedImageProps({ src: step.src, alt: step.alt, width: 280, height: 280 })}
                alt={step.alt}
                className="mx-auto aspect-square w-[250px] rounded-full object-cover lg:w-[280px]"
              />
              <h3 className="h-display mt-5 text-xl text-[#17202A]">{step.title}</h3>
              <p className="mx-auto mt-2 max-w-80 text-slate-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
