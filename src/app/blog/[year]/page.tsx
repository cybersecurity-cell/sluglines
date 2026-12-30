import PostIndexPage, { postIndexYearMetadata, postIndexYearParams } from '@/components/PostIndexPage'

interface BlogYearPageProps {
  params: Promise<{ year: string }>
}

/** Every year with an article is built once; any other address is a 404. */
export const dynamicParams = false

export function generateStaticParams() {
  return postIndexYearParams('blog')
}

export async function generateMetadata({ params }: BlogYearPageProps) {
  return postIndexYearMetadata('blog', (await params).year)
}

export default async function BlogYearPage({ params }: BlogYearPageProps) {
  return <PostIndexPage topic="blog" year={(await params).year} />
}
