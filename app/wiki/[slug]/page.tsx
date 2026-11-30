import { cache } from 'react'
import Link from 'next/link'
import { headers } from 'next/headers'
import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { MediaCard, RailHead } from '@omega-hub/ds'
import { LocalTime } from '@omega/profile/local-time'
import { ARTICLE_DATE_TIME, COMPACT, COVER_SIZES, StatusChip, userName } from '@omega/wiki/article'
import { ArticleView } from '@omega/wiki/article-view'
import { ArticleBar } from '@omega/wiki/article-bar'
import { Glance } from '@omega/wiki/glance'
import { LocalDay } from '@omega/wiki/local-day'
import { articleShareUrl } from '@omega/wiki/share'
import { ArticleComments } from '@omega/wiki/comments'
import { HeaderSearch } from '@omega/wiki/wiki-search'
import { AdArticle } from '@omega/ads/ad-article'
import { AdBanner } from '@omega/ads/ad-banner'
import { AdVideo } from '@omega/ads/ad-video'
import { WIKI_BODY_ID } from '@utils/nitro-ads.const'
import { Footer } from '@ui/footer'
import { Header } from '@ui/header'
import { getArticle, getLatestArticles, getSocial } from '@utils/articles'
import { SITE_NAME } from '@utils/config'
import { jsonLd, pageMetadata } from '@utils/metadata'
import type { Article, ArticleSeo, ArticleSocial } from '@utils/types'
import { docFromMarkdown, renderDocHtml } from '@utils/wiki-doc'
import { keepReading, type NextArticle } from '@utils/wiki-keep-reading'
import { topicOf, WIKI_TOPICS } from '@utils/wiki-topics'
import { TOPIC_LOOK } from '../topic-look'
import { ArticleActions } from './ArticleActions'

type ArticleRouteProps = { params: Promise<{ slug: string }> }

/**
 * Forwards the visitor's session, which is what lets an editor open a draft at its public URL.
 * `cache`: metadata and page share one request instead of two uncached fetches.
 */
const loadArticle = cache(async (slug: string) => getArticle(slug, (await headers()).get('cookie')))

/** Views, likes and comments, read beside the article. `null` for a draft, or when the API didn't answer. */
const loadSocial = cache(async (slug: string) => getSocial(slug, (await headers()).get('cookie')))

type SocialProps = { article: Article; social: ArticleSocial | null }

/** After the article, outside its ad-spaced column: was it useful, who answers for it, then the conversation. */
const ArticleEnd = ({ article, social }: SocialProps) => (
  <>
    <footer className="ar-endbar">
      <p className="text-ink-muted signal-sm">Was this guide useful?</p>
      <ArticleBar slug={article.slug} url={articleShareUrl(article.slug)} title={article.title} social={social} />
      <p className="text-ink-dim body-sm">
        Spotted a mistake?{' '}
        <Link href="/wiki/bug-reports-how-to-report-a-ygo-omega-bug" className="font-bold text-cyan-lift hover:text-ink">
          Tell the editors
        </Link>{' '}
        · Written by {userName(article.author)} · Updated <LocalDay iso={article.updatedAt} /> ·{' '}
        <Link href={`/wiki/${article.slug}/history`} className="text-cyan-lift hover:text-ink">
          History
        </Link>
      </p>
    </footer>
    {/* The banner sits between the article and the conversation, never inside either. */}
    <AdBanner id="ad-comments" placement="content" className="mt-12" />
    <ArticleComments slug={article.slug} initial={social?.comments ?? null} />
  </>
)

const KeepReading = ({ articles, stamp }: { articles: NextArticle[]; stamp?: string }) =>
  articles.length ? (
    <section aria-label="Keep reading" className="ar-wrap ar-more">
      <RailHead as="h2" label="Keep reading" stamp={stamp} />
      <div className="ar-more__grid">
        {articles.map((article) => {
          const topic = topicOf(article)
          return (
            <MediaCard
              key={article.slug}
              href={`/wiki/${article.slug}`}
              image={article.cover?.src}
              imageSizes={COVER_SIZES.grid}
              size="sm"
              accent={topic ? TOPIC_LOOK[topic].accent : 'cyan'}
              eyebrow={topic ? WIKI_TOPICS[topic].label : undefined}
              title={article.title}
              titleAs="h3"
              meta={
                article.updatedAt ? (
                  <>
                    <LocalDay iso={article.updatedAt} />
                    {article.views === undefined ? null : <> · {COMPACT.format(article.views)} views</>}
                  </>
                ) : undefined
              }
            >
              {article.summary || null}
            </MediaCard>
          )
        })}
      </div>
    </section>
  ) : null

/**
 * The head comes whole from `article.seo`, which the server derives from the saved doc: recomputing it
 * here would let the page, the sitemap and the JSON-LD disagree (REVISAO_WIKI §2.4). Keywords are left
 * out on purpose: Google ignores `<meta name="keywords">`, and they are in the JSON-LD already.
 */
