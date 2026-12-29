import { articleTexts } from '@/lib/article-index'

export const dynamic = 'force-static'

export function GET() {
  return Response.json(articleTexts())
}
