'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { WikiEditor, type WikiEditorProps } from '@omega-hub/ds'
import { useAuth } from '@contexts/auth/auth.context'
import { LocalTime } from '@omega/profile/local-time'
import { ArticleView } from '@omega/wiki/article-view'
import { canDelete, checkSlug, createArticle, getRevisions, updateArticle } from '@utils/articles'
import { CARD_ART_URL } from '@utils/const'
import type { Article, DocArticlePatch } from '@utils/types'
import { emptyBlock, emptyDoc, renderDocHtml, validateDoc, type DocHtml, type WikiDoc } from '@utils/wiki-doc'
import { isAllowedSrc } from '@utils/wiki-src'
import {
  cardName,
  fetchVideoTitle,
  readable,
  removeArticle,
  restoreArticle,
  searchArticles,
  searchCardArt,
  searchCards,
  searchDecks,
  searchPublishedArticles,
  uploadAsset,
} from './hooks'

type SaveRequest = Parameters<NonNullable<WikiEditorProps['onSave']>>[0]

/** The fixed site header, in px: the editor's bar sticks under it. */
const HEADER = 60

/** Where a new article starts: an opening, a section and its text. */
const STARTER: WikiDoc = { ...emptyDoc(), blocks: [emptyBlock('text', 'b1'), emptyBlock('heading', 'b2'), emptyBlock('text', 'b3')] }

/** The published page's own component. Its Markdown renders in the browser, so it waits for it. */
const Preview = ({ doc, slug }: { doc: WikiDoc; slug: string }) => {
  const [html, setHtml] = useState<DocHtml | null>(null)

  useEffect(() => {
    let current = true
    renderDocHtml(doc)
      .catch((cause): DocHtml => {
        // The design system's own Markdown takes over.
        console.error(cause)
        return {}
      })
      .then((rendered) => {
        if (current) setHtml(rendered)
      })
    return () => {
      current = false
    }
  }, [doc])

  return html ? (
    <ArticleView doc={doc} slug={slug} html={html} />
  ) : (
    <p role="status" className="p-6 text-ink-muted body-sm">
      Rendering the preview…
    </p>
  )
}

const DATE: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }
const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' }

/** Who answers for the article and when it last changed. */
const LastSaved = ({ article }: { article: Article }) => (
  <p className="px-6 py-2.5 text-ink-muted caption">
    {article.publishedAt ? (
      <>
        Live since <LocalTime iso={article.publishedAt} options={DATE} /> ·{' '}
      </>
    ) : null}
    last saved{article.updatedBy?.username ? ` by ${article.updatedBy.username}` : ''}, <LocalTime iso={article.updatedAt} options={TIME} /> · by{' '}
    {article.author.username ?? 'unknown'}
  </p>
)

type DocEditorProps = {
  /** Absent on create. On edit, an article that already has a `doc`. */
  article?: Article & { doc: WikiDoc }
  /** The doc was just converted from Markdown: unsaved from the first render. */
  converted?: boolean
}

/**
 * The design system's editor with the wiki's API behind it and the published page's own component as its preview.
 * What blocks a save (`validateDoc`) and the SEO advice are the editor's; the server has the last word (WIKI_API.md §5).
 */
export const DocEditor = ({ article, converted }: DocEditorProps) => {
  const router = useRouter()
  const { user } = useAuth()
  // What the server holds. Refs: a second save can start before the page that follows the first one is here, and must
  // update the new article instead of creating another.
  const address = useRef(article?.slug)
  const stored = useRef(converted ? undefined : article?.doc)

  const send = ({ doc, slug, mode, redirect }: SaveRequest & { doc: WikiDoc }) => {
    if (!address.current) return createArticle({ doc, slug, published: mode === 'publish' })
    if (mode === 'unpublish') {
      // Taking a page down never waits for its draft to be valid, and an untouched doc leaves no revision.
      const changed = JSON.stringify(doc) !== JSON.stringify(stored.current)
      return updateArticle(address.current, { published: false, ...(changed && !validateDoc(doc).length ? { doc } : {}) })
    }
    const patch: DocArticlePatch = { doc }
    if (slug !== address.current) Object.assign(patch, { slug, redirect })
    if (mode === 'publish') patch.published = true
    return updateArticle(address.current, patch)
  }

  const save = async (request: SaveRequest) => {
    // The editor hands the doc back in its looser types; it writes these same shapes.
    const doc = request.doc as WikiDoc
    const before = address.current
    const saved = await readable(send({ ...request, doc }))
    address.current = saved.slug
    stored.current = doc
    if (request.mode === 'publish') router.push(`/wiki/${saved.slug}`)
    else if (saved.slug !== before) router.replace(`/wiki/${saved.slug}/edit`)
    router.refresh()
  }

  const hub = article?.links?.hub
  const crumbs = [
    { label: 'Omega Wiki', href: '/wiki' },
    ...(hub ? [{ label: hub.title, href: `/wiki/${hub.slug}` }] : []),
    ...(article ? [{ label: article.title }] : [{ label: 'My articles', href: user ? `/wiki?author=${user.id}` : '/wiki' }, { label: 'New' }]),
  ]

  return (
    <>
      {article ? <LastSaved article={article} /> : null}
      <WikiEditor
        article={
          article && {
            ...article,
            updatedBy: article.updatedBy ?? undefined,
            children: article.links?.children.length,
            links: { hub: hub ?? undefined, related: article.links?.related },
          }
        }
        initialDoc={STARTER}
        converted={converted}
        crumbs={crumbs}
        // A new article's page has its own h1 above the editor.
        headingLevel={article ? 1 : 2}
        stickyTop={HEADER}
        // A new article starts beside its SEO checks; an existing one puts the text first.
        defaultPanelOpen={!article}
        liveHref={(slug) => `/wiki/${slug}`}
        storageKey={`wiki-draft:${article?.slug ?? 'new'}`}
        isAllowedSrc={isAllowedSrc}
        renderPreview={(doc, slug) => <Preview doc={doc as WikiDoc} slug={slug} />}
        onSave={save}
        checkSlug={(slug) => checkSlug(slug)}
        searchCards={searchCards}
        searchCardArt={searchCardArt}
        cardImage={CARD_ART_URL}
        cardName={cardName}
        searchDecks={searchDecks}
        searchArticles={searchArticles}
        searchPublishedArticles={searchPublishedArticles}
        fetchVideoTitle={fetchVideoTitle}
        onUpload={uploadAsset}
        getRevisions={(slug) => getRevisions(slug)}
        revisionHref={(slug, id) => `/wiki/${slug}/history?rev=${id}`}
        restoreRevision={restoreArticle}
        onRestored={() => router.refresh()}
        canDelete={!!article && canDelete(user, article.author.id)}
        deleteArticle={removeArticle}
        onDeleted={() => {
          router.push('/wiki')
          router.refresh()
        }}
      />
    </>
  )
}
