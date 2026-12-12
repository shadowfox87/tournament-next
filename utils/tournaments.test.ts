import { describe, expect, it } from 'vitest'
import { TournamentApiError, isRateLimited, isRunning, isStalled } from './tournaments'

describe('tournament state', () => {
  it('treats a stalled live tournament as stuck, not running', () => {
    expect(isRunning({ status: 'live', stalled: false })).toBe(true)
    expect(isRunning({ status: 'live', stalled: true })).toBe(false)
    expect(isStalled({ status: 'live', stalled: true })).toBe(true)
  })

  it('never calls a finished tournament stalled or running', () => {
    expect(isRunning({ status: 'finished', stalled: false })).toBe(false)
    expect(isStalled({ status: 'finished', stalled: false })).toBe(false)
  })

  it('spots a rate-limited answer', () => {
    expect(isRateLimited(new TournamentApiError(429, undefined, undefined, 12))).toBe(true)
    expect(isRateLimited(new TournamentApiError(500))).toBe(false)
    expect(isRateLimited(new Error('nope'))).toBe(false)
  })
})