const seoMetadata = (article: Article, seo: ArticleSeo): Metadata => {
  const image = seo.image
  // `seo.image.src` is already cut to 1200×630 when the upload is big enough: never transform it again.
  const large = !!image && image.width >= 1200 && image.height >= 630
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: seo.canonical },
    robots: { index: !seo.robots.includes('noindex'), follow: !seo.robots.includes('nofollow') },
    openGraph: {
      type: 'article',
      title: seo.title,
      description: seo.description,
      url: seo.canonical,
      siteName: SITE_NAME,
      images: image ? [{ url: image.src, width: image.width, height: image.height, alt: image.alt }] : [],
      publishedTime: article.publishedAt ?? undefined,
      modifiedTime: article.updatedAt,
      authors: [userName(article.author)],
    },
    twitter: {
      card: large ? 'summary_large_image' : 'summary',
      title: seo.title,
      description: seo.description,
      images: image ? [image.src] : [],
    },
  }
}

export async function generateMetadata({ params }: ArticleRouteProps): Promise<Metadata> {
  const { slug } = await params
  const article = await loadArticle(slug)

  if (!article) return pageMetadata({ title: 'Article not found', path: `/wiki/${slug}`, noIndex: true })
  if (article.seo) return seoMetadata(article, article.seo)
  // A server without the SEO fields: the bare minimum, and never index a draft.
  return pageMetadata({ title: article.title, path: `/wiki/${article.slug}`, noIndex: !article.publishedAt })
}

const LADDER_TAGS: Record<string, string> = { tcg: 'TCG', genesys: 'Genesys' }

const ArticleRoute = async ({ params }: ArticleRouteProps) => {
  const { slug } = await params
  // Side by side: the social read answers 404 for a draft, which then simply shows none of it.
  const [article, social] = await Promise.all([loadArticle(slug), loadSocial(slug)])
  if (!article) notFound()
  // The API answers a former address with 301 and `fetch` follows it: never serve the article at the old
  // URL (two indexed URLs split the ranking). Build the target from the body, not the relative Location.
  if (article.slug !== slug) permanentRedirect(`/wiki/${article.slug}`)
  const published = !!article.publishedAt
  // An article's `links` carry its own children only: a child reads the rest of its hub from the hub.
  const hub = article.links?.hub && !article.links.children.length ? await loadArticle(article.links.hub.slug).catch(() => null) : null
  const links = article.links && hub?.links ? { ...article.links, children: hub.links.children } : article.links

  // A Markdown article reads as the blocks the editor would turn it into: one layout for both kinds.
  const doc = article.doc ?? { ...docFromMarkdown(article.title, article.body), summary: article.summary }
  const [html, index] = await Promise.all([renderDocHtml(doc), getLatestArticles(100)])
  const topic = topicOf(article)
  const views = social?.views

  return (
    <>
      <Header extra={<HeaderSearch />} />
      <main className="flex min-h-dvh flex-col overflow-x-clip bg-space-000 pt-15 text-ink-dim">
        {/* `jsonLd` escapes `<`: the server doesn't, and a `</script>` in an FAQ answer would close the tag. */}
        {article.publishedAt && article.seo ? <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(article.seo.jsonLd)} /> : null}

        {/* The doc is the whole page: same JSON, same component as the editor preview. */}
        <ArticleView
          doc={doc}
          slug={article.slug}
          html={html}
          links={links}
          bodyId={WIKI_BODY_ID}
          meta={
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span>
                {userName(article.author)} · <LocalDay iso={article.updatedAt} />
                {views === undefined ? null : <> · {COMPACT.format(views)} views</>}
              </span>
              {published ? null : <StatusChip publishedAt={null} />}
            </div>
          }
          glance={
            <Glance
              topic={topic ? WIKI_TOPICS[topic].label : undefined}
              formats={doc.tags.flatMap((tag) => LADDER_TAGS[tag] ?? [])}
              author={userName(article.author)}
              updatedAt={article.updatedAt}
              views={views}
            />
          }
          lead={<AdVideo id="ad-video" className="mb-5" />}
          footer={published ? <ArticleEnd article={article} social={social} /> : null}
          more={
            <KeepReading
              articles={keepReading(article, article.links?.related ?? [], index)}
              stamp={topic ? WIKI_TOPICS[topic].label : undefined}
            />
          }
        >
          <ArticleActions slug={article.slug} authorId={article.author.id} published={published}>
            <p className="mb-1 text-ink-dim body-sm">
              {article.publishedAt ? (
                <>
                  Live since <LocalTime iso={article.publishedAt} options={ARTICLE_DATE_TIME} />
                </>
              ) : (
                'Draft: not listed, not indexed'
              )}
            </p>
          </ArticleActions>
          <AdBanner id="ad-aside" placement="aside" className="bg-transparent p-0" />
          <AdArticle targetId={WIKI_BODY_ID} />
        </ArticleView>
      </main>
      <Footer />
    </>
  )
}

export default ArticleRoute
