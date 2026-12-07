// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GTM_SCRIPT_URL } from '@utils/gtm'
import { NITROPAY_SCRIPT_URL } from '@utils/nitro-ads.const'
import { Gtm, isPrivatePage } from './gtm'

let pathname = '/decks'

vi.mock('next/script', () => ({ default: ({ id }: { id: string }) => <script data-testid={id} /> }))
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))

const reload = vi.fn()

const loaded = (src: string) => {
  const script = document.createElement('script')
  script.setAttribute('src', src)
  document.head.append(script)
}

beforeEach(() => {
  pathname = '/decks'
  reload.mockReset()
  vi.stubGlobal('location', { ...window.location, reload })
})

afterEach(() => {
  cleanup()
  document.head.querySelectorAll('script[src]').forEach((s) => s.remove())
  vi.unstubAllGlobals()
})

describe('Gtm', () => {
  it('matches /admin and its pages only', () => {
    expect(isPrivatePage('/admin')).toBe(true)
    expect(isPrivatePage('/admin/api-keys')).toBe(true)
    expect(isPrivatePage('/administrator')).toBe(false)
    expect(isPrivatePage('/decks')).toBe(false)
  })

  it('loads gtm.js on public pages', () => {
    render(<Gtm />)
    expect(screen.queryByTestId('gtm')).not.toBeNull()
  })

  it('leaves gtm.js out of /admin and does not reload a clean page', () => {
    pathname = '/admin/api-keys'
    render(<Gtm />)
    expect(screen.queryByTestId('gtm')).toBeNull()
    expect(reload).not.toHaveBeenCalled()
  })

  it.each([GTM_SCRIPT_URL, NITROPAY_SCRIPT_URL])('reloads when /admin is reached with %s already in the page', (src) => {
    loaded(src)
    const { rerender } = render(<Gtm />)
    expect(reload).not.toHaveBeenCalled()
    pathname = '/admin'
    rerender(<Gtm />)
    expect(reload).toHaveBeenCalledOnce()
  })
})
