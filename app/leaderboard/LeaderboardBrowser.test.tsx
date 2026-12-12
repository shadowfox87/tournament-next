// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { LeaderboardEntry, LeaderboardPage, PastSeason } from '@utils/types'
import { LeaderboardBrowser } from './LeaderboardBrowser'

vi.mock('next-intl', () => ({ useLocale: () => 'en' }))
vi.mock('@contexts/auth/auth.context', () => ({ useAuth: () => ({ user: { id: 'admin', permissions: ['system.manage'] } }) }))

const entry = (rank: number, name: string): LeaderboardEntry => ({
  rank, id: String(rank), name, handle: null, avatar: null, cosmetics: {}, elo: 2000 - rank, tier: 'Omega', wins: 10, loses: 5, draws: 0,
})
const live = (ladder: 'tcg' | 'genesys', name: string): LeaderboardPage => ({
  ladder,
  format: ladder === 'tcg' ? 'TCG' : 'Genesys',
  season: { id: 3, code: `${ladder}-3`, label: 'Season 3', ordinal: 3 },
  syncedAt: '2026-11-01T10:00:00.000Z',
  entries: [entry(1, name)],
  nextCursor: null,
})
const closed: PastSeason = { code: 'tcg-2', label: '09.2026 ROLAD', ordinal: 2, startsAt: '2026-09-22T00:13:53.322Z', endsAt: '2026-10-19T19:21:19.117Z', standings: 2 }

const pages: Record<string, unknown> = {
  'limit=50': { ladder: 'tcg', format: 'TCG', season: closed, entries: [entry(1, 'Frozen one')], nextCursor: '1' },
  'limit=50&cursor=1': { ladder: 'tcg', format: 'TCG', season: closed, entries: [entry(2, 'Frozen two')], nextCursor: null },
}
const fetchMock = vi.fn((url: string) => {
  const page = pages[url.split('?')[1] ?? '']
  return Promise.resolve(new Response(JSON.stringify(page), { status: page ? 200 : 404 }))
})

beforeEach(() => {
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const board = () => render(<LeaderboardBrowser initial={{ tcg: live('tcg', 'Live one'), genesys: live('genesys', 'Live two') }} past={{ tcg: [closed], genesys: [] }} />)
const season = (value: string) => fireEvent.change(screen.getByRole('combobox', { name: 'Season' }), { target: { value } })

it('reads a closed season from its standings and pages it without the live checks', async () => {
  board()
  expect(screen.getByRole('button', { name: 'Refresh leaderboard' })).toBeTruthy()

  season('tcg-2')
  await screen.findByText('Frozen one')
  expect(fetchMock.mock.calls[0]?.[0]).toMatch(/\/ranked\/seasons\/tcg-2\/standings\?limit=50$/)
  expect(screen.getByText('Final results')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Refresh leaderboard' })).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Show 50 more' }))
  await screen.findByText('Frozen two')
  expect(screen.getByText('Frozen one')).toBeTruthy()
  expect(screen.queryByText('The ladder was re-read')).toBeNull()
})

it('hides the open ladder behind a notice for two hours after the last season closed', () => {
  // The live read is 10:00: a season that opened at 09:00 is still gathering, one from 07:59 is not.
  const opened = (endsAt: string) => render(<LeaderboardBrowser initial={{ tcg: live('tcg', 'Live one'), genesys: live('genesys', 'Live two') }} past={{ tcg: [{ ...closed, endsAt }], genesys: [] }} />)

  opened('2026-11-01T09:00:00.000Z')
  expect(screen.getByText("We're gathering data for Season 3")).toBeTruthy()
  expect(screen.queryByText('Live one')).toBeNull()
  cleanup()

  opened('2026-11-01T07:59:00.000Z')
  expect(screen.getByText('Live one')).toBeTruthy()
})

it("uses the season's own startsAt, even for a ladder's first season with nothing closed before it", () => {
  const started = (startsAt: string) => {
    const page = { ...live('tcg', 'Live one'), season: { ...live('tcg', 'x').season!, startsAt } }
    return render(<LeaderboardBrowser initial={{ tcg: page, genesys: live('genesys', 'Live two') }} past={{ tcg: [], genesys: [] }} />)
  }
  started('2026-11-01T09:00:00.000Z')
  expect(screen.getByText("We're gathering data for Season 3")).toBeTruthy()
  cleanup()

  started('2026-11-01T07:59:00.000Z')
  expect(screen.getByText('Live one')).toBeTruthy()
})

