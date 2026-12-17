import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser, Permission } from '@utils/auth'
import { getArticle, listEditors } from '@utils/articles'
import EditArticlePage from './[slug]/edit/page'
import NewArticlePage from './new/page'
import PanelPage from './panel/page'

let me: Pick<AuthUser, 'id' | 'permissions'> | null = null

vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NOT_FOUND')
  },
  permanentRedirect: () => {
    throw new Error('REDIRECT')
  },
}))
vi.mock('@utils/auth', async (original) => ({ ...(await original<typeof import('@utils/auth')>()), getMeServer: async () => me }))
vi.mock('@utils/articles', async (original) => ({
  ...(await original<typeof import('@utils/articles')>()),
  getArticle: vi.fn(async () => null),
  listEditors: vi.fn(async () => []),
}))
vi.mock('@ui/header', () => ({ Header: () => null }))
vi.mock('@ui/footer', () => ({ Footer: () => null }))
vi.mock('@omega/error', () => ({ Error: ({ errorCode }: { errorCode?: number }) => <p>error {errorCode}</p> }))
vi.mock('@omega/wiki', () => ({ WikiBar: () => null, Callout: () => null, WIKI_PAD: '' }))
vi.mock('./editor/DocEditor', () => ({ DocEditor: () => <p>editor</p> }))
vi.mock('./editor/LegacyEditor', () => ({ LegacyEditor: () => <p>editor</p> }))
vi.mock('./panel/EditorsPanel', () => ({ EditorsPanel: () => <p>panel</p> }))

const as = (...permissions: Permission[]) => {
  me = { id: '1', permissions }
}
const edit = () => EditArticlePage({ params: Promise.resolve({ slug: 'guide' }) })
const pages = { '/wiki/new': () => NewArticlePage(), '/wiki/[slug]/edit': edit, '/wiki/panel': () => PanelPage() }

beforeEach(() => {
  me = null
  vi.clearAllMocks()
})

/**
 * The refusal has to be returned, not thrown. `app/loading.tsx` is on screen by then, and what a thrown `notFound()`
 * or `forbidden()` shows is drawn by the client bundle: when that doesn't load, the loading screen stays forever.
 */
describe.each(Object.entries(pages))('%s', (_, page) => {
  it('answers 403 to someone signed out', async () => {
    expect(renderToStaticMarkup(await page())).toContain('error 403')
  })

  it('answers 403 to an account without the permission', async () => {
    as('analytics.write')
    expect(renderToStaticMarkup(await page())).toContain('error 403')
  })
})

describe('with the permission', () => {
  it('opens the editor and the panel', async () => {
    as('wiki.write')
    expect(renderToStaticMarkup(await NewArticlePage())).toContain('editor')
    expect(renderToStaticMarkup(await PanelPage())).toContain('error 403')
    expect(listEditors).not.toHaveBeenCalled()

    as('user.manage')
    expect(renderToStaticMarkup(await PanelPage())).toContain('panel')
  })

  it('still answers not found for an article that does not exist', async () => {
    as('wiki.write')
    await expect(edit()).rejects.toThrow('NOT_FOUND')
    expect(getArticle).toHaveBeenCalled()
  })
})
