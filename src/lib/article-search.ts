/**
 * The article search rule — Docs/DECISIONS.md D-138.
 *
 * Runs in the browser, so this file must never import the 6.4 MB archive.
 * `article-index.ts` is the half that reads it, at build time.
 */

export interface ArticleEntry {
  path: string
  title: string
  date: string
  summary: string
}

/** The words of each article, by path. */
export type ArticleTexts = Record<string, string>

export interface ArticleMatch {
  article: ArticleEntry
  /** The words around the match when the title and summary do not show it. */
  excerpt: string
}

/** Lower case, with straight quotes, so “L’Enfant” is found by "l'enfant". Keeps the length. */
function fold(value: string) {
  return value.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
}

export function searchWords(query: string): string[] {
  return fold(query).split(/\s+/).filter(Boolean)
}

/** Articles that hold every word, title matches first; otherwise in the order given. */
export function searchArticles(articles: ArticleEntry[], texts: ArticleTexts, query: string): ArticleMatch[] {
  const words = searchWords(query)
  if (words.length === 0) return articles.map((article) => ({ article, excerpt: article.summary }))

  const inTitle: ArticleMatch[] = []
  const elsewhere: ArticleMatch[] = []

  for (const article of articles) {
    const title = fold(article.title)
    const shown = `${title} ${fold(article.summary)}`
    const text = texts[article.path] ?? ''
    const foldedText = fold(text)
    if (!words.every((word) => shown.includes(word) || foldedText.includes(word))) continue

    const hidden = words.find((word) => !shown.includes(word))
    const match = { article, excerpt: hidden ? excerptAround(text, foldedText.indexOf(hidden)) : article.summary }
    if (words.every((word) => title.includes(word))) inTitle.push(match)
    else elsewhere.push(match)
  }

  return [...inTitle, ...elsewhere]
}

function excerptAround(text: string, at: number) {
  const start = Math.max(0, at - 70)
  const end = Math.min(text.length, at + 130)
  // Cut at spaces, so no word is shown in half.
  const from = start === 0 ? 0 : text.indexOf(' ', start) + 1
  const to = end === text.length ? end : Math.max(text.lastIndexOf(' ', end), at)
  return `${from > 0 ? '…' : ''}${text.slice(Math.min(from, at), to).trim()}${to < text.length ? '…' : ''}`
}
