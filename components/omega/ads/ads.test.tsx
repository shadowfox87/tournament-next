// @vitest-environment happy-dom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@utils/auth'
import { createNitroPlacement } from '@utils/nitro-ads'
import { Ads } from './ads'

const auth: { user: AuthUser | null | undefined } = { user: undefined }
let pathname = '/decks'

vi.mock('next/script', () => ({ default: ({ id }: { id: string }) => <script data-testid={id} /> }))
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))
vi.mock('@contexts/auth/auth.context', () => ({ useAuth: () => auth }))
vi.mock('@utils/nitro-ads', () => ({
  createNitroPlacement: vi.fn(async () => ({})),
  removeNitroPlacement: vi.fn(),
  removeNitroHost: vi.fn(),
}))

const base: Omit<AuthUser, 'isVip'> = {
  id: '1',
  status: 'ACTIVE',
  role: 'USER',
  permissions: [],
  profile: { username: null, avatarUrl: null },
  createdAt: '2026-10-20T00:00:00.000Z',
  cosmetics: {},
}
const free: AuthUser = { ...base, isVip: false }
const vip: AuthUser = { ...base, isVip: true }
const show = async (user: AuthUser | null | undefined, path: string) => {
  auth.user = user
  pathname = path
  const view = render(<Ads />)
  await act(() => vi.runAllTimersAsync())
  return view
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.useRealTimers()
})

describe('Ads', () => {
  it('renders nothing while auth is loading', async () => {
    const { container } = await show(undefined, '/decks')
    expect(container.innerHTML).toBe('')
    expect(createNitroPlacement).not.toHaveBeenCalled()
  })

  it('renders nothing for a VIP', async () => {
    const { container } = await show(vip, '/decks')
    expect(container.innerHTML).toBe('')
    expect(createNitroPlacement).not.toHaveBeenCalled()
  })

  it.each([null, free])('leaves the loader and all placements off for non-VIPs', async user => {
    const { container } = await show(user, '/tournament/1455')
    expect(container.innerHTML).toBe('')
    expect(createNitroPlacement).not.toHaveBeenCalled()
  })
})
