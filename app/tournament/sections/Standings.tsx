import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { twMerge } from 'tailwind-merge'
import { Avatar, Button, Chip, EmptyBox, RailHead } from '@omega-hub/ds'
import { AdBanner } from '@omega/ads/ad-banner'
import { CardArt } from '@omega/card-art'
import { LocalTime } from '@omega/profile/local-time'
import { CopyButton } from '@omega/tournament/copy-deck'
import { TIME_24, formatRate, formatRecord } from '@omega/tournament/labels'
import { NodeTable, type NodeColumn } from '@omega/tournament/node-table'
import { knownName, playerName } from '@omega/tournament/player'
import { toYdke } from '@utils/deck/codecs/ydke'
import { isStalled } from '@utils/tournaments'
import type { Standing, TournamentDetail } from '@utils/types'
import { typesOf, zonesOf, type Cards } from '../cards'
import { FIGURE, META, RoundMark, SERIES, deckName, resultIn } from '../helpers'
import { DeckView } from './DeckView'
import { LiveNotes } from './LiveNotes'
import { StandingsTable } from './StandingsTable'

/** The deck-builder link for a decklist, or nothing when the list can't be encoded. */
const builderHref = (zones: ReturnType<typeof zonesOf>) => {
  try {
    return `/deck-builder?d=${encodeURIComponent(toYdke(zones))}&copy`
  } catch {
    return null
  }
}

