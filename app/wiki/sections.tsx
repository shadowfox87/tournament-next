import Link from 'next/link'
import { AdBanner } from '@omega/ads/ad-banner'
import { NonVipOnly } from '@omega/ads/non-vip-only'
import { ArtCard, CharacterLine, Chip, Icon, MediaCard, RailHead, Sticker, type StickerName } from '@omega-hub/ds'
import { COMPACT, userName } from '@omega/wiki/article'
import { LocalDay } from '@omega/wiki/local-day'
import type { ArticleSummary } from '@utils/types'
import { tierListSlug, weeklyBlurb, weeklyTicker } from '@utils/wiki-ticker'
import { META_REPORT_PREFIX, TOPIC_IDS, topicOf, WIKI_TOPICS, type WikiTopic } from '@utils/wiki-topics'
import { TOPIC_LOOK } from './topic-look'

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

const LADDER = {
  tcg: { label: 'TCG', color: 'var(--color-ladder-tcg)' },
  genesys: { label: 'Genesys', color: 'var(--color-ladder-genesys)' },
}

/** A section: its numbered strip, then its body. */
const Section = ({ num, label, stamp, children }: { num: string; label: string; stamp: React.ReactNode; children: React.ReactNode }) => (
  <section aria-label={label} className="wk-sec">
    <RailHead num={num} label={label} stamp={stamp} />
    <div className="wk-body">{children}</div>
  </section>
)

/** The week on the ranked ladders, on a loop: the list twice, so it wraps without a seam. Hidden when there is nothing to say. */
export const WeekTicker = ({ articles }: { articles: ArticleSummary[] }) => {
  const items = weeklyTicker(articles)
  if (!items.length) return null
  return (
    <section aria-label="This week on the ranked ladders" className="wk-ticker">
      <div className="wk-ticker__tag">
        <i aria-hidden />
        <span className="signal-strong">This week</span>
      </div>
      <div className="wk-ticker__view">
        <div className="wk-ticker__track">
          {[false, true].flatMap((copy) =>
            items.map(({ ladder, strong, text }) => (
              <span key={`${copy}-${ladder}-${text}`} aria-hidden={copy || undefined} className="wk-tick body-sm">
                <span className="wk-tick__lad signal-sm">
                  <i aria-hidden style={{ background: LADDER[ladder].color }} />
                  {LADDER[ladder].label}
                </span>
                <span>
                  <b>{strong}</b> {text}
                </span>
              </span>
            )),
          )}
        </div>
      </div>
    </section>
  )
}

const STEPS: { title: string; note: string; to: string; sticker: StickerName }[] = [
  { title: 'Install the client', note: 'YGO Omega Install Guide', to: '/wiki/omega-install-guide', sticker: 'shirai-pc' },
  { title: 'Learn to duel', note: "Beginner's Guide to YGO Omega", to: '/wiki/beginner-s-guide-to-ygo-omega', sticker: 'duo-result' },
  { title: 'Pick a format', note: 'Format Primer: every format on Omega', to: '/wiki/yu-gi-oh-formats', sticker: 'kurai-point' },
]

/** The first three things a new duelist needs, as steps on a track. */
export const StartSection = () => (
  <Section num="01" label="New to Omega" stamp={plural(STEPS.length, 'guide')}>
    <h2 className="wk-h2 title display-2">From install to your first ranked duel</h2>
    <ol className="wk-quest">
      {STEPS.map(({ title, note, to, sticker }, i) => (
        <li key={to} className="wk-step">
          <span aria-hidden className={i ? 'wk-step__node' : 'wk-step__node wk-step__node--on'} />
          <Link href={to} className="wk-step__box cut notch">
            <span className="wk-step__art">
              <Sticker name={sticker} size={88} alt="" />
            </span>
            <span className="wk-step__txt">
              <span className="text-gold signal-sm">Step 0{i + 1}</span>
              <span className="title display-3 text-ink">{title}</span>
              <span className="text-ink-dim body-sm">{note}</span>
            </span>
            <Icon name="right" size={20} />
          </Link>
        </li>
      ))}
    </ol>
    <p className="text-ink-dim body-sm">
      Game won&apos;t start?{' '}
      <Link href="/wiki/ygo-omega-troubleshooting-guide" className="font-bold text-cyan-lift hover:text-ink">
        Read the troubleshooting guide
      </Link>
    </p>
  </Section>
)

/** The articles a topic's card names, by their short names. Only the published ones show; the rest are counted. */
const NAMED: Record<WikiTopic, [slug: string, label: string][]> = {
  start: [['omega-install-guide', 'Install'], ['beginner-s-guide-to-ygo-omega', "Beginner's Guide"], ['ygo-omega-wiki', 'About the wiki']],
  meta: [[tierListSlug('tcg'), 'TCG tier list'], [tierListSlug('genesys'), 'Genesys tier list']],
  formats: [['yu-gi-oh-formats', 'Format Primer']],
  support: [['ygo-omega-troubleshooting-guide', 'Troubleshooting'], ['ygo-omega-faq', 'FAQ'], ['bug-reports-how-to-report-a-ygo-omega-bug', 'Bug reports']],
}

/** Pages of the site that answer part of a topic. */
const TOOLS: Partial<Record<WikiTopic, string[]>> = { formats: ['Banlist', 'Banlist timeline'] }

