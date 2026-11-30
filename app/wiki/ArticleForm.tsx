'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Field, TextArea, TextInput } from '@omega-hub/ds'
import { WikiApiError, createArticle, updateArticle } from '@utils/articles'
import type { Article, ArticlePatch } from '@utils/types'

/** The server's own limits (WIKI_API §4.6), checked here only to fail fast with a readable message. */
const TITLE_MAX = 120
const BODY_MAX = 100_000

/** The server rejects raw HTML instead of stripping it, so the writer learns it isn't allowed. */
const RAW_HTML = /<[a-zA-Z/!]/

/** `message` is written for developers, so every failure maps to copy an editor can act on. */
export const failure = (error: unknown) => {
  if (!(error instanceof WikiApiError)) return "Couldn't reach the wiki. Try again."
  if (error.status === 409) return 'That address is already taken. Choose a different one.'
  if (error.status === 401) return 'Your session expired. Sign in again.'
  if (error.status === 403) return "Your account can't do that."
  if (error.status === 422) return 'Moderation rejected that image (or has not approved it yet).'
  if (error.status === 503) return "Image uploads aren't available on this server."
  // Doc validation names the path, e.g. `doc.blocks[3].md must not contain raw HTML`.
  if (error.status === 400) {
    return error.message.startsWith('Wiki API failed')
      ? 'The server rejected this. Raw HTML is not allowed, and every link must be a full http(s) address.'
      : `The server rejected this: ${error.message}`
  }
  return "Couldn't save the article."
}

type ArticleFormProps = {
  /** Absent on create. */
  article?: Article
}

/** Write and edit. Publication lives with the article's own controls, except on the first save. */
export const ArticleForm = ({ article }: ArticleFormProps) => {
  const router = useRouter()
  const [title, setTitle] = useState(article?.title ?? '')
  const [slug, setSlug] = useState(article?.slug ?? '')
  const [body, setBody] = useState(article?.body ?? '')
  const [status, setStatus] = useState<'idle' | 'saving'>('idle')
  const [error, setError] = useState<string | null>(null)

  const local = () => {
    if (!title.trim()) return 'Give the article a title.'
    if (title.trim().length > TITLE_MAX) return `Keep the title under ${TITLE_MAX} characters.`
    if (!body.trim()) return 'The article has no body yet.'
    if (body.length > BODY_MAX) return `The body is over ${BODY_MAX.toLocaleString('en-US')} characters.`
    if (RAW_HTML.test(body)) return 'Raw HTML is not allowed in the body. Use Markdown.'
    return null
  }

  const save = async (published?: boolean) => {
    const problem = local()
    if (problem) return setError(problem)

    setStatus('saving')
    setError(null)
    try {
      if (article) {
        // Only changed keys: an absent key leaves the column alone, and a new title never moves the URL.
        const patch: ArticlePatch = {}
        if (title !== article.title) patch.title = title.trim()
        if (body !== article.body) patch.body = body
        if (slug !== article.slug) patch.slug = slug.trim()
        if (!Object.keys(patch).length) return router.push(`/wiki/${article.slug}`)

        const saved = await updateArticle(article.slug, patch)
        router.push(`/wiki/${saved.slug}`)
      } else {
        const saved = await createArticle({
          title: title.trim(),
          body,
          slug: slug.trim() || undefined,
          published,
        })
        router.push(`/wiki/${saved.slug}`)
      }
      router.refresh()
    } catch (cause) {
      console.error(cause)
      setError(failure(cause))
      setStatus('idle')
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void save(false)
      }}
      className="flex max-w-[80ch] flex-col gap-5"
    >
      <Field label="Title" meta={`${title.trim().length}/${TITLE_MAX}`}>
        <TextInput value={title} onChange={(event) => setTitle(event.target.value)} maxLength={TITLE_MAX} required />
      </Field>

      <Field
        label="Address"
        hint={`/wiki/${slug.trim() || '…'} · lowercase words joined by hyphens.${article ? ' Changing this breaks every existing link to the article.' : ''}`}
      >
        <TextInput
          mono
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          maxLength={80}
          placeholder={article ? undefined : 'derived from the title'}
        />
      </Field>

      <Field
        label="Body (Markdown)"
        meta={`${body.length.toLocaleString('en-US')}/${BODY_MAX.toLocaleString('en-US')}`}
        hint="No raw HTML, and links must be full http(s) addresses."
      >
        <TextArea mono value={body} onChange={(event) => setBody(event.target.value)} rows={22} required />
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={status === 'saving'}>
          {status === 'saving' ? 'Saving…' : article ? 'Save changes' : 'Save draft'}
        </Button>

        {article ? null : (
          <Button variant="secondary" size="sm" onClick={() => void save(true)} disabled={status === 'saving'}>
            Save and publish
          </Button>
        )}

        <Button href={article ? `/wiki/${article.slug}` : '/wiki'} variant="ghost" size="sm">
          Cancel
        </Button>
      </div>

      <p aria-live="polite" role={error ? 'alert' : undefined} className="text-crimson-lift body-sm empty:hidden">
        {error ?? ''}
      </p>
    </form>
  )
}
