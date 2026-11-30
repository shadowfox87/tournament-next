'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Panel } from '@omega-hub/ds'
import { useAuth } from '@contexts/auth/auth.context'
import { WikiApiError, can, canDelete, deleteArticle, updateArticle } from '@utils/articles'

type ArticleActionsProps = {
  slug: string
  authorId: string
  published: boolean
  /** Above the controls: the article's dates. */
  children?: React.ReactNode
}

/**
 * Editor controls on an article. They are rendered from the viewer's `permissions`, which the
 * server revalidates on every route: hiding a button is courtesy, not security.
 */
export const ArticleActions = ({ slug, authorId, published, children }: ArticleActionsProps) => {
  const { user } = useAuth()
  const router = useRouter()
  const [busy, setBusy] = useState<'publish' | 'delete' | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!can(user, 'wiki.write')) return null

  const togglePublished = async () => {
    setBusy('publish')
    setError(null)
    try {
      await updateArticle(slug, { published: !published })
      router.refresh()
    } catch (cause) {
      console.error(cause)
      setError(cause instanceof WikiApiError && cause.status === 401 ? 'Your session expired. Sign in again.' : "Couldn't save that.")
    } finally {
      setBusy(null)
    }
  }

  const remove = async () => {
    setBusy('delete')
    setError(null)
    try {
      await deleteArticle(slug)
      router.push('/wiki')
      router.refresh()
    } catch (cause) {
      console.error(cause)
      setError(
        cause instanceof WikiApiError && cause.code === 'FORBIDDEN'
          ? 'Editors can only delete their own articles.'
          : "Couldn't delete this article.",
      )
      setBusy(null)
      setConfirming(false)
    }
  }

  return (
    <Panel tone="framed" label="Editing" className="flex flex-col gap-2">
      {children}
      <Button href={`/wiki/${slug}/edit`} variant="secondary" size="mono-md">
        Edit article
      </Button>
      <Button href={`/wiki/${slug}/history`} variant="secondary" size="mono-md">
        History
      </Button>

      <Button variant={published ? 'ghost' : 'primary'} size="mono-md" onClick={togglePublished} disabled={busy !== null}>
        {busy === 'publish' ? 'Saving…' : published ? 'Unpublish' : 'Publish'}
      </Button>

      {canDelete(user, authorId) ? (
        confirming ? (
          <div className="flex gap-2">
            <Button variant="danger" size="mono-md" onClick={remove} disabled={busy !== null} className="flex-1">
              {busy === 'delete' ? 'Deleting…' : 'Confirm delete'}
            </Button>
            <Button variant="ghost" size="mono-md" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button variant="danger-outline" size="mono-md" onClick={() => setConfirming(true)}>
            Delete article
          </Button>
        )
      ) : null}

      <p aria-live="polite" className="text-crimson-lift signal-sm empty:hidden">
        {error ?? (confirming ? 'This also deletes every revision.' : '')}
      </p>
    </Panel>
  )
}
