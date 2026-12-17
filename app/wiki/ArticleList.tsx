'use client'

import { Fragment, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, CharacterEmpty, Chip, FilterChip, Icon, MediaCard, RailHead, Select, type CharacterKey } from '@omega-hub/ds'
import { AdBanner } from '@omega/ads/ad-banner'
import { COMPACT, COVER_SIZES, StatusChip } from '@omega/wiki/article'
import { LocalDay } from '@omega/wiki/local-day'
import { listAllArticles, type ArticleQuery } from '@utils/articles'
import type { ArticleIndex, ArticleSummary } from '@utils/types'
import { weeklyBlurb } from '@utils/wiki-ticker'
import { topicOf, WIKI_TOPICS } from '@utils/wiki-topics'
import { adAfter } from './ad-breaks'
import { TOPIC_LOOK } from './topic-look'

/** What the collapsed list shows. On a phone `wiki.css` cuts it to five. */
const SHORT = 9
const SHORT_PHONE = 5

/** For Next's link, which the chip renders: a filter changes the list without moving the page. */
const STAY = { scroll: false }

export type ListOption = {
  label: string
  to: string
  on: boolean
  count?: number
}

type ArticleListProps = {
  first: ArticleIndex
  /** The filters the server used, replayed when the rest of the list loads. */
  query: ArticleQuery
  /** Copy for the empty state, which differs between a search, "my articles" and an empty wiki. */
  empty: { host: CharacterKey; mood: string; title: string; note: string; line?: string; clear?: boolean }
  num: string
  heading: string
  /** Matching count when known; filtered API pages do not expose their total. */
  total?: number
  topics: ListOption[]
  sorts: ListOption[]
  /** The article with the most views, which its card says. */
  mostRead?: string
  /** The Filters form, and whether an active filter keeps it open. */
  filters: React.ReactNode
  filtersOpen: boolean
  /** A line under the toolbar: what an editor needs to know about the list. */
  note?: React.ReactNode
  aside: React.ReactNode
}

const IndexCard = ({ article, mostRead, eager }: { article: ArticleSummary; mostRead: boolean; eager: boolean }) => {
  const topic = topicOf(article)
  return (
    <MediaCard
      href={`/wiki/${article.slug}`}
      image={article.cover?.src}
      imageSizes={COVER_SIZES.grid}
      eager={eager}
      size="sm"
      titleAs="h3"
      accent={topic ? TOPIC_LOOK[topic].accent : 'cyan'}
      badge={!article.publishedAt ? <StatusChip publishedAt={null} /> : mostRead ? <Chip tone="gold" solid>Most read</Chip> : undefined}
      eyebrow={topic ? WIKI_TOPICS[topic].label : undefined}
      title={article.title}
      meta={
        <>
          <LocalDay iso={article.publishedAt ?? article.updatedAt} />
          {article.views === undefined ? null : <span>· {COMPACT.format(article.views)} views</span>}
        </>
      }
    >
      {weeklyBlurb(article.summary) || null}
    </MediaCard>
  )
}

/** The index list: short at first, then all of it. A new search remounts it from the server's first page. */
export const ArticleList = ({ first, query, empty, num, heading, total, topics, sorts, mostRead, filters, filtersOpen, note, aside }: ArticleListProps) => {
  const router = useRouter()
  const [{ articles, nextCursor }, setPage] = useState(first)
  const [all, setAll] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [showFilters, setShowFilters] = useState(filtersOpen)

  const visible = all ? articles : articles.slice(0, SHORT)
  const known = total === undefined ? undefined : Math.max(total, articles.length)
  const showing = (count: number) => `Showing ${count}${known === undefined ? '' : ` of ${known}`}`
  // Filters live in the URL, so a filtered list can be linked to.
  const go = (to: string | undefined) => to && router.push(to, { scroll: false })

  const showAll = async () => {
    if (nextCursor) {
      setStatus('loading')
      try {
        setPage(await listAllArticles(query))
      } catch (error) {
        console.error(error)
        setStatus('error')
        return
      }
    }
    setStatus('idle')
    setAll(true)
  }

  return (
    <section id="articles" aria-labelledby="articles-head" className="wk-sec scroll-mt-15">
      <RailHead
        num={num}
        label="All articles"
        stamp={
          <>
            <span className="wk-not-phone">{showing(visible.length)}</span>
            <span className="wk-phone">{showing(all ? visible.length : Math.min(visible.length, SHORT_PHONE))}</span>
          </>
        }
      />
      <div className="wk-body">
        <div className="wk-split">
          <div className="wk-col">
            <h2 id="articles-head" className="wk-h2 title display-2">
              {heading}
            </h2>
            <div className="wk-tools">
              <div role="group" aria-label="Filter by topic" className="wk-filters">
                {topics.map(({ label, to, on, count }) => (
                  <FilterChip key={to} href={to} pressed={on} label={label} count={count} {...STAY} />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  prefix="Order"
                  value={sorts.find((sort) => sort.on)?.to}
                  onChange={(event) => go(event.target.value)}
                  options={sorts.map(({ label, to }) => ({ value: to, label }))}
                />
                <Button variant="secondary" size="icon" aria-label="More filters" title="More filters" aria-expanded={showFilters} onClick={() => setShowFilters((open) => !open)}>
                  <Icon name="filter" size={16} />
                </Button>
              </div>
            </div>

            {showFilters ? filters : null}
            {note}

            {articles.length ? (
              <>
                <div className={all ? 'wk-grid' : 'wk-grid wk-grid--short'}>
                  {visible.map((article, i) => {
                    const ad = adAfter(i, visible.length)
                    return (
                      <Fragment key={article.id}>
                        <IndexCard article={article} mostRead={article.slug === mostRead} eager={i < 3} />
                        {ad ? <AdBanner id={`ad-list-${ad}`} placement="content" className="col-span-full py-2" /> : null}
                      </Fragment>
                    )
                  })}
                </div>

                {!all && (nextCursor || articles.length > SHORT_PHONE) ? (
                  // Between five and nine, only a phone has any left to show.
                  <div className={nextCursor || articles.length > SHORT ? 'wk-more' : 'wk-more wk-phone'}>
                    <Button variant="secondary" onClick={showAll} disabled={status === 'loading'}>
                      {status === 'loading' ? 'Loading…' : known === undefined ? 'Show all' : `Show all ${known}`}
                    </Button>
                  </div>
                ) : null}
                {status === 'error' ? (
                  <p role="alert" className="text-center text-crimson-lift body-sm">
                    Couldn&apos;t load the rest of the articles. Try again.
                  </p>
                ) : null}
              </>
            ) : (
              <CharacterEmpty
                character={empty.host}
                mood={empty.mood}
                title={empty.title}
                line={empty.line}
                action={
                  empty.clear ? (
                    <Button href="/wiki#articles" variant="secondary" size="signal" className="mt-3">
                      Show all articles
                    </Button>
                  ) : undefined
                }
              >
                {empty.note}
              </CharacterEmpty>
            )}
          </div>

          {aside}
        </div>
      </div>
    </section>
  )
}
