import { twMerge } from 'tailwind-merge'
import { Avatar, Chip, Icon, MediaCard, WikiText } from '@omega-hub/ds'
import { LocalDay } from '@omega/wiki/local-day'
import type { ArticleSummary, WikiUser } from '@utils/types'
import { topicOf, WIKI_TOPICS } from '@utils/wiki-topics'

export const ARTICLE_DATE: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' }

export const ARTICLE_DATE_TIME: Intl.DateTimeFormatOptions = {
  ...ARTICLE_DATE,
  hour: '2-digit',
  minute: '2-digit',
}

export const COMPACT = new Intl.NumberFormat('en', { notation: 'compact' })

/** What a byline needs of a duelist: a `WikiUser`, or a deck comment's author (no cosmetics). */
export type BylineUser = Pick<WikiUser, 'id' | 'username' | 'avatarUrl'>

/** `username` is `null` for a duelist the wiki has no Discord data for. */
export const userName = (user: BylineUser | null | undefined) => user?.username ?? 'Unknown duelist'

/** Draft or live. A draft is invisible to anyone without `wiki.write`, so the chip explains why it renders. */
export const StatusChip = ({ publishedAt }: { publishedAt: string | null }) =>
  publishedAt ? (
    <Chip tone="neutral">Published</Chip>
  ) : (
    <Chip tone="gold" dot>
      Draft
    </Chip>
  )

export const Byline = ({ user, className }: { user: BylineUser | null; className?: string }) => (
  <span className={twMerge('inline-flex min-w-0 items-center gap-2', className)}>
    <Avatar name={userName(user)} src={user?.avatarUrl} size="sm" />
    <span className="truncate">{userName(user)}</span>
  </span>
)

const CardStat = ({ icon, count, label }: { icon: 'eye' | 'heartOutline' | 'comment'; count: number; label: string }) => (
  <span className="inline-flex items-center gap-1.5">
    <Icon name={icon} />
    {COMPACT.format(count)}
    <span className="sr-only">{label}</span>
  </span>
)

/** The list the index cards sit in. */
export const ARTICLE_LIST = 'grid gap-3'

/**
 * How wide a cover is drawn, for MediaCard's `imageSizes`. A row's picture is taller than its width's 16:9 and crops
 * the sides off, so it needs more than its 132px.
 */
export const COVER_SIZES = {
  row: '(max-width: 680px) 100vw, 320px',
  grid: '(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 400px',
}

/** Who wrote it, when, and its counts: a MediaCard's `meta` row. */
export const ArticleMeta = ({ article }: { article: ArticleSummary }) => (
  <>
    <Avatar name={userName(article.author)} src={article.author.avatarUrl} size="sm" />
    <span className="font-semibold text-ink-dim">{userName(article.author)}</span>
    <span aria-hidden>·</span>
    <LocalDay iso={article.publishedAt ?? article.updatedAt} />
    {/* Absent until the API deploy that adds them: hide rather than show zeros. */}
    {article.views === undefined ? null : (
      <>
        <span aria-hidden>·</span>
        <CardStat icon="eye" count={article.views} label="views" />
        <CardStat icon="heartOutline" count={article.likes ?? 0} label="likes" />
        <CardStat icon="comment" count={article.commentCount ?? 0} label="comments" />
      </>
    )}
  </>
)

type ArticleCardProps = {
  article: ArticleSummary
  /** `row` for one-column lists (index, welcome); `stack` for grids. */
  layout?: 'row' | 'stack'
  size?: 'sm' | 'md' | 'lg'
  ratio?: string
  eager?: boolean
}

/** A wiki post: cover, topic, title, summary, then who and when. A draft says so over its cover. */
export const ArticleCard = ({ article, layout = 'row', size = 'sm', ratio, eager }: ArticleCardProps) => {
  const topic = topicOf(article)
  return (
    <MediaCard
      href={`/wiki/${article.slug}`}
      layout={layout}
      size={size}
      ratio={ratio}
      eager={eager}
      accent="cyan"
      image={article.cover?.src}
      imageSizes={layout === 'row' ? COVER_SIZES.row : COVER_SIZES.grid}
      badge={article.publishedAt ? undefined : <StatusChip publishedAt={null} />}
      eyebrow={topic ? WIKI_TOPICS[topic].label : undefined}
      title={article.title}
      meta={<ArticleMeta article={article} />}
      className="h-full"
    >
      {article.summary || null}
    </MediaCard>
  )
}

/**
 * Article body: React nodes from `renderArticle`, which parsed, classed and sanitized the Markdown.
 * No HTML string reaches the DOM.
 */
export const ArticleBody = ({ html, className }: { html: React.ReactNode; className?: string }) => (
  <WikiText html={html} className={twMerge('max-w-[72ch]', className)} />
)
