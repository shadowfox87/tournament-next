import { headers } from 'next/headers'
import { Breadcrumbs, Button, PageHeader } from '@omega-hub/ds'
import { Forbidden } from '@omega/wiki/forbidden'
import { Footer } from '@ui/footer'
import { Header } from '@ui/header'
import { can } from '@utils/articles'
import { getMeServer } from '@utils/auth'
import { noIndexMetadata } from '@utils/metadata'
import { DocEditor } from '../editor/DocEditor'

export const metadata = noIndexMetadata('New article', '/wiki/new')

/**
 * `wiki.write` only: anyone else, signed out or not, gets the 403 page.
 * The session is not caught: an API failure would land here as `null` and refuse an editor.
 */
const NewArticlePage = async () => {
  const me = await getMeServer((await headers()).get('cookie'))
  if (!can(me, 'wiki.write')) return <Forbidden />

  return (
    <>
      <Header />
      <main className="flex min-h-dvh flex-col overflow-x-clip bg-space-000 pt-15 text-ink-dim">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-gutter pt-6 pb-18">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Omega Wiki', href: '/wiki' }, { label: 'New article' }]} />
          <PageHeader
            flush
            eyebrow="Omega Wiki"
            eyebrowMeta="Editors only"
            title="New article"
            lead="Write it block by block. It stays a private draft until you publish."
            end={
              <Button href="/wiki" variant="ghost">
                Back to the wiki
              </Button>
            }
          />
          {/* One column, so the editor's bar can stick for its whole height. */}
          <div className="min-w-0">
            <DocEditor />
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

export default NewArticlePage
