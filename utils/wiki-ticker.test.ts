import { describe, expect, it } from 'vitest'
import type { ArticleSummary } from './types'
import genesys from '../docs/wiki-pages/yu-gi-oh-genesys-tier-list.json'
import report from '../docs/wiki-pages/yu-gi-oh-meta-report-november-6-2026.json'
import tcg from '../docs/wiki-pages/yu-gi-oh-tcg-tier-list.json'
import { weeklyBlurb, weeklyTicker } from './wiki-ticker'

const article = (slug: string, summary: string) => ({ slug, summary }) as ArticleSummary
const published = [report, tcg, genesys].map(({ slug, doc }) => article(slug, doc.summary))

describe('weeklyTicker', () => {
  it('reads the headlines from the summaries the weekly script writes', () => {
    expect(weeklyTicker(published)).toEqual([
      { ladder: 'tcg', strong: 'Angelechy', text: 'holds Tier 1 alone' },
      { ladder: 'genesys', strong: 'Kewl Tune / Synchron', text: 'holds Tier 1 alone' },
      { ladder: 'tcg', strong: 'Power Patron / Ars Magna', text: 'led the share gains' },
      { ladder: 'genesys', strong: 'Angelechy', text: 'led the share gains' },
      { ladder: 'tcg', strong: '123,146', text: 'ladder games ranked for the tier list' },
      { ladder: 'genesys', strong: '31,085', text: 'ladder games ranked for the tier list' },
    ])
  })

  it('reads a shared Tier 1, and skips a ladder where nothing gained', () => {
    const items = weeklyTicker([
      article('yu-gi-oh-meta-report-x', 'The Yu-Gi-Oh! meta report for May 1, 2027: no covered TCG family gained share, and Maliss led Genesys share gains. What moved.'),
      article('yu-gi-oh-tcg-tier-list', 'The Yu-Gi-Oh! TCG tier list, updated May 1, 2027: Maliss and Branded share Tier 1. Ranked soon.'),
    ])
    expect(items).toEqual([
      { ladder: 'tcg', strong: 'Maliss and Branded', text: 'share Tier 1' },
      { ladder: 'genesys', strong: 'Maliss', text: 'led the share gains' },
    ])
  })

  it('shows nothing it cannot read', () => {
    expect(weeklyTicker([])).toEqual([])
    expect(weeklyTicker([article('yu-gi-oh-tcg-tier-list', 'A hand-written summary.')])).toEqual([])
  })
})

it('drops the opening every weekly summary repeats, and nothing else', () => {
  expect(weeklyBlurb(tcg.doc.summary)).toBe('Angelechy holds Tier 1 alone. Ranked from 123,146 YGO Omega ladder games.')
  expect(weeklyBlurb('Note: keep this.')).toBe('Note: keep this.')
})