/** A duelist's registered deck: whose and what, copy and open, then the cards. */
const DeckPanel = ({ standing, cards }: { standing: Standing; cards: Cards }) => {
  const t = useTranslations('Tournaments')
  const { player, deck, rank } = standing
  const name = playerName(player, t('player.unknown'))
  const lead = deck?.archetypes[0]
  const zones = deck ? zonesOf(deck) : null
  const types = zones ? typesOf(zones, cards) : null
  const builder = zones ? builderHref(zones) : null

  return (
    <section aria-label={t('standings.decklist', { rank: t('record.rank', { rank }) })} className="cut notch [--cut:var(--cut-lg)]">
      <div className="relative flex flex-wrap items-center gap-4 border-b border-line p-4 min-[721px]:px-6 min-[721px]:py-5">
        {lead ? (
          <span aria-hidden className="absolute inset-y-px right-px w-[55%] mask-[linear-gradient(90deg,transparent,#000_70%)] opacity-32 grayscale clip-notch-lg">
            <CardArt art={{ id: lead.art, name: lead.name }} alt="" sizes="640px" className="size-full" />
          </span>
        ) : null}
        <Avatar name={name} src={player.avatar} cosmetics={player.cosmetics} size="lg" />
        <div className="relative flex min-w-50 flex-1 flex-col gap-1.5">
          <span className="text-ink-dim signal-sm">{t('standings.decklist', { rank: t('record.rank', { rank }) })}</span>
          <h3 className="m-0 text-ink display-2">
            {deckName(deck) ?? t('standings.noArchetype')}{' '}
            <span className="text-lg font-medium text-ink-dim">
              {t('standings.by')}{' '}
              <Link href={`/profile/${player.id}`} className="text-ink hover:text-cyan">
                {name}
              </Link>
            </span>
          </h3>
          {/* Otherwise the list's own bar has them. */}
          {zones && !types?.known ? (
            <span className="text-ink-dim signal-sm">
              {t('standings.counts', { main: zones.main.length, extra: zones.extra.length, side: zones.side.length })}
            </span>
          ) : null}
          {deck && deck.archetypes.length > 1 ? (
            <span className="flex flex-wrap gap-2 pt-1">
              {deck.archetypes.map((archetype, i) => (
                <Chip key={archetype.name} className="text-ink">
                  <span aria-hidden className="size-2 shrink-0" style={{ background: SERIES[i] }} />
                  {archetype.name} · {archetype.cards}
                </Chip>
              ))}
            </span>
          ) : null}
        </div>
        {deck ? (
          <div className="relative flex flex-wrap gap-2.5">
            <CopyButton value={deck.code} label={t('standings.copyCode')} icon="copy" />
            {builder ? (
              <Button href={builder} variant="secondary">
                {t('deck.openBuilder')}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {zones && types ? (
        <div className="p-4 min-[721px]:px-6 min-[721px]:py-5">
          <DeckView deck={zones} cards={cards} types={types} />
        </div>
      ) : (
        <p className="m-0 p-4 text-ink-dim body-sm min-[721px]:px-6 min-[721px]:py-5">{t('standings.deckUnavailable')}</p>
      )}
    </section>
  )
}

/**
 * The standings: rank, duelist, a mark per round, deck, record, tiebreakers, points. Finished, a row opens its
 * decklist under the table. While it runs the API holds the lists back, so a duelist links to their profile instead.
 */
export const Standings = ({ detail, cards, now }: { detail: TournamentDetail; cards: Cards; now: string }) => {
  const t = useTranslations('Tournaments')
  const locale = useLocale()
  const { tournament, standings, rounds } = detail
  // `live` is the data: decks held back, names link out. `running` is whether anything is still being played.
  const live = tournament.status === 'live'
  const stalled = isStalled(tournament)
  const running = live && !stalled
  if (!standings.length) return <EmptyBox title={t('standings.empty')} />

  const marks = { bye: t('standings.byeTag'), live: t('standings.live'), unplayed: t('rounds.unplayed'), none: t('standings.none') }
  const label = t(stalled ? 'standings.stalled' : live ? 'standings.now' : 'standings.label')

  const columns: NodeColumn[] = [
    { key: 'rank', label: t('standings.rank'), width: 56 },
    { key: 'duelist', label: t('standings.duelist') },
    { key: 'rounds', label: rounds.map((round) => `R${round.number}`).join(' · ') },
    { key: 'deck', label: t('standings.deck') },
    { key: 'record', label: t('stats.record'), numeric: true },
    { key: 'omw', label: t('standings.omw'), numeric: true },
    { key: 'oomw', label: t('standings.oomw'), numeric: true },
    { key: 'points', label: t('standings.points'), numeric: true },
  ]

  const rows = standings.map((standing) => {
    const { rank, player, points, deck, tiebreakers, dropped } = standing
    const name = playerName(player, t('player.unknown'))
    const deckLabel = deckName(deck)
    const nameClass = knownName(player) ? 'text-ink body-strong' : 'text-ink-muted body-strong'
    return {
      id: player.id,
      cells: {
        rank: <span className={twMerge('stat text-[22px]', rank === 1 ? 'text-gold' : 'text-ink')}>{rank}</span>,
        duelist: (
          <span className="flex items-center gap-3">
            {/* The name follows: the portrait would only repeat it. */}
            <span aria-hidden className="flex">
              <Avatar name={name} src={player.avatar} cosmetics={player.cosmetics} size="sm" />
            </span>
            <span className="flex min-w-0 flex-col">
              {live ? (
                <Link href={`/profile/${player.id}`} className={twMerge(nameClass, 'hover:text-cyan')}>
                  {name}
                </Link>
              ) : (
                <span className={nameClass}>{name}</span>
              )}
              {player.handle ? <span className="font-mono text-xs text-ink-muted">{player.handle}</span> : null}
            </span>
            {dropped ? <Chip>{t('standings.dropped')}</Chip> : null}
          </span>
        ),
        rounds: (
          <span className="flex gap-1">
            {rounds.map((round) => (
              <RoundMark key={round.number} result={resultIn(round, player.id, running)} labels={marks} />
            ))}
          </span>
        ),
        deck: live ? (
          <span className="text-ink-muted italic">{t('standings.deckHidden')}</span>
        ) : (
          <span className={deckLabel ? 'font-medium text-ink' : 'text-ink-muted'}>{deckLabel ?? t('standings.noArchetype')}</span>
        ),
        record: <span className={twMerge(FIGURE, 'text-ink')}>{formatRecord(standing)}</span>,
        omw: <span className={FIGURE}>{formatRate(tiebreakers.opponentsMatchWin, locale)}</span>,
        oomw: <span className={FIGURE}>{formatRate(tiebreakers.opponentsOpponentsMatchWin, locale)}</span>,
        points: <span className="stat text-xl text-ink">{points}</span>,
      },
      deck: live ? null : <DeckPanel standing={standing} cards={cards} />,
    }
  })

  const after = (
    <>
      <p className={twMerge(META, 'm-0 leading-4')}>{stalled ? t('standings.stalledNote') : live ? t('standings.liveNote') : `${t('standings.pickNote')} · ${t('standings.note')}`}</p>
      <AdBanner id="ad-mid" placement="band" />
    </>
  )

  return (
    <section aria-label={label} className="flex flex-col gap-4">
      <RailHead
        num="01"
        label={label}
        stamp={
          running ? (
            <>
              {t('list.live.updated')} <LocalTime iso={now} options={TIME_24} /> · {t('live.standingsStamp')}
            </>
          ) : (
            t('standings.stamp')
          )
        }
        as="h2"
        className="px-0"
      />
      {live ? (
        <>
          <NodeTable columns={columns} rows={rows.map(({ id, cells }) => ({ id, cells }))} label={label} className="min-w-215" />
          {after}
          <EmptyBox title={t('standings.hiddenTitle')}>{t('standings.hiddenNote')}</EmptyBox>
          {running ? <LiveNotes detail={detail} /> : null}
        </>
      ) : (
        <StandingsTable columns={columns} rows={rows} label={label}>
          {after}
        </StandingsTable>
      )}
    </section>
  )
}
