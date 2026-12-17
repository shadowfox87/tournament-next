import { describe, expect, it } from 'vitest'
import { knownName, playerName } from './player'

const id = '215223028244545536'

describe('playerName', () => {
  it('uses the name when there is one', () => {
    expect(playerName({ id, name: ' Serphy ', handle: '@serphy98' })).toBe('Serphy')
  })

  it('falls back to the handle when an older API sent a blank name (tournament 1404)', () => {
    expect(playerName({ id, name: '', handle: '@drewwww' })).toBe('drewwww')
    expect(playerName({ id, name: null, handle: '@drewwww' })).toBe('drewwww')
  })

  it('shows the ID for a duelist the game has no Discord data for', () => {
    expect(knownName({ name: null, handle: null })).toBeNull()
    expect(playerName({ id, name: null, handle: null })).toBe('ID 2152…5536')
  })

  it('uses the fallback only with no player at all', () => {
    expect(playerName(undefined, 'Unknown')).toBe('Unknown')
  })
})
