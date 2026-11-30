// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createArticle, updateArticle, WikiApiError } from '@utils/articles'
import type { Article } from '@utils/types'
import { emptyDoc, type WikiDoc } from '@utils/wiki-doc'
import { DocEditor } from './DocEditor'

const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }
vi.mock('next/navigation', () => ({ useRouter: () => router }))
vi.mock('next-intl', () => ({ useLocale: () => 'en' }))
vi.mock('@contexts/auth/auth.context', () => ({ useAuth: () => ({ user: null }) }))
vi.mock('@utils/articles', async (original) => ({
  ...(await original<typeof import('@utils/articles')>()),
  checkSlug: vi.fn(async () => 'free'),
  createArticle: vi.fn(),
  updateArticle: vi.fn(),
}))

const doc: WikiDoc = { ...emptyDoc(), title: 'Guide', blocks: [{ id: 'b1', type: 'text', md: 'Hello' }] }
const me = { id: '1', username: 'writer', avatarUrl: null, cosmetics: {} }
const article = (over: Partial<Article> = {}) =>
  ({
    id: 1, slug: 'guide', title: 'Guide', summary: '', body: '', author: me, updatedBy: me, doc,
    publishedAt: '2026-11-06T12:00:00Z', createdAt: '2026-11-05T12:00:00Z', updatedAt: '2026-11-20T12:00:00Z', ...over,
  }) as Article & { doc: WikiDoc }

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  vi.mocked(createArticle).mockResolvedValue(article({ publishedAt: null }))
  vi.mocked(updateArticle).mockResolvedValue(article())
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  localStorage.clear()
})

describe('the side panel', () => {
  const state = () => screen.getByRole('complementary', { name: 'Side panel' }).getAttribute('data-state')

  it('starts open beside a new article, and folded beside an existing one', () => {
    const { unmount } = render(<DocEditor />)
    expect(state()).toBe('open')
    unmount()
    render(<DocEditor article={article()} />)
    expect(state()).toBe('closed')
  })
})

describe('a new article', () => {
  it('starts with an opening, a section and its text, all open', () => {
    render(<DocEditor />)
    expect(screen.getAllByRole('button', { name: /^Collapse block/ })).toHaveLength(3)
  })

  it('offers back work an earlier editor kept in this browser, and a second save updates the article the first one made', async () => {
    localStorage.setItem('wiki-draft:new', JSON.stringify({ doc, slug: '', savedAt: 0 }))
    render(<DocEditor />)
    click('Restore')
    click('Save draft')
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/wiki/guide/edit'))
    expect(createArticle).toHaveBeenCalledWith({ doc, slug: 'guide', published: false })

    await waitFor(() => expect((screen.getByRole('button', { name: 'Save draft' }) as HTMLButtonElement).disabled).toBe(false))
    click('Save draft')
    await waitFor(() => expect(updateArticle).toHaveBeenCalledWith('guide', { doc }))
    expect(createArticle).toHaveBeenCalledTimes(1)
  })

  it('names a typed passcode', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => ({ cards: [{ id: 72270339, idSearched: 72270339, name: 'Diabellstar', alternateArts: [] }] }) })),
    )
    render(<DocEditor />)
    fireEvent.click(screen.getByRole('tab', { name: 'Add block' }))
    fireEvent.click(within(screen.getByRole('tabpanel', { name: 'Add block' })).getByRole('button', { name: /^Cards/ }))
    click('+ Card')
    const passcode = screen.getByLabelText('Card 1 passcode')
    fireEvent.change(passcode, { target: { value: '72270339' } })
    fireEvent.blur(passcode)
    await waitFor(() => expect((screen.getByLabelText('Card 1 name') as HTMLInputElement).value).toBe('Diabellstar'))
  })
})

describe('a published article', () => {
  it('says since when it is live, and links to its page', () => {
    render(<DocEditor article={article()} />)
    expect(screen.getByText(/Live since/).textContent).toContain('by writer')
    expect(screen.getByRole('link', { name: /View live/ }).getAttribute('href')).toBe('/wiki/guide')
  })

  it('comes down without sending a doc nobody touched', async () => {
    render(<DocEditor article={article()} />)
    click('Unpublish')
    await waitFor(() => expect(updateArticle).toHaveBeenCalledWith('guide', { published: false }))
  })

  it('comes down with a conversion that was never saved', async () => {
    render(<DocEditor article={article()} converted />)
    click('Unpublish')
    await waitFor(() => expect(updateArticle).toHaveBeenCalledWith('guide', { published: false, doc }))
  })

  it('says why a save failed in words an editor can use, and stays where it is', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(updateArticle).mockRejectedValueOnce(new WikiApiError(401))
    render(<DocEditor article={article()} />)
    click('Save changes')
    expect((await screen.findByRole('alert')).textContent).toContain('Your session expired')
    expect(router.refresh).not.toHaveBeenCalled()
  })
})
