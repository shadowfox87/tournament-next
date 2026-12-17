import Link from 'next/link'
import { twMerge } from 'tailwind-merge'
import {
  Panel,
  WikiArticleHeader,
  WikiInfobox,
  WikiToc,
  WikiTocDisclosure,
  type WikiInfoboxProps,
  type WikiTocItem,
} from '@omega-hub/ds'
import type { ArticleLink, ArticleLinks } from '@utils/types'
import { outline, type DocHtml, type WikiDoc } from '@utils/wiki-doc'
import { topicOf, WIKI_TOPICS } from '@utils/wiki-topics'
import { ArticleBlocks, withCovers } from './blocks'
import { PageArt } from './page-art'
import './article.css'

type ArticleViewProps = {
  doc: WikiDoc
  /** The article's address; lives outside the doc. */
  slug: string
  /** From `renderDocHtml(doc)`. */
  html: DocHtml
  /**
   * Hub, related and children as the server resolved them (published only, through redirects).
   * Never read from `doc.hub` / `doc.related`: those may name drafts, deleted or renamed articles.
   * On a child, `children` holds its hub's: the page fetches them, so the card can list the whole hub.
   */
  links?: ArticleLinks
  /** Bottom row of the header: author, date, views. Not in the doc, so the editor preview has none. */
  meta?: React.ReactNode
  /** Stands in for the infobox of a doc that has none. */
  glance?: React.ReactNode
  /** Extra side-column blocks after the infobox and the hub: the editing controls, an ad. */
  children?: React.ReactNode
  /** The published page only (never the editor preview): right after the opening paragraph. */
  lead?: React.ReactNode
  /** The published page only: names the article column so the ad script can space units through it. */
  bodyId?: string
  /** The published page only: after the article in its column, outside `bodyId`, so no ad is spaced through it. */
  footer?: React.ReactNode
  /** Under the columns, at full width: what to read next. */
  more?: React.ReactNode
}

/** The doc's infobox with its image and deck resolved. */
const infoboxProps = ({ title, infobox, assets }: WikiDoc): WikiInfoboxProps | null => {
  if (!infobox) return null
  const { facts, caption, asset, statisticsDeck: deck } = infobox
  return { title, infobox: { facts, caption, image: asset ? assets[asset] : undefined, deck: deck && withCovers(deck) } }
}

/** Every heading, the H2s numbered as `WikiBlocks` numbers them. Not its `wikiOutline`: a Server Component can't call it. */
const contents = (doc: WikiDoc): WikiTocItem[] => {
  const headings = outline(doc)
  const sections = headings.filter(({ level }) => level === 2)
  return headings.map((heading) => ({
    anchor: heading.anchor,
    text: heading.text,
    level: heading.level,
    num: heading.level === 2 ? String(sections.indexOf(heading) + 1).padStart(2, '0') : undefined,
  }))
}

const HubRow = ({ article, here }: { article: ArticleLink; here: boolean }) =>
  here ? (
    <span className="flex justify-between gap-3 border-t border-line py-2.5 text-sm/5 font-bold text-ink">
      {article.title}
      <span className="pt-1 whitespace-nowrap text-cyan-lift signal-sm">You&apos;re here</span>
    </span>
  ) : (
    <Link
      href={`/wiki/${article.slug}`}
      className="flex flex-col justify-center gap-0.5 border-t border-line py-2.5 text-sm/5 font-bold text-ink max-sm:min-h-12 hover:text-cyan"
    >
      {article.title}
      {article.summary ? <span className="line-clamp-2 text-[13px]/5 font-normal text-ink-dim max-sm:hidden">{article.summary}</span> : null}
    </Link>
  )

/** The hub this article belongs to, or leads: its title and the articles in it, this one marked. */
const HubCard = ({ doc, slug, links }: { doc: WikiDoc; slug: string; links?: ArticleLinks }) => {
  const hub = links?.hub ?? (links?.children.length ? { slug, title: doc.title } : null)
  if (!hub || !links?.children.length) return null
  return (
    <Panel tone="framed" label="In this hub" className="flex flex-col gap-1">
      <span className="text-ink-muted signal">In this hub</span>
      <Link href={`/wiki/${hub.slug}`} className="mt-1 mb-2 text-ink display-3 hover:text-cyan">
        {hub.title}
      </Link>
      {links.children.map((article) => (
        <HubRow key={article.slug} article={article} here={article.slug === slug} />
      ))}
    </Panel>
  )
}

/**
 * A block article, cover to infobox. Every pixel comes from `doc` (and `html`, its rendered Markdown), so
 * the editor preview and the published page are the same component fed the same JSON.
 *
 * It keeps the design's 1280px at every width instead of `max-w-page`, which narrows from 1366px to 1620px to clear
 * the Nitro rails: three columns don't fit in what's left. So an article's rails wait for 1620px (`RAIL_ARTICLE_QUERY`).
 */
export const ArticleView = ({ doc, slug, html, links, meta, glance, children, lead, bodyId, footer, more }: ArticleViewProps) => {
  const infobox = infoboxProps(doc)
  const toc = contents(doc)
  const topic = topicOf({ slug, title: doc.title, summary: doc.summary })
  const parent = links?.hub
    ? { label: links.hub.title, href: `/wiki/${links.hub.slug}` }
    : topic
      ? { label: WIKI_TOPICS[topic].label, href: `/wiki?topic=${topic}#articles` }
      : null

  return (
    <>
      <WikiArticleHeader
        title={doc.title}
        summary={doc.summary}
        tags={doc.tags}
        cover={doc.cover && doc.assets[doc.cover.asset]}
        priority
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Omega Wiki', href: '/wiki' }, ...(parent ? [parent] : [])]}
        meta={meta}
      />

      <div className="ar-after">
        <PageArt />

        <div className={twMerge('ar-wrap ar-shell', !toc.length && 'ar-shell--plain')}>
          {toc.length ? (
            <div className="ar-toc">
              <div className="ar-not-phone">
                <WikiToc items={toc} />
              </div>
              <div className="ar-phone">
                <WikiTocDisclosure items={toc} />
              </div>
            </div>
          ) : null}

          <div className="ar-body">
            <article id={bodyId}>
              <ArticleBlocks doc={doc} html={html} slug={slug} lead={lead} />
            </article>
            {footer}
          </div>

          <aside aria-label="About this article" className="ar-side">
            {infobox ? <WikiInfobox {...infobox} /> : glance}
            <HubCard doc={doc} slug={slug} links={links} />
            {children}
          </aside>
        </div>

        {more}
      </div>
    </>
  )
}
