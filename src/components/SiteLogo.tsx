/** The www.sluglines.com wordmark, redrawn from the etiquette sign. Its white letters need a dark ground. */
export default function SiteLogo({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- an SVG, which the image optimizer does not serve
  return <img src="/images/sluglines-logo.svg" alt="www.sluglines.com home" width={478} height={117} className={className} />
}
