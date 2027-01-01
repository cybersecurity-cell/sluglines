import PostIndexPage from '@/components/PostIndexPage'

export const metadata = {
  title: 'News - Sluglines',
  description: 'Northern Virginia slugging, HOV, Metro, and commuter news from the Sluglines archive.',
}

export default function NewsPage() {
  return <PostIndexPage topic="news" />
}
