import { describe, expect, it } from 'vitest'
import type { TournamentSummary } from '@utils/types'
import { appendPage, mergeFresh, type LoadedList } from './list'

const row = (id: number, banlist = 'TCG', status: TournamentSummary['status'] = 'finished') => ({ id, banlist, status }) as TournamentSummary
const list = (banlist: string, ids: number[], nextCursor: string | null = null): LoadedList => ({ banlist, tournaments: ids.map((id) => row(id)), nextCursor })
const ids = ({ tournaments }: LoadedList) => tournaments.map(({ id }) => id)

describe('mergeFresh', () => {
  it('puts new rows first and keeps the ones loaded before, with their cursor', () => {
    const merged = mergeFresh(list('', [4, 3, 2, 1], '1'), { tournaments: [row(5), row(4)], nextCursor: '4' })
    expect([ids(merged), merged.nextCursor]).toEqual([[5, 4, 3, 2, 1], '1'])
  })

  it('takes the fresh copy of a row: a live tournament that ended', () => {
    const before = { ...list('', []), tournaments: [row(4, 'TCG', 'live')] }
    expect(mergeFresh(before, { tournaments: [row(4)], nextCursor: null }).tournaments[0]!.status).toBe('finished')
  })

  it('adds only the rows of the banlist on screen', () => {
    expect(ids(mergeFresh(list('TCG', [3]), { tournaments: [row(5, 'Edison'), row(4)], nextCursor: null }))).toEqual([4, 3])
  })

  it('takes the cursor too when the first read had failed', () => {
    expect(mergeFresh(list('', []), { tournaments: [row(2)], nextCursor: '2' }).nextCursor).toBe('2')
  })
})

describe('appendPage', () => {
  it('adds older rows once and moves the cursor', () => {
    const next = appendPage(list('', [3, 2], '2'), { tournaments: [row(2), row(1)], nextCursor: null })
    expect([ids(next), next.nextCursor]).toEqual([[3, 2, 1], null])
  })
})
