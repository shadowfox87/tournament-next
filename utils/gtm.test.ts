// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { consentFromTcf, setTrackingContext, track } from './gtm'

/** GTM's data model, roughly: objects merge in order, a pushed function runs with `reset()` as `this`. */
const model = (): Record<string, unknown> => {
  let state: Record<string, unknown> = {}
  for (const entry of window.dataLayer ?? []) {
    if (typeof entry === 'function') entry.call({ reset: () => (state = {}) })
    else state = { ...state, ...(entry as object) }
  }
  return state
}

describe('track', () => {
  it('drops event params after the event but keeps the reader context', () => {
    window.dataLayer = []
    setTrackingContext({ user_id: '42', user_tier: 'vip', login_status: 'signed_in' })
    track('deck_save', { deck_new: true })
    expect(model()).toEqual({ user_id: '42', user_tier: 'vip', login_status: 'signed_in' })
  })
})

describe('consentFromTcf', () => {
  it('waits while the CMP dialog is open', () => {
    expect(consentFromTcf({ gdprApplies: true, eventStatus: 'cmpuishown' })).toBeNull()
  })

  it('grants everything where GDPR does not apply', () => {
    expect(consentFromTcf({ gdprApplies: false, eventStatus: 'tcloaded' })).toEqual({
      ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted',
    })
  })

  it('maps TCF purposes to Consent Mode', () => {
    const consents = { 1: true, 3: false, 4: true, 7: true }
    expect(consentFromTcf({ gdprApplies: true, eventStatus: 'useractioncomplete', purpose: { consents } })).toEqual({
      ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied',
    })
  })

  it('denies everything when storage is refused', () => {
    expect(consentFromTcf({ gdprApplies: true, eventStatus: 'useractioncomplete', purpose: { consents: {} } })).toEqual({
      ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    })
  })
})
