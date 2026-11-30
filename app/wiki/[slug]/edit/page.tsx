import { headers } from 'next/headers'
import { notFound, permanentRedirect } from 'next/navigation'
import { Breadcrumbs } from '@omega-hub/ds'
import { Forbidden } from '@omega/wiki/forbidden'
import { Footer } from '@ui/footer'
import { Header } from '@ui/header'
import { can, getArticle } from '@utils/articles'
import { getMeServer } from '@utils/auth'
import { noIndexMetadata } from '@utils/metadata'
import { LegacyEditor } from '../../editor/LegacyEditor'
import { DocEditor } from '../../editor/DocEditor'

type EditRouteProps = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: EditRouteProps) {
  const { slug } = await params
  return noIndexMetadata(`Editing ${slug}`, `/wiki/${slug}/edit`)
}

/** Any editor may edit any article, including one they didn't write (WIKI_API §4.7). */
const EditArticlePage = async ({ params }: EditRouteProps) => {
  const { slug } = await params
  const cookie = (await headers()).get('cookie')

  // No catch on the session: an unreachable API is an error page, not a fake refusal.
  const [me, article] = await Promise.all([getMeServer(cookie), getArticle(slug, cookie)])
  // The permission first: the answer never tells a reader which articles exist.
  if (!can(me, 'wiki.write')) return <Forbidden />
  if (!article) notFound()
  // A former address: edit under the current one, or History and the next save would target the old slug.
  if (article.slug !== slug) permanentRedirect(`/wiki/${article.slug}/edit`)

  return (
    <>
      <Header />
      <main className="flex min-h-dvh flex-col overflow-x-clip bg-space-000 pt-15">
        {article.doc ? (
          // Every save changes `updatedAt`: the editor starts over from what the server now holds.
          <DocEditor key={article.updatedAt} article={{ ...article, doc: article.doc }} />
        ) : (
          // Markdown articles keep the text form, with a way into the block editor.
          <LegacyEditor article={article}>
            <Breadcrumbs items={[{ label: 'Omega Wiki', href: '/wiki' }, { label: article.title, href: `/wiki/${article.slug}` }, { label: 'Edit' }]} />
            <h1 className="mt-3.5 mb-7 text-ink display-1">{article.title}</h1>
          </LegacyEditor>
        )}
      </main>
      <Footer />
    </>
  )
}

export default EditArticlePage
