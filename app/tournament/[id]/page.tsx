import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import TournamentPage from '@app/tournament'
import { cardsByIds } from '@utils/cards'
import { log } from '@utils/log'
import { pageMetadata } from '@utils/metadata'
import { knownName } from '@omega/tournament/player'
import { getTournament, isRunning } from '@utils/tournaments'
import type { TournamentDetail } from '@utils/types'
import { joinCards, type Cards } from '../cards'
import { tabOf } from '../TournamentTabs'

type TournamentRouteProps = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string | string[] }>
}

export async function generateMetadata({ params }: TournamentRouteProps) {
  const { id } = await params
  const [detail, t] = await Promise.all([getTournament(id), getTranslations('Tournaments.detailMeta')])

  if (!detail) return pageMetadata({ title: t('notFound'), path: `/tournament/${id}`, noIndex: true })

  const { tournament } = detail
  const live = tournament.status === 'live'
  const winner = knownName(tournament.winner)
  const values = {
    format: tournament.format,
    banlist: tournament.banlist,
    players: tournament.players,
    rounds: tournament.rounds,
    winner: winner ?? '',
  }

  return pageMetadata({
    title: t('title', { format: tournament.format, id: tournament.id }),
    path: `/tournament/${tournament.id}`,
    // A stalled one isn't played any more, and its decklists stay hidden: it gets its own words.
    description: t(tournament.stalled && live ? 'descriptionStalled' : live ? 'descriptionLive' : winner ? 'descriptionWon' : 'descriptionOpen', values),
    // A running page changes every few minutes: let crawlers index the finished version. A stalled one never changes.
    noIndex: isRunning(tournament),
  })
}

/**
 * Every card of the decklists and the card tables. Their types, levels and scans come from `/cards`; when it
 * fails the cards keep their names and the lists show only scans.
 */
const cardsOf = async ({ standings, stats }: TournamentDetail): Promise<Cards> => {
  const entries = [
    ...standings.flatMap(({ deck }) => (deck ? [...deck.main, ...deck.extra, ...deck.side] : [])),
    ...stats.cards.main,
    ...stats.cards.extra,
  ]
  if (!entries.length) return {}
  try {
    return joinCards(entries, await cardsByIds(entries.map((card) => card.id)))
  } catch (error) {
    log('error', 'API_ERROR', { call: 'GET /cards?id=', page: '/tournament/:id', err: error })
    return joinCards(entries, new Map())
  }
}

/** When the API was read: the live page shows it. */
const clock = () => new Date().toISOString()

const TournamentRoute = async ({ params, searchParams }: TournamentRouteProps) => {
  const [{ id }, q] = await Promise.all([params, searchParams])
  const detail = await getTournament(id)
  if (!detail) notFound()

  const live = detail.tournament.status === 'live'
  const tab = tabOf(q.tab)
  // Decks are held back while live, and the rounds show no cards: nothing to join.
  const cards = live || tab === 'rounds' ? {} : await cardsOf(detail)
  return <TournamentPage detail={detail} cards={cards} tab={tab} now={clock()} />
}

export default TournamentRoute
