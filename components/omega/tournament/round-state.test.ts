import { describe, expect, it } from 'vitest'
import type { TournamentMatch, TournamentRound } from '@utils/types'
import { roundState } from './round-state'

const round = (number: number, ...outcomes: TournamentMatch['outcome'][]) =>
  ({ number, matches: outcomes.map((outcome, room) => ({ room, outcome })) }) as unknown as TournamentRound

describe('roundState', () => {
  it('is pairing before the first round', () => {
    expect(roundState([], 3)).toEqual({ current: undefined, paired: 0, final: false, pending: [], phase: 'pairing' })
  })

  it('is playing while the current round has a match left, and says which', () => {
    const state = roundState([round(1, 'player1'), round(2, 'draw', 'unplayed')], 3)
    expect([state.current?.number, state.phase, state.pending.map((match) => match.room)]).toEqual([2, 'playing', [1]])
  })

  it('waits for a pairing only when another round follows', () => {
    expect(roundState([round(1, 'player1'), round(2, 'player2')], 3).phase).toBe('waiting')
    expect(roundState([round(1, 'player1'), round(2, 'draw'), round(3, 'player2')], 3).phase).toBe('ending')
  })

  it('counts rounds, because the game can skip a number: #1352 played 1, 3 and 4 of 3', () => {
    expect(roundState([round(1, 'player1'), round(3, 'player1')], 3)).toMatchObject({ phase: 'waiting', final: false })
    expect(roundState([round(1, 'player1'), round(3, 'player1'), round(4, 'unplayed')], 3)).toMatchObject({ phase: 'playing', final: true })
  })

  it('counts paired rounds even when their numbers skip', () => {
    const round = (number: number) => ({ number, startedAt: '2026-11-30T12:00:00Z', bye: null, matches: [] })
    const state = roundState([round(1), round(2), round(4)], 4)
    expect([state.current?.number, state.paired, state.final, state.phase]).toEqual([4, 3, false, 'waiting'])
  })
})
