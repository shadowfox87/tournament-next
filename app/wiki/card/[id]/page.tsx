import { Fragment } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { twMerge } from 'tailwind-merge'
import { Button, Chip, FactGrid, RailHead, StatGrid, WikiArticleHeader, WikiArticlePreview, WikiCards, WikiInfobox } from '@omega-hub/ds'
import { CardStrip } from '@app/banlist-timeline/card-strip'
import { Callout, LINK } from '@omega/wiki'
import { PageArt } from '@omega/wiki/page-art'
import { HeaderSearch } from '@omega/wiki/wiki-search'
import '@omega/wiki/article.css'
import { AdBanner } from '@omega/ads/ad-banner'
import { AdVideo } from '@omega/ads/ad-video'
import { Footer } from '@ui/footer'
import { Header } from '@ui/header'
import { pct } from '@utils/analytics'
import { BANLISTS, cardByPasscode, cardPath, currentBanlist, STATUS_TONE, statusOn, type BanStatus } from '@utils/banlist'
import { SITE_URL } from '@utils/config'
import { CARD_ART_URL, CARD_IMAGE_URL, CARD_SCAN_URL } from '@utils/const'
import { jsonLd, metaDescription, pageMetadata } from '@utils/metadata'
import { cardHref } from '@utils/statistics'
import {
  getBanlists,
  getCard,
  legalityRows,
  levelLabel,
  releaseDate,
  statLabel,
  tcgDebut,
  titleCase,
  type WikiCard,
} from '@utils/wiki'
import { articlesNaming, cardTextParts, cardUsage, within, type CardUsage } from '@utils/wiki-card'
import { CopyPasscode } from './copy-passcode'
import { LegalityTable } from './legality-table'

type CardRouteProps = { params: Promise<{ id: string }> }

const EXTRA_DECK = ['fusion', 'synchro', 'xyz', 'link']

const BAN_LABEL: Record<BanStatus, string> = { F: 'Forbidden', L: 'Limited', S: 'Semi-Limited', U: 'Unlimited', N: 'Unlimited' }

/** What the statistics and the mentions get to answer in: the page never waits longer, it opens without them. */
const EXTRAS_MS = 2500

const isExtraDeck = (card: WikiCard) => card.monsterTypes.some((type) => EXTRA_DECK.includes(type))

/** The type line as the card prints it: `Spellcaster / Effect`, `Quick-Play Spell`. */
const typeLine = (card: WikiCard) =>
  card.kind === 'monster'
    ? [card.race, ...card.monsterTypes].filter((part): part is string => !!part).map(titleCase).join(' / ')
    : card.humanReadableCardType

/** One plain sentence from the card's own data: there is no written summary to show. */
const summaryOf = (card: WikiCard) => {
  if (card.kind !== 'monster') return `${/^[aeiou]/i.test(card.humanReadableCardType) ? 'An' : 'A'} ${card.humanReadableCardType}.`
  const level = card.level === null ? '' : `${levelLabel(card)} ${card.level} `
  const stats = card.def === null ? `${statLabel(card.atk)} ATK` : `${statLabel(card.atk)} ATK and ${statLabel(card.def)} DEF`
  return `A ${level}${card.attribute ? `${card.attribute.toUpperCase()} ` : ''}${typeLine(card)} monster with ${stats}.`
}

const tagsOf = (card: WikiCard) => [
  titleCase(card.kind),
  ...(card.kind === 'monster' ? card.monsterTypes : [card.spellTrapType ?? 'normal']).map(titleCase),
]

const facts = (card: WikiCard) => [
  { label: 'Passcode', value: String(card.id) },
  { label: 'Card type', value: tagsOf(card).join(' · ') },
  ...(card.attribute ? [{ label: 'Attribute', value: card.attribute.toUpperCase() }] : []),
  ...(card.kind === 'monster' && card.race ? [{ label: 'Type', value: titleCase(card.race) }] : []),
  ...(card.level !== null ? [{ label: levelLabel(card), value: String(card.level) }] : []),
  ...(card.kind === 'monster'
    ? [{
        label: card.def === null ? 'ATK' : 'ATK / DEF',
        value: card.def === null ? statLabel(card.atk) : `${statLabel(card.atk)} / ${statLabel(card.def)}`,
      }]
    : []),
  // A Link monster has no DEF and must never show one; its arrows are the stat that replaces it.
  ...(card.linkMarkers.length ? [{ label: 'Markers', value: String(card.linkMarkers.length) }] : []),
  ...(card.scale !== null ? [{ label: 'Scale', value: String(card.scale) }] : []),
  { label: 'Deck', value: isExtraDeck(card) ? 'Extra' : 'Main' },
  ...(card.ruleId ? [{ label: 'Treated as', value: String(card.ruleId) }] : []),
]

