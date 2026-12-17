import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cardsByIds } from './cards'
import { getCard, getDeck } from './statistics'
import type { WikiBlock } from './wiki-doc'
import { articlesNaming, cardsInBlocks, cardTextParts, cardUsage, within } from './wiki-card'

vi.mock('./statistics', () => ({ getCard: vi.fn(), getDeck: vi.fn() }))
vi.mock('./cards', () => ({ cardsByIds: vi.fn() }))
const listed = vi.hoisted(() => ({ articles: [] as { slug: string }[] }))
vi.mock('./articles', () => ({ getLatestArticles: async () => [...listed.articles] }))

const missing = { ok: false, status: 404 } as never
const usage = (lists: number, byDeck: object[] = []) => ({ ok: true, data: { all: { lists }, byDeck } }) as never

beforeEach(() => {
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

describe('cardTextParts', () => {
  it('keeps paragraphs apart and makes one list of a run of bullets', () => {
    expect(cardTextParts('Negate it.\r\n● Add a card.\n● Summon.\n\nOnce per turn.')).toEqual([
      { type: 'text', text: 'Negate it.' },
      { type: 'list', items: ['Add a card.', 'Summon.'] },
      { type: 'text', text: 'Once per turn.' },
    ])
  })
})

describe('within', () => {
  it('gives up on slow or failed work', async () => {
    expect(await within(Promise.resolve(1), 50)).toBe(1)
    expect(await within(new Promise(() => {}), 5)).toBeNull()
    expect(await within(Promise.reject(new Error('down')), 50)).toBeNull()
  })
})

describe('cardUsage', () => {
  it('falls back to every rating, then names the cards beside it in the deck that runs it most', async () => {
    vi.mocked(getCard).mockImplementation(async (_, { ladder, band }) =>
      ladder === 'tcg' && band === 'all'
        ? usage(100, [
            { key: '1*', name: 'A family', lists: 900, inclusion: 1 },
            { key: '1', name: 'Small', lists: 10, inclusion: 1 },
            { key: '2', name: 'Main', lists: 80, inclusion: 0.9 },
          ])
        : missing,
    )
    vi.mocked(getDeck).mockResolvedValue({
      ok: true,
      data: { cards: [{ card: 7, inclusion: 1 }, { card: 8, inclusion: 0.5 }, { card: 9, inclusion: 0.8 }] },
    } as never)
    vi.mocked(cardsByIds).mockResolvedValue(new Map([8, 9].map((id) => [id, { name: `Card ${id}`, kind: 'spell', monsterTypes: [] }])) as never)

    const result = await cardUsage(7)
    expect(result?.ladders.map(({ scope }) => [scope.ladder, scope.band])).toEqual([['tcg', 'all']])
    expect(getDeck).toHaveBeenCalledWith('2', expect.objectContaining({ ladder: 'tcg', band: 'all' }))
    expect(result?.with).toEqual({
      deck: 'Main',
      cards: [{ id: 9, name: 'Card 9', frame: 'spell' }, { id: 8, name: 'Card 8', frame: 'spell' }],
    })
  })

  it('is nothing for a card without ranked lists', async () => {
    vi.mocked(getCard).mockResolvedValue(missing)
    expect(await cardUsage(7)).toBeNull()
  })
})

describe('mentions', () => {
  it('reads Cards blocks, tags and links, and no longer passcode that starts the same', () => {
    const blocks = [
      { id: 'a', type: 'cards', cards: [{ id: 1, name: 'One' }] },
      { id: 'b', type: 'text', md: '[card:22] and [it](/wiki/card/333)' },
    ] as WikiBlock[]
    expect([...cardsInBlocks(blocks)]).toEqual([1, 22, 333])
  })

  it('does not keep an index the API never answered, and shares one it did', async () => {
    const fetched = vi.fn(async () => ({ ok: true, json: async () => ({ doc: { blocks: [{ id: 'a', type: 'text', md: '[card:5]' }] } }) }))
    vi.stubGlobal('fetch', fetched)
    await expect(articlesNaming([5])).rejects.toThrow()

    listed.articles = [{ slug: 'guide' }]
    expect((await articlesNaming([5, 6])).map(({ slug }) => slug)).toEqual(['guide'])
    expect(await articlesNaming([6])).toEqual([])
    expect(fetched).toHaveBeenCalledTimes(1)
  })
})
