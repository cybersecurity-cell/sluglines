import PostIndexPage from '@/components/PostIndexPage'

export const metadata = {
  title: 'Blog - Sluglines',
  description: 'Sluglines archive posts, commuter updates, and community announcements.',
}

export default function BlogPage() {
  return <PostIndexPage topic="blog" />
}