const LADDER = { tcg: 'TCG', genesys: 'Genesys' }

/** Each ladder's share of lists, then how many copies, from the ladder that runs it most. */
const usageStats = ({ ladders }: CardUsage) => {
  const main = ladders.toSorted((a, b) => b.answer.all.lists - a.answer.all.lists)[0]
  return [
    ...ladders.map(({ scope, answer }) => ({
      label: `${LADDER[scope.ladder]} decks running it`,
      value: pct(answer.all.inclusion),
      hint: 'Share of ranked decks this season',
    })),
    ...(main && main.answer.all.copies !== null
      ? [{ label: 'Average copies', value: main.answer.all.copies.toFixed(1), hint: `In ${LADDER[main.scope.ladder]} decks that run it` }]
      : []),
  ]
}

type Section = { label: string; stamp?: string; body: React.ReactNode }

export async function generateMetadata({ params }: CardRouteProps) {
  const { id } = await params
  const card = await getCard(id)

  if (!card) return pageMetadata({ title: 'Card not found', path: `/wiki/card/${id}`, noIndex: true })

  return pageMetadata({
    title: card.name,
    // An alternate artwork is the same card: its page points search at the original print.
    path: `/wiki/card/${card.alias || card.idOriginal}`,
    description: metaDescription(`${card.humanReadableCardType}. ${card.description}`),
    images: [{ url: CARD_ART_URL(card.imageId ?? card.id), alt: `${card.name} artwork` }],
  })
}

