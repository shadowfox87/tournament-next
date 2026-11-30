import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { TournamentMatch, TournamentRound } from '@utils/types'
import { RoundMark, resultIn } from './helpers'

const round = (outcome: TournamentMatch['outcome']): TournamentRound => ({
  number: 1,
  startedAt: '2026-11-30T12:00:00Z',
  bye: 'c',
  matches: [{ room: 1, player1: 'a', player2: 'b', outcome, score: { player1: 0, player2: 0 }, games: [], first: null, endedAt: null }],
})
const labels = { bye: 'Bye', live: 'Live', unplayed: 'Unplayed', none: 'Not paired' }

describe('resultIn', () => {
  it('reads a result from the duelist’s side', () => {
    expect([resultIn(round('player1'), 'a', false), resultIn(round('player1'), 'b', false)]).toEqual(['W', 'L'])
    expect(resultIn(round('draw'), 'a', false)).toBe('D')
    expect([resultIn(round('draw'), 'c', false), resultIn(round('draw'), 'z', false)]).toEqual(['BYE', 'none'])
  })

  it('has an unplayed match in progress only while the tournament runs', () => {
    expect(resultIn(round('unplayed'), 'a', true)).toBe('pending')
    expect(resultIn(round('unplayed'), 'a', false)).toBe('unplayed')
  })
})

describe('RoundMark', () => {
  it('never says Live on a finished tournament', () => {
    const html = renderToStaticMarkup(<RoundMark result={resultIn(round('unplayed'), 'a', false)} labels={labels} />)
    expect(html).toContain('Unplayed')
    expect(html).not.toMatch(/Live|animate-blink/)
  })
})