const TopicCard = ({ topic, articles }: { topic: WikiTopic; articles: ArticleSummary[] }) => {
  const { label, blurb } = WIKI_TOPICS[topic]
  const { accent, icon, animation, art } = TOPIC_LOOK[topic]
  const named = NAMED[topic].filter(([slug]) => articles.some((article) => article.slug === slug))
  const tools = TOOLS[topic] ?? []
  const more = articles.length - named.length
  return (
    <ArtCard
      href={`/wiki?topic=${topic}#articles`}
      titleAs="h3"
      accent={accent}
      icon={<Icon name={icon} size={24} />}
      animation={animation}
      artPosition={art}
      eyebrow={plural(articles.length, 'article') + (tools.length ? ` · ${plural(tools.length, 'tool')}` : '')}
      title={label}
      chips={[...named.map(([, name]) => name), ...tools, ...(more > 0 ? [{ label: `+${more}`, more: true }] : [])]}
      footer={`Open ${label}`}
      clamp={false}
    >
      {blurb}
    </ArtCard>
  )
}

export const TopicsSection = ({ articles }: { articles: ArticleSummary[] }) => (
  <Section num="02" label="Browse by topic" stamp={`${plural(articles.length, 'article')} · ${TOPIC_IDS.length} topics`}>
    <h2 className="wk-h2 title display-2">Pick what you need to know</h2>
    <div className="wk-topics">
      {TOPIC_IDS.map((topic) => (
        <TopicCard key={topic} topic={topic} articles={articles.filter((article) => topicOf(article) === topic)} />
      ))}
    </div>
  </Section>
)

const NEW_FOR_MS = 7 * 86_400_000
const isNew = (article: ArticleSummary) => Date.now() - Date.parse(article.publishedAt ?? article.updatedAt) < NEW_FOR_MS

/** `victor · 109 views`. Views are absent until the API deploy that adds them. */
const creditOf = (article: ArticleSummary) =>
  [userName(article.author), ...(article.views === undefined ? [] : [`${COMPACT.format(article.views)} views`])].join(' · ')

const TierListCard = ({ article, ladder }: { article: ArticleSummary; ladder: keyof typeof LADDER }) => (
  <MediaCard
    href={`/wiki/${article.slug}`}
    image={article.cover?.src}
    // Beside the report the card is tall, and its picture crops deep into the cover.
    imageSizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 480px"
    layout="row"
    stackBelow={1100}
    size="sm"
    accent="ember"
    titleAs="h3"
    tags={[LADDER[ladder].label]}
    // The list is replaced in place every week, so its last edit is its issue date.
    eyebrow={<>Tier list · Updated <LocalDay iso={article.updatedAt} /></>}
    title={article.title}
    meta={creditOf(article)}
    className="h-full"
  >
    {weeklyBlurb(article.summary) || null}
  </MediaCard>
)

export const hasMetaSection = (articles: ArticleSummary[]) => articles.some((article) => article.slug.startsWith(META_REPORT_PREFIX))

/** The newest report beside the two tier lists. `host`: KurAi's line, left out when the list below brings a host of its own. */
export const MetaSection = ({ articles, host }: { articles: ArticleSummary[]; host: boolean }) => {
  const report = articles.find((article) => article.slug.startsWith(META_REPORT_PREFIX))
  if (!report) return null
  const lists = (['tcg', 'genesys'] as const).flatMap((ladder) => {
    const article = articles.find(({ slug }) => slug === tierListSlug(ladder))
    return article ? [{ ladder, article }] : []
  })
  const day = <LocalDay iso={report.publishedAt ?? report.updatedAt} />

  return (
    <Section num="03" label="Meta this week" stamp={<>Ranked ladders · Updated {day}</>}>
      <div className="wk-meta-head">
        <h2 className="wk-h2 title display-2">What&apos;s winning on the ladders</h2>
        {host ? (
          <CharacterLine character="kurai" mood="giggle" compact>
            Check the tier list before you queue. Or skip it and feed the Tier 1 decks.
          </CharacterLine>
        ) : null}
      </div>
      <div className={lists.length ? 'wk-meta' : undefined}>
        <MediaCard
          href={`/wiki/${report.slug}`}
          image={report.cover?.src}
          // Its row is tall too: wider than it is drawn.
          imageSizes="(max-width: 1100px) 100vw, 1080px"
          size="lg"
          accent="ember"
          titleAs="h3"
          badge={isNew(report) ? <Chip tone="gold" solid>New</Chip> : undefined}
          eyebrow={<>Meta report · {day}</>}
          title={report.title}
          tags={lists.map(({ ladder }) => LADDER[ladder].label)}
          meta={creditOf(report)}
        >
          {weeklyBlurb(report.summary) || null}
        </MediaCard>
        {lists.length ? (
          <div className="wk-ladders">
            {lists.map(({ ladder, article }) => (
              <TierListCard key={ladder} article={article} ladder={ladder} />
            ))}
          </div>
        ) : null}
      </div>
    </Section>
  )
}

/** Beside the list: VIP for those who see ads, then an ad. Under it on a tablet or a phone. */
export const IndexAside = () => (
  <aside aria-label="Omega VIP" className="wk-aside">
    <NonVipOnly>
      <ArtCard
        href="/download#donations"
        titleAs="h2"
        accent="gold"
        art="/home-art.webp"
        artPosition="35% 40%"
        icon={<Icon name="coin" size={24} />}
        animation="spin"
        eyebrow="VIP · From 5 USD"
        title="Read the wiki without ads"
        footer="See VIP perks"
        clamp={false}
      >
        Donate 5 USD or more for one card of each rarity, your mat and sleeves shown to opponents, and no ads on the site.
      </ArtCard>
    </NonVipOnly>
    <AdBanner id="ad-aside" placement="aside" className="bg-transparent p-0" />
  </aside>
)
