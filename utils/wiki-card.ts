/** What a card's wiki page adds to the card itself: its text in parts, its ranked usage, the articles that name it. */
import { getLatestArticles } from './articles'
import { API_URL } from './auth'
import { cardsByIds } from './cards'
import { frameOf, type CardFrame } from './deck/model'
import { log } from './log'
import { getCard, getDeck, type CardAnswer, type Scope } from './statistics'
import type { ArticleSummary } from './types'
import type { WikiBlock } from './wiki-doc'

/** `null` when `work` fails or takes longer than `ms`. A cached read still finishes behind it, for the next visitor. */
export const within = <T>(work: Promise<T>, ms: number): Promise<T | null> => {
  let timer: ReturnType<typeof setTimeout>
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms)
  })
  return Promise.race([work.catch(() => null), late]).finally(() => clearTimeout(timer))
}

export type CardTextPart = { type: 'text'; text: string } | { type: 'list'; items: string[] }

/** A printed text as paragraphs and bullet lists: a run of `●` lines is one list. */
export const cardTextParts = (description: string): CardTextPart[] => {
  const parts: CardTextPart[] = []
  for (const raw of description.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const item = line.match(/^[●•]\s*(.+)$/)?.[1]
    const last = parts.at(-1)
    if (!item) parts.push({ type: 'text', text: line })
    else if (last?.type === 'list') last.items.push(item)
    else parts.push({ type: 'list', items: [item] })
  }
  return parts
}

export type LadderUsage = { scope: Scope; answer: CardAnswer }
export type PlayedWith = { deck: string; cards: { id: number; name: string; frame: CardFrame }[] }
export type CardUsage = { ladders: LadderUsage[]; with: PlayedWith | null }

/** The aggregate band can be empty for a card that has games: every rating then, as on its statistics page. */
const ladderUsage = async (id: number, ladder: Scope['ladder']): Promise<LadderUsage | null> => {
  for (const band of ['aggregate', 'all']) {
    const scope: Scope = { ladder, window: 'season', band }
    const result = await getCard(id, scope)
    if (result.ok && result.data.all.lists > 0) return { scope, answer: result.data }
  }
  return null
}

/** The deck with the most lists of this card, and the cards most of that deck's lists also run. */
const playedWith = async (id: number, { scope, answer }: LadderUsage): Promise<PlayedWith | null> => {
  const decks = answer.byDeck.filter(({ key, name }) => key && !key.endsWith('*') && name)
  const deck = decks.toSorted((a, b) => b.lists * b.inclusion - a.lists * a.inclusion)[0]
  if (!deck?.name) return null
  const result = await getDeck(deck.key, scope)
  if (!result.ok) return null
  const top = result.data.cards
    .filter(({ card }) => card !== id)
    .toSorted((a, b) => b.inclusion - a.inclusion)
    .slice(0, 3)
    .map(({ card }) => card)
  const known = await cardsByIds(top)
  const cards = top.flatMap((passcode) => {
    const card = known.get(passcode)
    return card ? [{ id: passcode, name: card.name, frame: frameOf(card) }] : []
  })
  return cards.length ? { deck: deck.name, cards } : null
}

/** `null` for a card no ranked list ran this season. */
export const cardUsage = async (id: number): Promise<CardUsage | null> => {
  const ladders = (await Promise.all([ladderUsage(id, 'tcg'), ladderUsage(id, 'genesys')])).filter((usage) => usage !== null)
  const main = ladders.toSorted((a, b) => b.answer.all.lists - a.answer.all.lists)[0]
  return main ? { ladders, with: await playedWith(id, main).catch(() => null) } : null
}

/** Every card a doc names: its Cards blocks, `[card:ID]` tags and links to a card's page. */
export const cardsInBlocks = (blocks: WikiBlock[]): Set<number> => {
  const ids = new Set(blocks.flatMap((block) => (block.type === 'cards' ? block.cards.map(({ id }) => id) : [])))
  for (const [, tag, link] of JSON.stringify(blocks).matchAll(/\[card:(\d+)\]|\/wiki\/card\/(\d+)/g)) ids.add(Number(tag ?? link))
  return ids
}

const MENTIONS_TTL = 3_600_000
let mentions: { at: number; index: Promise<Map<number, ArticleSummary[]>> } | null = null

/** Published articles only: the reads are anonymous. Four at a time, so building it never floods the API. */
const readMentions = async () => {
  const index = new Map<number, ArticleSummary[]>()
  const queue = await getLatestArticles(100)
  // Nothing listed is an API that didn't answer, not a wiki without articles: throw, so it isn't kept.
  if (!queue.length) throw new Error('The wiki index is empty')
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let article = queue.shift(); article; article = queue.shift()) {
        try {
          const res = await fetch(`${API_URL}/wiki/${encodeURIComponent(article.slug)}`, { credentials: 'omit', next: { revalidate: 3600 } })
          if (!res.ok) continue
          const { doc } = (await res.json()) as { doc?: { blocks: WikiBlock[] } | null }
          for (const id of cardsInBlocks(doc?.blocks ?? [])) index.set(id, [...(index.get(id) ?? []), article])
        } catch (error) {
          log('error', 'API_ERROR', { call: 'GET /wiki/:slug', slug: article.slug, page: 'card mentions', err: error })
        }
      }
    }),
  )
  return index
}

/** The articles that name any of these passcodes, newest first. One index per server process, rebuilt hourly: card pages share it. */
export const articlesNaming = async (ids: number[]): Promise<ArticleSummary[]> => {
  if (!mentions || Date.now() - mentions.at > MENTIONS_TTL) {
    const entry = { at: Date.now(), index: readMentions() }
    mentions = entry
    entry.index.catch(() => {
      if (mentions === entry) mentions = null
    })
  }
  const index = await mentions.index
  return [...new Set(ids.flatMap((id) => index.get(id) ?? []))]
}
