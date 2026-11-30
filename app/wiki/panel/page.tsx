import { headers } from 'next/headers'
import { twMerge } from 'tailwind-merge'
import { PageHeader } from '@omega-hub/ds'
import { Forbidden } from '@omega/wiki/forbidden'
import { Callout, WIKI_PAD, WikiBar } from '@omega/wiki'
import { Footer } from '@ui/footer'
import { Header } from '@ui/header'
import { can, listEditors } from '@utils/articles'
import { getMeServer } from '@utils/auth'
import { noIndexMetadata } from '@utils/metadata'
import { EditorsPanel } from './EditorsPanel'

export const metadata = noIndexMetadata('Editors panel', '/wiki/panel')

/**
 * `user.manage` only — admins. Everyone else gets the 403 page.
 * Neither call is caught: a failed session read must not refuse an admin, and a failed
 * list must not render an empty panel that looks like nobody can write.
 */
const PanelPage = async () => {
  const cookie = (await headers()).get('cookie')
  const me = await getMeServer(cookie)
  if (!can(me, 'user.manage')) return <Forbidden />

  const editors = await listEditors(cookie)

  return (
    <>
      <Header />
      <main className="flex min-h-dvh flex-col overflow-x-clip bg-space-000 pt-16">
        <WikiBar section="Panel" placeholder="Search cards by name or part of one" link={{ label: 'All articles', to: '/wiki' }} />

        <div className={WIKI_PAD}>
          <PageHeader
            eyebrow="Administration"
            title="Who can write"
            lead="Editors write and publish any article, and delete only their own. Admins can delete any."
            className="border-b-0"
          />
        </div>

        <div className={twMerge('border-t border-line py-[clamp(28px,4vw,48px)]', WIKI_PAD)}>
          <EditorsPanel initial={editors}>
            <Callout>
              Nobody becomes an admin here. Admins are seeded in the database, and no route in this panel touches an
              account that already is one.
            </Callout>
          </EditorsPanel>
        </div>
      </main>
      <Footer />
    </>
  )
}

export default PanelPage
