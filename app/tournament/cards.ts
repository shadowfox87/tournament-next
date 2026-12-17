import type { DeckCardData, DeckZones } from '@omega-hub/ds'
import { frameOf, imageOf } from '@utils/deck/model'
import type { DeckCard, TournamentDeck } from '@utils/types'
import type { WikiCard } from '@utils/wiki'

/** A card as the design system's `Decklist` reads it. No `frame`: `/cards` didn't have it. */
type TournamentCard = Pick<DeckCardData, 'name' | 'frame' | 'level' | 'type'> & {
  /** The passcode its scan is under. */
  scan: number
}

export type Cards = Record<number, TournamentCard>

/** Names from the tournament; types, levels and scans joined from `/cards`, since the tournament API sends none. */
export const joinCards = (entries: Pick<DeckCard, 'id' | 'name'>[], found: ReadonlyMap<number, WikiCard>): Cards =>
  Object.fromEntries(
    entries.map(({ id, name }) => {
      const card = found.get(id)
      return [
        id,
        card
          ? { name: name ?? card.name, frame: frameOf(card), level: card.level ?? undefined, type: card.humanReadableCardType, scan: imageOf(id, card) }
          : { name: name ?? '', scan: id },
      ]
    }),
  )

const expand = (cards: DeckCard[]) => cards.flatMap((card) => Array<number>(card.count).fill(card.id))

/** A deck's passcodes by zone, one per copy. */
export const zonesOf = (deck: TournamentDeck) => ({ main: expand(deck.main), extra: expand(deck.extra), side: expand(deck.side) }) satisfies DeckZones

/** What a deck's types allow: `known` unless no card has one (the lookup failed), and the passcodes without one. */
export type DeckTypes = { known: boolean; missing: number[] }

/**
 * `Decklist` reads a card without a frame as an Effect Monster. `/cards` lacks a few passcodes players use, so a
 * deck can miss one or two types: the list says which. With none at all, nothing it says about types would be true.
 */
export const typesOf = ({ main, extra, side }: DeckZones, cards: Cards): DeckTypes => {
  const ids = [...new Set([...main, ...extra, ...side])]
  const missing = ids.filter((id) => !cards[id]?.frame)
  return { known: missing.length < ids.length, missing }
}
