import { describe, expect, it } from 'vitest'
import type { ArticleSummary } from './types'
import { keepReading } from './wiki-keep-reading'

const article = (slug: string, views: number) => ({ slug, title: slug, summary: '', views, updatedAt: '2026-11-01' }) as ArticleSummary
const current = { slug: 'omega-install-guide', title: 'Install Guide', summary: '' }
const index = [
  article('omega-install-guide', 900),
  article('ygo-omega-faq', 500),
  article('yu-gi-oh-formats', 800),
  article('beginner-s-guide-to-ygo-omega', 10),
]
const slugs = (list: { slug: string }[]) => list.map(({ slug }) => slug)

describe('keepReading', () => {
  it('fills a row with its own topic first, then the most read, never itself', () => {
    expect(slugs(keepReading(current, [], index))).toEqual(['beginner-s-guide-to-ygo-omega', 'yu-gi-oh-formats', 'ygo-omega-faq'])
  })

  it("keeps the editor's picks first, with what the index knows about them", () => {
    const list = keepReading(current, [{ slug: 'ygo-omega-faq', title: 'FAQ', summary: '' }], index)
    expect(slugs(list)).toEqual(['ygo-omega-faq', 'beginner-s-guide-to-ygo-omega', 'yu-gi-oh-formats'])
    expect(list[0]?.views).toBe(500)
  })

  it('shows every pick, even without the index', () => {
    const picks = ['a', 'b', 'c', 'd'].map((slug) => ({ slug, title: slug, summary: '' }))
    expect(slugs(keepReading(current, picks, []))).toEqual(['a', 'b', 'c', 'd'])
  })
})
