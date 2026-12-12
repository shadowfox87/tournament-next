import { useTranslations } from 'next-intl'
import { Breadcrumbs, CharacterLine, StatGrid, type Stat } from '@omega-hub/ds'
import { AdBanner } from '@omega/ads/ad-banner'
import { LocalTime } from '@omega/profile/local-time'
import { TIME_24, formatDuration } from '@omega/tournament/labels'
import { LiveRefresh } from '@omega/tournament/live-refresh'
import { PageAfter, PageMark } from '@omega/tournament/page-art'
import { playerName } from '@omega/tournament/player'
import { roundState } from '@omega/tournament/round-state'
import { Footer } from '@ui/footer'
import { Header } from '@ui/header'
import { isStalled } from '@utils/tournaments'
import type { TournamentDetail } from '@utils/types'
import { Banner } from './Banner'
import type { Cards } from './cards'
import { Rounds } from './sections/Rounds'
import { Standings } from './sections/Standings'
import { Stats } from './sections/Stats'
import { TournamentTabs, type Tab } from './TournamentTabs'

const SHELL = 'relative mx-auto flex w-full max-w-page flex-col gap-6 px-gutter'

type TournamentPageProps = {
  detail: TournamentDetail
  cards: Cards
  tab: Tab
  /** When the API was read, ISO: the live page's clock. */
  now: string
}

/** KurAI on where the rounds are, or on how the winner got there. A quip: every fact in it is on the page. */
const HostLine = ({ detail: { tournament, standings, rounds } }: { detail: TournamentDetail }) => {
  const t = useTranslations('Tournaments')
  if (isStalled(tournament)) {
    const { current } = roundState(rounds, tournament.rounds)
    return (
      <CharacterLine character="kurai" mood="think" compact stamp={t('status.stalled')} className="max-w-190">
        {t('list.host.stalled', { round: current?.number ?? 0 })}
      </CharacterLine>
    )
  }
  if (tournament.status === 'live') {
    const { current, phase } = roundState(rounds, tournament.rounds)
    return (
      <CharacterLine character="kurai" mood="think" compact stamp={t('status.live')} className="max-w-190">
        {t(`list.host.${phase}`, { round: current?.number ?? 0 })}
      </CharacterLine>
    )
  }

  const [champion] = standings
  if (!champion) return null
  const { id } = champion.player
  const name = playerName(champion.player, t('player.unknown'))
  const matches = rounds.flatMap((round) => round.matches).filter((match) => match.player1 === id || match.player2 === id)
  const dropped = matches.some((match) => match.games.some((game) => game.winner !== (match.player1 === id ? 'player1' : 'player2')))
  const line = champion.loses || champion.draws ? 'first' : dropped || !matches.length ? 'undefeated' : 'sweep'
  return (
    <CharacterLine character="kurai" mood="trophy" compact stamp={t('page.host.winner', { name })} className="max-w-190">
      {t(`page.host.${line}`, { name })}
    </CharacterLine>
  )
}

const TournamentPage = ({ detail, cards, tab, now }: TournamentPageProps) => {
  const t = useTranslations('Tournaments')
  const { tournament, standings, rounds, stats } = detail
  const { players, startedAt, endedAt } = tournament
  const { matches } = stats
  const live = tournament.status === 'live'
  // Stuck for good: still `live` in the data (decks held back), but nothing is in play and nothing to poll.
  const stalled = isStalled(tournament)
  const { current, pending } = roundState(rounds, tournament.rounds)
  const dropped = standings.filter((standing) => standing.dropped).length

  const facts: Stat[] = [
    { label: t('detail.facts.players'), value: players, hint: dropped ? t('detail.facts.dropped', { count: dropped }) : t('detail.facts.noDrops') },
    live
      ? {
          label: t('page.round'),
          value: `${current?.number ?? 0}/${tournament.rounds}`,
          hint: current ? (
            <>
              {t('rounds.paired')} <LocalTime iso={current.startedAt} options={TIME_24} />
            </>
          ) : (
            t('live.waitingFirst')
          ),
        }
      : { label: t('detail.facts.rounds'), value: tournament.rounds, hint: t('detail.facts.noTopCut') },
    {
      label: t('detail.facts.matches'),
      value: `${matches.played}/${matches.total}`,
      hint:
        live && !stalled && pending.length
          ? t('page.inPlay', { count: pending.length })
          : (!live || stalled) && matches.unplayed
            ? t('detail.facts.unplayed', { count: matches.unplayed })
            : t('detail.facts.allPlayed'),
    },
    { label: t('stats.games'), value: matches.games, hint: t('page.gameThree', { count: matches.threeGameMatches }) },
    stalled
      ? { label: t('page.length'), value: '—', hint: t('status.stalled') }
      : live
      ? {
          label: t('page.running'),
          value: formatDuration(startedAt, now),
          hint: (
            <>
              {t('page.since')} <LocalTime iso={startedAt} options={TIME_24} />
            </>
          ),
        }
      : {
          label: t('page.length'),
          value: endedAt ? formatDuration(startedAt, endedAt) : '—',
          hint: (
            <>
              <LocalTime iso={startedAt} options={TIME_24} /> – {endedAt ? <LocalTime iso={endedAt} options={TIME_24} /> : '…'}
            </>
          ),
        },
  ]

  return (
    <>
      <Header />
      <main data-clear-gutters className="flex min-h-dvh flex-col overflow-x-hidden pt-16 pb-18">
        {live && !stalled ? <LiveRefresh /> : null}
        <div className={`${SHELL} isolate pt-6`}>
          <PageMark />
          <Breadcrumbs label={t('detail.breadcrumb')} items={[{ label: t('detail.breadcrumbRoot'), href: '/tournaments' }, { label: `#${tournament.id}` }]} />
          <Banner detail={detail} now={now} />
          {/* Five cells: on a phone's two columns the last one takes the row; on a tablet a "2h 28m" needs smaller figures. */}
          <StatGrid
            items={facts}
            columns={facts.length}
            className="max-[719px]:[&>:last-child]:col-span-2 min-[720px]:max-[1000px]:[&_.stat-lg]:text-[26px]"
          />
          <HostLine detail={detail} />
          <AdBanner id="ad-top" placement="band" />
          <TournamentTabs id={tournament.id} tab={tab} counts={{ standings: standings.length, rounds: rounds.length }} />
        </div>

        <PageAfter>
          <div className={`${SHELL} pt-8`}>
            {tab === 'rounds' ? (
              <Rounds tournament={tournament} rounds={rounds} standings={standings} stats={stats} />
            ) : tab === 'stats' ? (
              <Stats tournament={tournament} stats={stats} standings={standings} cards={cards} live={live} />
            ) : (
              <Standings detail={detail} cards={cards} now={now} />
            )}
            {/* The standings carry theirs between the table and the decklist. */}
            {tab === 'standings' ? null : <AdBanner id="ad-bottom" placement="content" />}
          </div>
        </PageAfter>
      </main>
      <Footer />
    </>
  )
}

export default TournamentPage
