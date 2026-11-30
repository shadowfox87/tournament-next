import Image from 'next/image'
import Link from 'next/link'
import { headers } from 'next/headers'
import { AdBanner } from '@omega/ads/ad-banner'
import { Button, Eyebrow, Field, Select, TextInput } from '@omega-hub/ds'
import { userName } from '@omega/wiki/article'
import { LocalDay } from '@omega/wiki/local-day'
import { WikiSearch } from '@omega/wiki/wiki-search'
import { Footer } from '@ui/footer'
import { Header } from '@ui/header'
import { can, listAllArticles, listArticles, listAuthors, type ArticleQuery } from '@utils/articles'
import { getMeServer } from '@utils/auth'
import { log } from '@utils/log'
import { pageMetadata } from '@utils/metadata'
import { isWikiTopic, TOPIC_IDS, topicOf, WIKI_TOPICS } from '@utils/wiki-topics'
import { ArticleList, type ListOption } from './ArticleList'
import { hasMetaSection, IndexAside, MetaSection, StartSection, TopicsSection, WeekTicker } from './sections'
import './wiki.css'

export const metadata = pageMetadata({
  title: 'Omega Wiki',
  path: '/wiki',
  description:
    'Formats, banlists, rulings and client guides for YGO Omega, written and kept current by Duelists Unite editors.',
})

type Params = { q?: string; author?: string; status?: string; sort?: string; from?: string; to?: string; topic?: string; tab?: string }
type WikiRouteProps = { searchParams: Promise<Params> }

const TOOL_LINK = 'whitespace-nowrap text-cyan-lift signal underline-offset-4 hover:text-ink hover:underline'

/** `most-read` isn't an API sort (it answers 400): the page orders the whole list by views itself. */
const SORTS = {
  'published-desc': 'Newest first',
  'published-asc': 'Oldest first',
  'most-read': 'Most read first',
  'updated-desc': 'Last edited, newest first',
  'updated-asc': 'Last edited, oldest first',
} as const
type SortKey = keyof typeof SORTS

/** The list's heading says its order. */
const HEADINGS: Record<SortKey, string> = {
  'published-desc': 'Every guide, newest first',
  'published-asc': 'Every guide, oldest first',
  'most-read': 'Every guide, most read first',
  'updated-desc': 'Every guide, last edited first',
  'updated-asc': 'Every guide, longest unedited first',
}

/** A reader's orders. The edit dates are an editor's, in Filters. */
const READER_SORTS: SortKey[] = ['published-desc', 'published-asc', 'most-read']

/** Search reads titles and summaries, so these go there. The turn timer is only in the FAQ's text. */
const POPULAR = [
  { label: 'Install', to: '/wiki?q=install#articles' },
  { label: 'Discord', to: '/wiki?q=discord#articles' },
  { label: 'Turn timer', to: '/wiki/ygo-omega-faq#gameplay-and-settings' },
  { label: 'Genesys', to: '/wiki?q=genesys#articles' },
  { label: 'Manual mode', to: '/wiki?q=manual%20mode#articles' },
]

/** The URL is user input: anything the API would 400 on is dropped here instead. */
const dateOr = (value?: string) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined)

