import { afterEach, describe, expect, it, vi } from 'vitest'
import { listArticles, uploadWikiAsset, WikiApiError } from '@utils/articles'
import { searchArticles, searchCardArt, searchDecks, searchPublishedArticles, uploadAsset } from './hooks'

vi.mock('@utils/articles', async (original) => ({
  ...(await original<typeof import('@utils/articles')>()),
  listArticles: vi.fn(async () => ({ articles: [{ slug: 'sample-guide', title: 'Sample guide', publishedAt: null }], nextCursor: null })),
  uploadWikiAsset: vi.fn(async () => ({ id: 'shot', src: '/shot.png', width: 10, height: 10, alt: 'shot' })),
}))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('editor hooks', () => {
  it('finds drafts for hubs and related articles, and marks them; previews only find published articles', async () => {
    expect(await searchArticles('sample')).toEqual([{ key: 'sample-guide', label: 'Sample guide', meta: 'Draft' }])
    expect(listArticles).toHaveBeenLastCalledWith({ search: 'sample', limit: 8, status: undefined })
    await searchPublishedArticles('sample')
    expect(listArticles).toHaveBeenLastCalledWith({ search: 'sample', limit: 8, status: 'published' })
  })

  it('finds a hybrid deck with every cover, and reads a ladder again after a failure', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })))
    await expect(searchDecks('striker', 'tcg')).rejects.toThrow()

    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ decks: [
      { key: '115', name: 'Sky Striker', face: 1 },
      { key: '482', name: 'Angelechy', face: 2 },
      { key: '115>482', name: 'Sky Striker / Angelechy', face: 1 },
    ] }) })))
    expect(await searchDecks('Striker /', 'tcg')).toEqual([{ key: '115>482', label: 'Sky Striker / Angelechy', meta: 'Deck build', faces: [1, 2] }])
  })

  it('offers every artwork of a card', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ cards: [{ id: 10, name: 'Raye', alternateArts: [11] }] }) })))
    expect((await searchCardArt('raye')).map(({ key }) => key)).toEqual([10, 11])
  })

  it('credits an upload, and says why one failed in words an editor can use', async () => {
    const file = new File(['x'], 'my-shot.png')
    expect((await uploadAsset(file)).credit).toBe('Duelists Unite')
    expect(uploadWikiAsset).toHaveBeenCalledWith(file, 'my shot')

    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(uploadWikiAsset).mockRejectedValueOnce(new WikiApiError(422))
    await expect(uploadAsset(file)).rejects.toThrow('Moderation rejected that image')
  })
})
