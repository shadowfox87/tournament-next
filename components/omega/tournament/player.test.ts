import { describe, expect, it } from 'vitest'
import { knownName, playerName } from './player'

describe('playerName', () => {
  it('uses the name when there is one', () => {
    expect(playerName({ name: ' Serphy ', handle: '@serphy98' })).toBe('Serphy')
  })

  it('falls back to the handle when the game stored a blank name (tournament 1404)', () => {
    expect(playerName({ name: '', handle: '@drewwww' })).toBe('drewwww')
    expect(playerName({ name: null, handle: '@drewwww' })).toBe('drewwww')
  })

  it('is unknown only with neither', () => {
    expect(knownName({ name: '  ', handle: null })).toBeNull()
    expect(playerName({ name: null, handle: '' }, 'Unknown')).toBe('Unknown')
    expect(playerName(undefined, 'Unknown')).toBe('Unknown')
  })
})