const CardRoute = async ({ params }: CardRouteProps) => {
  const { id } = await params
  const [card, banlists] = await Promise.all([getCard(id), getBanlists()])
  if (!card) notFound()

  // An alternate artwork and a double-script TCG print share the original's history, games and mentions.
  const original = card.alias || card.idOriginal
  const [usage, mentions] = await Promise.all([
    within(cardUsage(original), EXTRAS_MS),
    within(articlesNaming([original, card.id]), EXTRAS_MS),
  ])
  const legality = legalityRows(card, banlists)
  const genesys = banlists.find((list) => list.pointCap !== null)
  const debut = tcgDebut(card)
  const banned = cardByPasscode(original)
  const current = currentBanlist().index
  const translations = [
    { label: 'Português', value: card.i18n.pt },
    { label: '日本語', value: card.i18n.jp },
  ].filter((entry) => !!entry.value)
  const count = (total: number, noun: string) => `${total} ${noun}${total === 1 ? '' : 's'}`

  // In reading order; each takes the next number, so one without data leaves no gap.
  const sections: (Section | null)[] = [
    {
      label: 'Card text',
      stamp: 'As printed',
      body: (
        <div className="cd-text cut notch">
          <span className="text-ink-muted signal-sm">[ {typeLine(card)} ]</span>
          {cardTextParts(card.description).map((part, i) =>
            part.type === 'text' ? (
              <p key={i} className="body">{part.text}</p>
            ) : (
              <ul key={i} className="body">
                {part.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ),
          )}
        </div>
      ),
    },
    {
      label: 'Banlists',
      stamp: 'Current lists',
      body: legality.length ? (
        <>
          <LegalityTable rows={legality} />
          {genesys ? (
            <p className="text-ink-muted caption">
              Genesys prices cards against a {genesys.pointCap}-point deck cap instead of capping copies
              {genesys.bannedTypes.length ? `, and bans ${genesys.bannedTypes.map(titleCase).join(' and ')} monsters outright` : ''}.
            </p>
          ) : null}
        </>
      ) : (
        <Callout>
          The banlist service did not answer, so this card&apos;s legality is not shown. Nothing about the card itself
          changed. Reload in a moment.
        </Callout>
      ),
    },
    usage && {
      label: 'Ranked usage',
      stamp: 'From ranked games',
      body: (
        <>
          <StatGrid items={usageStats(usage)} />
          <div className="cd-actions">
            {usage.ladders.map(({ scope }) => (
              <Button key={scope.ladder} href={cardHref(original, scope)} variant="secondary" size="mono-md">
                {LADDER[scope.ladder]} statistics
              </Button>
            ))}
          </div>
        </>
      ),
    },
    usage?.with
      ? {
          label: 'Played with',
          stamp: usage.with.deck,
          body: (
            <WikiCards
              cards={usage.with.cards.map((other) => ({ ...other, image: CARD_IMAGE_URL(other.id) }))}
              perRow={3}
              caption={`What ${usage.with.deck} lists run most beside it, this season's deck that plays it most.`}
            />
          ),
        }
      : null,
    {
      label: 'Banlist history',
      stamp: 'TCG since 2002',
      body:
        banned >= 0 ? (
          <>
            <p className="text-ink-dim body">
              On {BANLISTS.filter((list) => statusOn(banned, list.index) !== 'U').length} of {BANLISTS.length} TCG
              Forbidden &amp; Limited Lists. Today:{' '}
              <b className={STATUS_TONE[statusOn(banned, current)].text}>{BAN_LABEL[statusOn(banned, current)]}</b>.
              Each cell is one list; open it to see everything that list changed.
            </p>
            <CardStrip card={banned} selected={current} />
            <div className="cd-actions">
              <Button href={cardPath(banned)} variant="secondary" size="mono-md">Full banlist history</Button>
              <Button href="/banlist-timeline" variant="secondary" size="mono-md">Every banlist</Button>
            </div>
          </>
        ) : (
          <p className="text-ink-dim body">
            This card has never been on a TCG Forbidden &amp; Limited List.{' '}
            <Link href="/banlist-timeline" className={LINK}>See every list since 2002</Link>.
          </p>
        ),
    },
    {
      label: 'Releases and errata',
      stamp: card.erratas.length ? count(card.erratas.length, 'earlier text') : 'No errata',
      body: (
        <>
          <FactGrid
            columns={2}
            items={[
              { label: 'OCG debut', value: releaseDate(card.released.ocg) },
              { label: 'TCG debut', value: releaseDate(debut) },
            ]}
          />
          {debut && debut !== card.released.tcg ? (
            <p className="text-ink-muted caption">
              The current wording shipped {releaseDate(card.released.tcg)}; the debut above is the date of the oldest
              text below.
            </p>
          ) : null}
          {card.erratas.map((errata) => (
            <div key={errata.id} className="flex flex-col gap-2.5 border border-line bg-surface-100 p-4.5">
              <p className="text-cyan-lift signal">
                {errata.date ? releaseDate(errata.date) : 'Date unknown'} · passcode {errata.id}
              </p>
              <p className="text-ink-dim body-sm">{errata.description}</p>
            </div>
          ))}
        </>
      ),
    },
    card.archetypes.length || card.supports.length
      ? {
          label: 'Archetypes',
          stamp: 'By name and by database tag',
          body: (
            <div className="flex flex-wrap gap-2.5">
              {card.archetypes.map((archetype) => (
                <Chip key={`is-${archetype}`} tone="gold">Member · {archetype}</Chip>
              ))}
              {card.supports.map((archetype) => (
                <Chip key={`supports-${archetype}`} tone="indigo">Supports · {archetype}</Chip>
              ))}
            </div>
          ),
        }
      : null,
    translations.length
      ? {
          label: 'Other languages',
          stamp: count(translations.length, 'translation'),
          body: (
            <div className={twMerge('grid gap-px border border-line bg-line', translations.length > 1 && 'sm:grid-cols-2')}>
              {translations.map(({ label, value }) => (
                <div key={label} className="bg-surface-100 px-4.5 py-4">
                  <p className="text-ink-muted signal-sm">{label}</p>
                  <p className="mt-2 text-ink body-strong">{value?.name}</p>
                  <p className="mt-2 whitespace-pre-line text-ink-dim body-sm">{value?.desc}</p>
                </div>
              ))}
            </div>
          ),
        }
      : null,
    card.alternateArts.length
      ? {
          label: 'Other artworks',
          stamp: count(card.alternateArts.length, 'artwork'),
          body: (
            <WikiCards
              perRow={4}
              cards={card.alternateArts.slice(0, 8).map((art) => ({ id: art, name: card.name, note: String(art), image: CARD_IMAGE_URL(art) }))}
            />
          ),
        }
      : null,
    mentions?.length
      ? {
          label: 'Mentioned in',
          stamp: count(mentions.length, 'article'),
          body: mentions.slice(0, 4).map(({ slug, title, summary, cover }) => (
            <WikiArticlePreview key={slug} slug={slug} article={{ slug, title, summary, cover: cover ? { src: cover.src, alt: '' } : undefined }} />
          )),
        }
      : null,
  ]

  return (
    <>
      <Header extra={<HeaderSearch />} />
      {/* Full width for the ground; the page itself keeps to --container-page so the Nitro rails clear it. */}
      <main data-clear-gutters className="flex min-h-dvh flex-col overflow-x-clip bg-space-000 pt-15 text-ink-dim">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Omega Wiki', item: `${SITE_URL}/wiki` },
              { '@type': 'ListItem', position: 2, name: card.name, item: `${SITE_URL}/wiki/card/${original}` },
            ],
          })}
        />
        <WikiArticleHeader
          className="cd-head"
          title={card.name}
          summary={summaryOf(card)}
          tags={tagsOf(card)}
          crumbs={[
            { label: 'Home', href: '/' },
            { label: 'Omega Wiki', href: '/wiki' },
            { label: 'Cards', href: '/wiki?tab=cards' },
          ]}
          meta={`Passcode ${card.id} · Card data from the Omega client`}
        />

        <div className="ar-after">
          <PageArt />
          <div className="ar-wrap cd-wrap cd-shell">
            <aside aria-label="Card facts" className="cd-side">
              {/* The whole printed card, at its original 421×614. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized and cached at the edge (`app/card-image`). */}
              <img src={CARD_SCAN_URL(card.imageId ?? card.id)} alt={`${card.name} card`} width={421} height={614} fetchPriority="high" className="cd-scan" />
              <WikiInfobox compact infobox={{ facts: facts(card) }} />
              <div className="cd-actions">
                <Button href="/deck-builder" variant="secondary">Open Deck Builder</Button>
                <CopyPasscode id={card.id} />
              </div>
              <AdBanner id="ad-aside" placement="aside" className="bg-transparent p-0" />
              {/* The column ends long before the sections: a half page fills it. */}
              <AdBanner id="ad-aside-tall" placement="tall" className="bg-transparent p-0" />
            </aside>

            <div className="cd-main">
              {card.id !== original ? (
                <p className="text-ink-dim body">
                  {card.alias ? 'This is an alternate artwork.' : 'This is the TCG print of a double-script card, which goes by its OCG passcode.'}{' '}
                  <Link href={`/wiki/card/${original}`} className={LINK}>
                    {card.alias ? 'See the original print' : 'See the OCG print'}
                  </Link>{' '}
                  for the canonical page.
                </p>
              ) : null}
              {card.ruleId ? (
                <p className="text-ink-dim body">
                  Always treated as <Link href={`/wiki/card/${card.ruleId}`} className={LINK}>{card.ruleId}</Link>.
                </p>
              ) : null}

              {sections
                .filter((section) => section !== null)
                .map(({ label, stamp, body }, i) => (
                  <Fragment key={label}>
                    <section aria-label={label} className="cd-sec">
                      <RailHead as="h2" num={String(i + 1).padStart(2, '0')} label={label} stamp={stamp} />
                      {body}
                    </section>
                    {i === 0 ? <AdVideo id="ad-video" /> : null}
                    {i === 1 ? <AdBanner id="ad-mid" placement="content" /> : null}
                  </Fragment>
                ))}
              <AdBanner id="ad-bottom" placement="content" />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

export default CardRoute