it('keeps the open season and the choice of each ladder without reading them again', async () => {
  board()
  season('tcg-2')
  await screen.findByText('Frozen one')

  fireEvent.click(screen.getByRole('tab', { name: 'Genesys' }))
  expect(screen.getByText('Live two')).toBeTruthy()
  expect(screen.queryByRole('combobox', { name: 'Season' })).toBeNull()

  fireEvent.click(screen.getByRole('tab', { name: 'TCG' }))
  expect(screen.getByText('Frozen one')).toBeTruthy()

  season('')
  expect(screen.getByText('Live one')).toBeTruthy()
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it('marks who climbed or dropped since the day started, and nothing for the rest', () => {
  const moved = (rank: number, name: string, rankChange: number | null) => ({ ...entry(rank, name), rankChange, previousRank: rankChange === null ? null : rank + rankChange })
  const page = { ...live('tcg', 'x'), entries: [moved(1, 'A', 2), moved(2, 'B', 0), moved(3, 'C', null), moved(4, 'D', -1), moved(5, 'E', 3)] }
  render(<LeaderboardBrowser initial={{ tcg: page, genesys: live('genesys', 'Live two') }} past={{ tcg: [], genesys: [] }} />)

  expect(screen.getByRole('img', { name: 'Up 2 places today' })).toBeTruthy()
  expect(screen.getByRole('img', { name: 'Down 1 place today' })).toBeTruthy()
  expect(screen.getByRole('img', { name: 'Up 3 places today' })).toBeTruthy()
  expect(screen.getAllByRole('img', { name: /places? today/ })).toHaveLength(3)
})

it('renders the real ranks when they skip, and keeps paging through a short page until the cursor is null', async () => {
  const saved = { ...pages }
  pages['limit=50'] = { ladder: 'tcg', format: 'TCG', season: closed, entries: [1, 2, 3, 4, 101, 103].map((rank) => entry(rank, `Duelist ${rank}`)), nextCursor: 'a' }
  pages['limit=50&cursor=a'] = { ladder: 'tcg', format: 'TCG', season: closed, entries: [], nextCursor: 'b' }
  pages['limit=50&cursor=b'] = { ladder: 'tcg', format: 'TCG', season: closed, entries: [entry(105, 'Duelist 105')], nextCursor: null }
  try {
    board()
    season('tcg-2')
    await screen.findByText('Duelist 103')
    const ranks = screen.getAllByRole('cell').filter((cell) => cell.className.includes('oh-lb-rank')).map((cell) => cell.textContent)
    expect(ranks).toEqual(['4', '101', '103'])
    expect(screen.getByText('Showing ranks 1–103')).toBeTruthy()

    // An empty page with a cursor isn't the end.
    fireEvent.click(screen.getByRole('button', { name: 'Show 50 more' }))
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    fireEvent.click(await screen.findByRole('button', { name: 'Show 50 more' }))
    await screen.findByText('Duelist 105')
    expect(screen.getByText('End of the ladder')).toBeTruthy()
  } finally {
    for (const key of Object.keys(pages)) delete pages[key]
    Object.assign(pages, saved)
  }
})

/** Answers fetch by URL; `refresh` resolves the admin POST when the test says so. */
const scripted = () => {
  let release: (res: Response) => void = () => {}
  const refresh = new Promise<Response>((resolve) => (release = resolve))
  const calls: { url: string; init?: RequestInit }[] = []
  fetchMock.mockImplementation(((url: string, init?: RequestInit) => {
    calls.push({ url, init })
    if (url.endsWith('/ranked/leaderboard/refresh')) return refresh
    const ladder = /ladder=(tcg|genesys)/.exec(url)?.[1] as 'tcg' | 'genesys'
    return Promise.resolve(new Response(JSON.stringify({ ...live(ladder, `Fresh ${ladder}`), syncedAt: '2026-11-01T10:30:00.000Z' })))
  }) as typeof fetchMock)
  return { calls, release: (body: unknown, status = 200) => release(new Response(JSON.stringify(body), { status })) }
}

it('after a refresh, reloads the ladder on screen even if it changed while the refresh ran', async () => {
  const { calls, release } = scripted()
  board()
  fireEvent.click(screen.getByRole('button', { name: 'Refresh leaderboard' }))
  fireEvent.click(screen.getByRole('tab', { name: 'Genesys' }))
  release({ readAt: '2026-11-01T10:30:00.000Z', tcg: 10, genesys: 5 })

  await screen.findByText('Fresh genesys')
  const read = calls.find(({ url }) => url.includes('ladder=genesys'))
  expect(read?.init?.cache).toBe('reload')

  // The other ladder was dropped too and reads fresh when chosen.
  fireEvent.click(screen.getByRole('tab', { name: 'TCG' }))
  await screen.findByText('Fresh tcg')
  expect(calls.find(({ url }) => url.includes('ladder=tcg'))?.init?.cache).toBe('reload')
  fetchMock.mockRestore()
})

it('says the session ended on a 401 instead of blaming the game server', async () => {
  const { release } = scripted()
  board()
  fireEvent.click(screen.getByRole('button', { name: 'Refresh leaderboard' }))
  release({ error: 'UNAUTHORIZED' }, 401)
  expect(await screen.findByText('Your session ended')).toBeTruthy()
  fetchMock.mockRestore()
})

it('drops a "show more" answer that arrives after a refresh', async () => {
  let releaseMore: (res: Response) => void = () => {}
  let releaseRefresh: (res: Response) => void = () => {}
  fetchMock.mockImplementation(((url: string) => {
    if (url.endsWith('/refresh')) return new Promise<Response>((resolve) => (releaseRefresh = resolve))
    if (url.includes('cursor=1')) return new Promise<Response>((resolve) => (releaseMore = resolve))
    return Promise.resolve(new Response(JSON.stringify({ ...live('tcg', 'Fresh one'), syncedAt: '2026-11-01T10:30:00.000Z' })))
  }) as typeof fetchMock)
  const first = { ...live('tcg', 'Old one'), nextCursor: '1' }
  render(<LeaderboardBrowser initial={{ tcg: first, genesys: live('genesys', 'Live two') }} past={{ tcg: [], genesys: [] }} />)

  fireEvent.click(screen.getByRole('button', { name: 'Show 50 more' }))
  fireEvent.click(screen.getByRole('button', { name: 'Refresh leaderboard' }))
  releaseRefresh(new Response(JSON.stringify({ readAt: '2026-11-01T10:30:00.000Z', tcg: 1, genesys: 1 })))
  await screen.findByText('Fresh one')

  // The old walk's page 2, same `syncedAt` as the old page 1, must not bring the old list back.
  releaseMore(new Response(JSON.stringify({ ...live('tcg', 'x'), entries: [entry(2, 'Old two')], nextCursor: null })))
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(screen.queryByText('Old one')).toBeNull()
  expect(screen.queryByText('Old two')).toBeNull()
  expect(screen.getByText('Fresh one')).toBeTruthy()
  fetchMock.mockRestore()
})
