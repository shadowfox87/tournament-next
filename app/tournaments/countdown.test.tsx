// @vitest-environment happy-dom
import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Countdown } from './Countdown'
import { START_RETRY_MS, START_WINDOW_MS, useStartRefresh } from './use-start-refresh'

const refresh = vi.fn()
const router = { refresh }
vi.mock('next/navigation', () => ({ useRouter: () => router }))
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }))

const NOW = Date.parse('2026-11-30T12:00:00.600Z')
const iso = (ms: number) => new Date(ms).toISOString()

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  refresh.mockClear()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Countdown', () => {
  it('reports the start once, at the start or after it, never before', () => {
    const to = Date.parse('2026-11-30T12:00:04Z')
    const at: number[] = []
    render(<Countdown to={iso(to)} now={iso(NOW)} color="red" onStart={() => at.push(Date.now())} />)
    act(() => void vi.advanceTimersByTime(60_000))
    expect(at).toHaveLength(1)
    expect(at[0]).toBeGreaterThanOrEqual(to)
    expect(screen.getByText('startingNow')).toBeTruthy()
  })
})

describe('useStartRefresh', () => {
  it('reads the page at the start and keeps trying until the window closes', () => {
    const { result } = renderHook(() => useStartRefresh(false))
    act(() => void vi.advanceTimersByTime(START_WINDOW_MS))
    expect(refresh).not.toHaveBeenCalled()

    act(() => result.current())
    expect(refresh).toHaveBeenCalledTimes(1)
    act(() => void vi.advanceTimersByTime(START_RETRY_MS * 2))
    expect(refresh).toHaveBeenCalledTimes(3)

    act(() => void vi.advanceTimersByTime(START_WINDOW_MS))
    const total = refresh.mock.calls.length
    act(() => void vi.advanceTimersByTime(START_WINDOW_MS))
    expect(refresh).toHaveBeenCalledTimes(total)
  })

  it('stops once the tournament is live', () => {
    const { result, rerender } = renderHook(({ live }) => useStartRefresh(live), { initialProps: { live: false } })
    act(() => result.current())
    rerender({ live: true })
    act(() => void vi.advanceTimersByTime(START_WINDOW_MS))
    expect(refresh).toHaveBeenCalledTimes(1)
  })
})
