import { describe, expect, it } from 'vitest'
import { duelistLabel, idLabel, shortId } from './duelist'

describe('duelist names', () => {
  it('shortens a snowflake for display', () => {
    expect(shortId('215223028244545536')).toBe('2152…5536')
    expect(idLabel('42')).toBe('ID 42')
  })

  it('shows the name, else the ID, else the fallback', () => {
    expect(duelistLabel(' drewwww ', '215223028244545536')).toBe('drewwww')
    expect(duelistLabel('', '215223028244545536')).toBe('ID 2152…5536')
    expect(duelistLabel(null, '215223028244545536')).toBe('ID 2152…5536')
    expect(duelistLabel(null, null)).toBe('Unknown duelist')
  })
})
