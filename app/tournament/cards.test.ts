import { describe, expect, it } from 'vitest'
import type { DeckCard, TournamentDeck } from '@utils/types'
import type { WikiCard } from '@utils/wiki'
import { joinCards, typesOf, zonesOf } from './cards'

const entry = (id: number, name: string | null, count = 1): DeckCard => ({ id, name, count, extra: false })
const found = (id: number, patch: Partial<WikiCard>) =>
  ({ id, idTcg: null, imageId: id, name: `c${id}`, kind: 'monster', monsterTypes: ['effect'], level: 4, humanReadableCardType: 'Effect Monster', ...patch }) as WikiCard
const deck = (main: DeckCard[], extra: DeckCard[] = []): TournamentDeck => ({ name: null, archetype: null, archetypes: [], main, extra, side: [], code: '' })

describe('joinCards', () => {
  it('adds the type, level and scan to a card, under the name the tournament sent', () => {
    const cards = joinCards([entry(1, 'Sent')], new Map([[1, found(1, { imageId: 9, monsterTypes: ['xyz', 'effect'] })]]))
    expect(cards[1]).toEqual({ name: 'Sent', frame: 'xyz', level: 4, type: 'Effect Monster', scan: 9 })
  })

  it('takes the looked-up name when the tournament has none', () => {
    expect(joinCards([entry(1, null)], new Map([[1, found(1, {})]]))[1]!.name).toBe('c1')
  })

  it('keeps the name of a card the lookup missed, with no frame made up', () => {
    expect(joinCards([entry(1, 'Sent'), entry(2, null)], new Map())).toEqual({ 1: { name: 'Sent', scan: 1 }, 2: { name: '', scan: 2 } })
  })
})

describe('zonesOf', () => {
  it('repeats each passcode by its copies', () => {
    expect(zonesOf(deck([entry(1, 'a', 3), entry(2, 'b')], [entry(3, 'c', 2)]))).toEqual({ main: [1, 1, 1, 2], extra: [3, 3], side: [] })
  })
})

describe('typesOf', () => {
  const cards = joinCards([entry(1, 'a'), entry(2, 'b'), entry(3, 'c')], new Map([[1, found(1, {})]]))

  it('is complete when every card has a frame', () => {
    expect(typesOf(zonesOf(deck([entry(1, 'a', 3)])), cards)).toEqual({ known: true, missing: [] })
  })

  it('names each card without one once, whatever its zone and copies', () => {
    expect(typesOf(zonesOf(deck([entry(1, 'a'), entry(2, 'b', 3)], [entry(7, null)])), cards)).toEqual({ known: true, missing: [2, 7] })
  })

  it('is unknown when no card has one, as when the lookup fails', () => {
    expect(typesOf(zonesOf(deck([entry(2, 'b'), entry(3, 'c')])), cards)).toEqual({ known: false, missing: [2, 3] })
  })
})
