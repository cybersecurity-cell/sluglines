import PostIndexPage, { postIndexYearMetadata, postIndexYearParams } from '@/components/PostIndexPage'

interface NewsYearPageProps {
  params: Promise<{ year: string }>
}

/** Every year with an article is built once; any other address is a 404. */
export const dynamicParams = false

export function generateStaticParams() {
  return postIndexYearParams('news')
}

export async function generateMetadata({ params }: NewsYearPageProps) {
  return postIndexYearMetadata('news', (await params).year)
}

export default async function NewsYearPage({ params }: NewsYearPageProps) {
  return <PostIndexPage topic="news" year={(await params).year} />
}