const WikiPage = async ({ searchParams }: WikiRouteProps) => {
  const [params, cookie] = await Promise.all([searchParams, headers().then((list) => list.get('cookie'))])

  // Authors only need the cookie, so they load alongside the session instead of after it.
  const authorsLoad = listAuthors(cookie).catch(() => [])
  // The session decides whether drafts come back at all, so it is read before the index.
  // The index is public: if the session can't be read, it renders for a reader instead of failing.
  const me = await getMeServer(cookie).catch((error) => {
    log('error', 'API_ERROR', { call: 'GET /auth/me', page: '/wiki', err: error })
    return null
  })
  const isEditor = can(me, 'wiki.write')
  const isAdmin = can(me, 'user.manage')

  const sortKey: SortKey = params.sort && params.sort in SORTS ? (params.sort as SortKey) : 'published-desc'
  const [sort, order] = (sortKey === 'most-read' ? ['published', 'desc'] : sortKey.split('-')) as ['published' | 'updated', 'asc' | 'desc']
  const topic = isWikiTopic(params.topic) ? params.topic : undefined
  const query: ArticleQuery = {
    search: params.q?.trim() || undefined,
    author: params.author && /^\d{1,20}$/.test(params.author) ? params.author : undefined,
    status: isEditor && (params.status === 'draft' || params.status === 'published') ? params.status : undefined,
    sort,
    order,
    from: dateOr(params.from),
    to: dateOr(params.to),
  }
  const filtered = !!(query.search || query.author || query.status || query.from || query.to || topic)
  const topicOnly = !!topic && !(query.search || query.author || query.status || query.from || query.to)
  /** Everything behind the Filters disclosure. A non-zero count keeps it open, so an active filter is never hidden. */
  const refinements = [query.author, query.status, query.from, query.to, sort === 'updated'].filter(Boolean).length
  /** Neither a topic nor views exist in the API: both need the whole list here, so they don't paginate. */
  const whole = !!topic || sortKey === 'most-read'

  // Topic counts and local sorting need every cursor page, not just the API's first 100 rows.
  const [index, page, authors] = await Promise.all([
    listAllArticles({}, cookie).catch((error) => {
      log('error', 'API_ERROR', { call: 'GET /wiki', page: '/wiki', err: error })
      return null
    }),
    (whole ? listAllArticles(query, cookie) : listArticles({ ...query, limit: 24 }, cookie)).catch((error) => {
      log('error', 'API_ERROR', { call: 'GET /wiki', page: '/wiki', query, err: error })
      return null
    }),
    authorsLoad,
  ])
  const published = (index?.articles ?? []).filter((article) => article.publishedAt)
  const latest = published.reduce<string | undefined>((day, { updatedAt }) => (!day || updatedAt > day ? updatedAt : day), undefined)
  const mostRead = published.reduce<(typeof published)[number] | undefined>((top, article) => ((article.views ?? 0) > (top?.views ?? 0) ? article : top), undefined)
  const listed = (page?.articles ?? []).filter((article) => !topic || topicOf(article) === topic)
  const first = {
    articles: sortKey === 'most-read' ? listed.toSorted((a, b) => (b.views ?? 0) - (a.views ?? 0)) : listed,
    nextCursor: whole ? null : (page?.nextCursor ?? null),
  }

  /** The index with these filters changed, the rest as they are. */
  const indexHref = (patch: Partial<Params>) => {
    const { q, author, status, sort: sortParam, from, to } = params
    const search = new URLSearchParams()
    for (const [name, value] of Object.entries({ q, author, status, sort: sortParam, from, to, topic, ...patch })) {
      if (value) search.set(name, value)
    }
    return `/wiki${search.size ? `?${search}` : ''}#articles`
  }

  const topics: ListOption[] = [
    { label: 'All', to: indexHref({ topic: undefined }), on: !topic, count: filtered && !topicOnly ? undefined : published.length },
    ...TOPIC_IDS.map((id) => ({
      label: WIKI_TOPICS[id].chip,
      to: indexHref({ topic: id }),
      on: topic === id,
      // The whole index's counts: they say nothing about a narrower list.
      count: filtered && !topicOnly ? undefined : published.filter((article) => topicOf(article) === id).length,
    })),
  ]
  const sorts: ListOption[] = READER_SORTS.map((key) => ({
    label: SORTS[key],
    to: indexHref({ sort: key === 'published-desc' ? undefined : key }),
    on: sortKey === key,
  }))

  const filters = (
    // A plain GET form: the index is server-rendered, so filters work as links do.
    <form method="get" action="/wiki#articles" className="cut flex flex-wrap items-end gap-4 px-5 py-4">
      {query.search ? <input type="hidden" name="q" value={query.search} /> : null}
      {topic ? <input type="hidden" name="topic" value={topic} /> : null}
      {isEditor ? null : <input type="hidden" name="sort" value={sortKey} />}

      <Field label="Author">
        <Select
          name="author"
          defaultValue={query.author ?? ''}
          options={[{ value: '', label: 'Anyone' }, ...authors.map((author) => ({ value: author.id, label: userName(author) }))]}
        />
      </Field>

      {isEditor ? (
        <>
          <Field label="Status">
            <Select
              name="status"
              defaultValue={query.status ?? ''}
              options={[
                { value: '', label: 'All' },
                { value: 'published', label: 'Published' },
                { value: 'draft', label: 'Drafts' },
              ]}
            />
          </Field>
          <Field label="Order">
            <Select name="sort" defaultValue={sortKey} options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))} />
          </Field>
        </>
      ) : null}

      <Field label={sort === 'updated' ? 'Edited from' : 'Published from'}>
        <TextInput type="date" name="from" defaultValue={query.from ?? ''} className="[color-scheme:dark]" />
      </Field>
      <Field label="To">
        <TextInput type="date" name="to" defaultValue={query.to ?? ''} className="[color-scheme:dark]" />
      </Field>

      <Button type="submit" variant="secondary" size="mono-md">
        Apply
      </Button>
      {filtered || sortKey !== 'published-desc' ? (
        <Button href="/wiki#articles" variant="ghost" size="mono-md">
          Clear
        </Button>
      ) : null}
    </form>
  )

  return (
    <>
      <Header />
      <main className="flex min-h-dvh flex-col overflow-x-clip bg-space-000 text-ink-dim">
        <header className="wk-hero">
          <Image src="/omega-mark.png" alt="" width={760} height={760} sizes="760px" aria-hidden className="wk-mark" />
          <div className="wk-hero-in">
            <div className="wk-hero-copy">
              {isEditor || isAdmin ? (
                <nav aria-label="Editor tools" className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  {isEditor && me ? (
                    <>
                      <Button href="/wiki/new" variant="secondary" size="sm">
                        New article
                      </Button>
                      <Link href={`/wiki?author=${me.id}#articles`} className={TOOL_LINK}>
                        My articles
                      </Link>
                    </>
                  ) : null}
                  {isAdmin ? (
                    <Link href="/wiki/panel" className={TOOL_LINK}>
                      Editors panel
                    </Link>
                  ) : null}
                </nav>
              ) : null}
              <Eyebrow
                tone="cyan"
                // On a phone the date takes its own line instead of running off the screen.
                className="flex-wrap"
                meta={
                  latest ? (
                    <>
                      {published.length} articles · Updated <LocalDay iso={latest} />
                    </>
                  ) : undefined
                }
              >
                Omega Wiki
              </Eyebrow>
              <h1 className="wk-h1 title display-hero">Formats, banlists, rulings and the client, explained</h1>
              <p className="max-w-135 text-ink-dim lead">
                Written by the people who script them. Find a guide, or look up any card by name or passcode.
              </p>
              <WikiSearch cards={params.tab === 'cards'} defaultQuery={query.search} keep={{ topic, sort: params.sort, author: query.author, status: query.status, from: query.from, to: query.to }} />
              <div className="wk-popular">
                <span className="mr-1 text-ink-muted signal-sm">Popular</span>
                {POPULAR.map(({ label, to }) => (
                  <Button key={to} href={to} variant="secondary" size="mono">
                    {label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </header>

        <WeekTicker articles={published} />

        <div className="wk-after">
          <div aria-hidden className="wk-bg">
            <Image src="/home-art.webp" alt="" fill sizes="100vw" />
          </div>
          <div aria-hidden className="wk-bg wk-bg--end">
            <Image src="/home-art.webp" alt="" fill sizes="100vw" />
          </div>

          <AdBanner id="ad-top" placement="content" slim className="wk-adband" />

          <StartSection />
          {published.length ? <TopicsSection articles={published} /> : null}
          <MetaSection articles={published} host={listed.length > 0} />

          <ArticleList
            key={JSON.stringify({ query, topic, sortKey })}
            first={first}
            query={query}
            num={String(2 + (published.length ? 1 : 0) + (hasMetaSection(published) ? 1 : 0)).padStart(2, '0')}
            heading={query.search ? `Titles matching “${query.search}”` : HEADINGS[sortKey]}
            total={whole ? listed.length : filtered || isEditor ? undefined : index ? published.length : undefined}
            topics={topics}
            sorts={sorts}
            mostRead={mostRead?.slug}
            filters={filters}
            filtersOpen={refinements > 0}
            note={isEditor ? <p className="text-ink-muted signal-sm">Drafts are shown to you</p> : null}
            aside={<IndexAside />}
            empty={
              !page
                ? { host: 'shirai', mood: 'unplugged', title: "Couldn't load the articles", note: 'The wiki did not answer. Reload the page in a moment.' }
                : filtered
                  ? {
                      host: 'kurai',
                      mood: 'surprised',
                      title: 'No articles match',
                      note: 'Try a shorter search, or clear the filters.',
                      line: 'Zero results. Even my worst hands do better.',
                      clear: true,
                    }
                  : { host: 'shirai', mood: 'teach', title: 'No articles yet', note: isEditor ? 'Start with New article above.' : 'Editors are writing the first ones.' }
            }
          />

          <AdBanner id="ad-bottom" placement="content" className="wk-adband" />
        </div>
      </main>
      <Footer />
    </>
  )
}

export default WikiPage
