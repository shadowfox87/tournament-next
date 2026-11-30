/** The site's APIs in the shape the design system's editor asks for. Browser only. */
import type { WikiDeckRef, WikiLookupOption } from '@omega-hub/ds'
import { deleteArticle, listArticles, restoreRevision, uploadWikiAsset } from '@utils/articles'
import { API_URL } from '@utils/auth'
import { cardsByIds, searchCardArts } from '@utils/cards'
import { CARD_ART_URL } from '@utils/const'
import type { Meta } from '@utils/statistics'
import { WIKI_CREDITS, type WikiAsset } from '@utils/wiki-doc'
import { statisticsDeckOf } from '@utils/wiki-statistics-deck'
import { failure } from '../ArticleForm'

/** The editor shows a rejection's `message`, which the API writes for developers: swap in copy an editor can act on. */
export const readable = <T>(work: Promise<T>): Promise<T> =>
  work.catch((cause) => {
    console.error(cause)
    throw new Error(failure(cause))
  })

/** A passcode of an alternate artwork resolves to its card. */
export const searchCards = async (text: string): Promise<WikiLookupOption[]> =>
  (await searchCardArts(text, 8)).map(({ id, name }) => ({ key: id, label: name, meta: id, image: CARD_ART_URL(id) }))

/** One row per artwork, so an alternate art is one click. */
export const searchCardArt = async (text: string): Promise<WikiLookupOption[]> =>
  (await searchCardArts(text, 8)).flatMap(({ name, arts }) => arts.map((art) => ({ key: art, label: name, meta: art, image: CARD_ART_URL(art) })))

/** Fills a card's empty name from its passcode. */
export const cardName = async (passcode: number): Promise<string | undefined> => (await cardsByIds([passcode])).get(passcode)?.name

const articleSearch = (status?: 'published') => async (text: string): Promise<WikiLookupOption[]> => {
  const { articles } = await listArticles({ search: text.slice(0, 100), limit: 8, status })
  return articles.map(({ slug, title, publishedAt }) => ({ key: slug, label: title, meta: publishedAt ? `/wiki/${slug}` : 'Draft' }))
}

/** Drafts included, and marked: they are valid hub and related targets (WIKI_API §4.6). */
export const searchArticles = articleSearch()
/** For previews: readers can't see a draft's. */
export const searchPublishedArticles = articleSearch('published')

const fold = (value: string) => value.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** The whole ladder comes in one answer, so each is read once. A failed read is forgotten, and the next search retries. */
const metas = new Map<WikiDeckRef['ladder'], Promise<Meta>>()
const loadMeta = (ladder: WikiDeckRef['ladder']) => {
  const loaded = metas.get(ladder)
  if (loaded) return loaded
  const loading = fetch(`${API_URL}/statistics/meta?ladder=${ladder}&band=all`).then(async (res) => {
    if (!res.ok) throw new Error(`GET /statistics/meta failed with ${res.status}`)
    return (await res.json()) as Meta
  })
  metas.set(ladder, loading)
  loading.catch(() => metas.delete(ladder))
  return loading
}

/** Archetypes and deck builds of one ladder, each with every package's cover. */
export const searchDecks = async (text: string, ladder: WikiDeckRef['ladder']): Promise<WikiLookupOption[]> => {
  const meta = await loadMeta(ladder)
  return meta.decks
    .filter((deck) => deck.key && (fold(deck.name ?? '').includes(fold(text)) || deck.key === text))
    .map((deck) => statisticsDeckOf(deck, meta, ladder))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 30)
    .map(({ key, name, faces }) => ({ key, label: name, meta: key.endsWith('*') ? 'Archetype family' : 'Deck build', faces }))
}

/** Uploads start on the Duelists Unite credit. */
export const uploadAsset = (file: File): Promise<WikiAsset> =>
  readable(uploadWikiAsset(file, file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '))).then((asset) => ({
    ...asset,
    credit: asset.credit || WIKI_CREDITS[0],
  }))

export const restoreArticle = (slug: string, id: string) => readable(restoreRevision(slug, id))
export const removeArticle = (slug: string) => readable(deleteArticle(slug))

export const fetchVideoTitle = async (videoId: string): Promise<string | undefined> => {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}`)
    return res.ok ? ((await res.json()) as { title?: string }).title : undefined
  } catch {
    return undefined
  }
}
