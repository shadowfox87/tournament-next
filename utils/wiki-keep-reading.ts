import type { ArticleLink, ArticleSummary } from './types'
import { topicOf } from './wiki-topics'

/** An article to read next. Only the ones the index knows have a cover, a date and views. */
export type NextArticle = ArticleLink & Partial<Pick<ArticleSummary, 'cover' | 'updatedAt' | 'views'>>

const ROW = 3

/**
 * What follows an article: what its editor picked, filled up to a row of three with the most read articles, its own
 * topic's first. `articles` is the public index, so nothing here can be a draft.
 */
export const keepReading = (current: ArticleLink, related: ArticleLink[], articles: ArticleSummary[]): NextArticle[] => {
  const picked: NextArticle[] = related.map((link) => articles.find(({ slug }) => slug === link.slug) ?? link)
  const topic = topicOf(current)
  const taken = new Set([current.slug, ...picked.map(({ slug }) => slug)])
  const rest = articles
    .filter(({ slug }) => !taken.has(slug))
    .sort((a, b) => Number(topicOf(b) === topic) - Number(topicOf(a) === topic) || (b.views ?? 0) - (a.views ?? 0))
  return [...picked, ...rest.slice(0, Math.max(0, ROW - picked.length))]
}
