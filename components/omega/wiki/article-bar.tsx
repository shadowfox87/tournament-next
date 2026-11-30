'use client'

import { useEffect, useState } from 'react'
import { twMerge } from 'tailwind-merge'
import { Button, Icon } from '@omega-hub/ds'
import { useAuth } from '@contexts/auth/auth.context'
import { countView, likeArticle, socialError, unlikeArticle } from '@utils/articles'
import { setReturnTo } from '@utils/return-to'
import type { ArticleSocial } from '@utils/types'
import { COMPACT } from './article'
import { ShareButtons } from './share-buttons'

type ArticleBarProps = {
  slug: string
  /** The canonical address: what a share points at. */
  url: string
  title: string
  /** `null`: the social API didn't answer; counts and the like hide, sharing stays. */
  social: ArticleSocial | null
}

const STAT = 'inline-flex items-center gap-1.5 text-ink-dim data'

const commentCount = (social: ArticleSocial) =>
  social.comments.reduce((total, thread) => total + (thread.deleted ? 0 : 1) + thread.replies.length, 0)

/** The end of the article: the like, the comment count, then share. It also counts the view. */
export const ArticleBar = ({ slug, url, title, social }: ArticleBarProps) => {
  const { user } = useAuth()
  const [like, setLike] = useState({ likes: social?.likes ?? 0, liked: social?.liked ?? false })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Counted once a day per reader by the API; a dev double-mount is deduplicated there too.
  useEffect(() => {
    countView(slug)
  }, [slug])

  const toggleLike = async () => {
    const before = like
    setPending(true)
    setError(null)
    try {
      setLike(await (before.liked ? unlikeArticle(slug) : likeArticle(slug)))
    } catch (cause) {
      console.error(cause)
      setLike(before)
      setError(socialError(cause))
    } finally {
      setPending(false)
    }
  }

  const likeLabel = (
    <>
      <Icon name={like.liked ? 'heart' : 'heartOutline'} className={twMerge(like.liked && 'text-crimson-lift')} />
      <span className="data">{COMPACT.format(like.likes)}</span>
    </>
  )

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
      {social ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {user === null ? (
            <Button
              href="/login"
              onClick={() => setReturnTo(location.pathname)}
              aria-label={`Sign in to like this article (${like.likes} likes)`}
              variant="secondary"
              size="sm"
            >
              {likeLabel}
            </Button>
          ) : (
            <Button
              onClick={toggleLike}
              disabled={pending || user === undefined}
              aria-pressed={like.liked}
              aria-label={`Like this article (${like.likes} likes)`}
              variant="secondary"
              size="sm"
            >
              {likeLabel}
            </Button>
          )}

          <a href="#comments" className={twMerge(STAT, 'hover:text-cyan')}>
            <Icon name="comment" />
            {commentCount(social)}
            <span className="sr-only">{commentCount(social) === 1 ? 'comment' : 'comments'}</span>
          </a>
        </div>
      ) : null}

      <ShareButtons url={url} title={title} />

      {/* Never display:none: a live region that appears with its text isn't announced. */}
      <p aria-live="polite" className="basis-full text-crimson-lift signal-sm empty:hidden">
        {error}
      </p>
    </div>
  )
}
