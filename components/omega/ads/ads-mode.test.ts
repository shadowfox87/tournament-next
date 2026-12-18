import { describe, expect, it } from 'vitest'
import type { AuthUser } from '@utils/auth'
import { adsLayout, adsMode, promoLayout, promoVisible } from './ads-mode'

const base: Omit<AuthUser, 'isVip'> = {
  id: '1',
  status: 'ACTIVE',
  role: 'USER',
  permissions: [],
  profile: { username: null, avatarUrl: null },
  createdAt: '2026-10-20T00:00:00.000Z',
  cosmetics: {},
}
const anon = null
const free: AuthUser = { ...base, isVip: false }
const vip: AuthUser = { ...base, isVip: true }
/** An /auth/me from before the server knew `isVip`. */
const legacy = base as unknown as AuthUser

describe('ad-free Hub', () => {
  it.each(['/', '/tournament/1455', '/wiki', '/profile/123', '/deck-builder', '/calculator'])('reserves no slots on %s', path => {
    for (const user of [undefined, anon, free, vip, legacy]) {
      expect(adsMode(user, path)).toBe('none')
      expect(adsLayout(user, path)).toBe('none')
      expect(promoLayout(user)).toBe(false)
      expect(promoVisible(user)).toBe(false)
    }
  })
})
