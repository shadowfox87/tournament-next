// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it } from 'vitest'
import type { TournamentSummary } from '@utils/types'
import messages from '../../messages/en.json'
import { Timeline } from '../tournaments/Timeline'

afterEach(cleanup)

const summary = (over: Partial<TournamentSummary>): TournamentSummary => ({
  id: 1421,
  status: 'live',
  stalled: false,
  banlist: 'TCG 2026.10',
  format: 'TCG',
  rounds: 5,
  players: 16,
  startedAt: '2026-12-12T09:00:00Z',
  endedAt: null,
  cardPool: { releasedFrom: null, releasedUntil: null },
  settings: { mode: 'match', masterRule: 5, region: 0, timer: 180, draw: false, startingHand: 5, noShuffle: false, isPublic: true, startingLp: 8000, duelRule: 5, allowBeta: false, unknownHighBits: '0' },
  extraRules: { raw: '0', bits: [] },
  winner: null,
  ...over,
})

const timeline = (row: TournamentSummary) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      <Timeline tournaments={[row]} now="2026-12-12T17:00:00Z" busy={false} />
    </NextIntlClientProvider>,
  )

describe('a stalled tournament in the list', () => {
  it('reads as not completed, never as live', () => {
    timeline(summary({ stalled: true }))
    expect(screen.getByText('Not completed')).toBeTruthy()
    expect(screen.queryByText('Live')).toBeNull()
    expect(document.querySelector('[data-live]')).toBeNull()
  })

  it('still shows a running one as live', () => {
    timeline(summary({ stalled: false }))
    expect(screen.getByText('Live')).toBeTruthy()
    expect(document.querySelector('[data-live]')).not.toBeNull()
  })
})

describe('a stalled block on the timeline', () => {
  it('takes the narrowest slot instead of stretching to now', () => {
    timeline(summary({ stalled: true }))
    const item = document.querySelector<HTMLElement>('.ot-tl-item')!
    // 2.7 h of 24 (SLOT_HOURS): a running one from 09:00 to 17:00 would be 8 h wide.
    expect(item.style.getPropertyValue('--width')).toBe(`${(2.7 / 24) * 100}%`)
    expect(item.style.getPropertyValue('--ran')).toBe('0%')
  })
})
