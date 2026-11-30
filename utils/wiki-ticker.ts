import type { ArticleSummary } from './types'
import { META_REPORT_PREFIX } from './wiki-topics'

export type TickerItem = { ladder: 'tcg' | 'genesys'; strong: string; text: string }

const LADDERS = [
  { ladder: 'tcg', label: 'TCG' },
  { ladder: 'genesys', label: 'Genesys' },
] as const

export const tierListSlug = (ladder: 'tcg' | 'genesys') => `yu-gi-oh-${ladder}-tier-list`

/** A weekly summary without the title it opens with, which every card already shows. */
export const weeklyBlurb = (summary: string) => summary.replace(/^The Yu-Gi-Oh! (?:TCG tier list|Genesys tier list|meta report)[^:]*: /, '')

/**
 * The week's headlines, read out of the summaries `scripts/wiki-tier-list.ts` writes: who holds Tier 1, who gained
 * share and how many games it took. A sentence it can't read is left out, so the ticker never shows a stale guess.
 * `articles`: published, newest first.
 */
export const weeklyTicker = (articles: ArticleSummary[]): TickerItem[] => {
  const lists = LADDERS.map(({ ladder }) => ({
    ladder,
    summary: articles.find((article) => article.slug === tierListSlug(ladder))?.summary ?? '',
  }))
  const report = weeklyBlurb(articles.find((article) => article.slug.startsWith(META_REPORT_PREFIX))?.summary ?? '')

  const tiers = lists.flatMap(({ ladder, summary }): TickerItem[] => {
    const match = weeklyBlurb(summary).match(/^(.+?) (holds Tier 1 alone|share Tier 1)\./)
    return match ? [{ ladder, strong: match[1]!, text: match[2]! }] : []
  })
  const gains = LADDERS.flatMap(({ ladder, label }): TickerItem[] => {
    // The Genesys clause follows ", and "; everything before it is the TCG one.
    const match = report.match(new RegExp(`(?:^|, and )((?:(?!, and ).)+?) led ${label} share gains`))
    return match ? [{ ladder, strong: match[1]!, text: 'led the share gains' }] : []
  })
  const games = lists.flatMap(({ ladder, summary }): TickerItem[] => {
    const match = summary.match(/([\d,]+) YGO Omega ladder (?:games|matches)/)
    return match ? [{ ladder, strong: match[1]!, text: 'ladder games ranked for the tier list' }] : []
  })
  return [...tiers, ...gains, ...games]
}
