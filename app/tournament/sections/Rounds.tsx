import Link from 'next/link'
import { PlayerLink } from '../PlayerLink'
import { useTranslations } from 'next-intl'
import { twMerge } from 'tailwind-merge'
import { Avatar, Chip, EmptyBox, RailHead, ResultPill } from '@omega-hub/ds'
import { LocalTime } from '@omega/profile/local-time'
import { TIME_24 } from '@omega/tournament/labels'
import { playerName } from '@omega/tournament/player'
import { isRunning } from '@utils/tournaments'
import type { Standing, TournamentMatch, TournamentRound, TournamentStats, TournamentSummary } from '@utils/types'
import { DashedMark, LiveMark, META, deckName } from '../helpers'

type T = ReturnType<typeof useTranslations<'Tournaments'>>
type Side = 'player1' | 'player2'
/** Standings by player id: names and, once it ends, decks. */
type Entrants = Map<string, Standing>

/** Past this many entrants the cross table stops reading as a table. */
const CROSS_MAX = 16

const other = (side: Side): Side => (side === 'player1' ? 'player2' : 'player1')

/** One duelist of a match: portrait, name, deck and who went first, the score and the result. */
const SideLine = ({ match, side, entrants, t }: { match: TournamentMatch; side: Side; entrants: Entrants; t: T }) => {
  const standing = entrants.get(match[side])
  const player = standing?.player
  const name = playerName(player, t('player.unknown'))
  const { outcome } = match
  const played = outcome !== 'unplayed'
  const lost = outcome === other(side)
  const deck = deckName(standing?.deck ?? null)
  const nameClass = twMerge('block truncate text-sm leading-5', lost ? 'font-medium text-ink-muted' : 'font-bold text-ink')

  return (
    <div className="grid grid-cols-[28px_minmax(0,1fr)_auto_22px] items-center gap-2.5 py-1.5">
      <Avatar name={name} src={player?.avatar} cosmetics={player?.cosmetics} size="sm" />
      <span className="min-w-0">
        {player ? (
          <Link href={`/profile/${player.id}`} className={twMerge(nameClass, 'hover:text-cyan')}>
            {name}
          </Link>
        ) : (
          <span className={nameClass}>{name}</span>
        )}
        {deck || match.first === side ? (
          <span className="flex gap-1.5 text-ink-muted caption">
            {deck ? <span className="truncate">{deck}</span> : null}
            {match.first === side ? (
              <span title={t('rounds.firstTitle')} className="shrink-0 text-azure-lift signal-sm">
                {t('rounds.first')}
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
      <span className={twMerge('stat', lost || !played ? 'text-ink-muted' : 'text-ink')}>{played ? match.score[side] : '–'}</span>
      {played ? <ResultPill result={outcome === 'draw' ? 'D' : lost ? 'L' : 'W'} /> : null}
    </div>
  )
}

/** A match: room and how it ended, then the winner over the loser. */
const MatchCard = ({ match, entrants, live, t }: { match: TournamentMatch; entrants: Entrants; live: boolean; t: T }) => {
  const played = match.outcome !== 'unplayed'
  const lead: Side = match.outcome === 'player2' ? 'player2' : 'player1'
  const three = match.games.length >= 3
  return (
    <article className={twMerge('cut notch px-4 py-3.5 [--cut:var(--cut-md)]', live && !played && '[--edge:var(--color-crimson-lift)]')}>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className={META}>
          {t('rounds.room', { room: match.room })}
          {match.endedAt && played ? (
            <>
              {' · '}
              {t('rounds.ended')} <LocalTime iso={match.endedAt} options={TIME_24} />
            </>
          ) : null}
        </span>
        {played ? (
          <span className={twMerge('signal-sm', three ? 'text-ember-lift' : 'text-ink-muted')}>
            {match.outcome === 'draw' ? t('rounds.draw') : three ? t('rounds.game3') : `${match.score[lead]} – ${match.score[other(lead)]}`}
          </span>
        ) : live ? (
          <LiveMark label={t('rounds.inPlay')} />
        ) : (
          <Chip>{t('rounds.unplayed')}</Chip>
        )}
      </div>
      <SideLine match={match} side={lead} entrants={entrants} t={t} />
      <div className="my-0.5 flex items-center gap-2.5">
        <span aria-hidden className="h-px flex-1 bg-line" />
        <span className={META}>{t('charts.vs')}</span>
        <span aria-hidden className="h-px flex-1 bg-line" />
      </div>
      <SideLine match={match} side={other(lead)} entrants={entrants} t={t} />
    </article>
  )
}

/** A round: its heading, a card per match and the bye. */
const Round = ({ round, final, entrants, live, t }: { round: TournamentRound; final: boolean; entrants: Entrants; live: boolean; t: T }) => (
  <section aria-label={t('rounds.round', { number: round.number })} className="flex min-w-0 flex-col gap-3">
    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
      <span aria-hidden className="text-gold stat text-[28px]">
        R{round.number}
      </span>
      <h3 className="m-0 text-lg leading-6 text-ink title">{final ? t('pairings.finalRound') : t('rounds.round', { number: round.number })}</h3>
      <span className={twMerge(META, 'ml-auto')}>
        {t('rounds.paired')} <LocalTime iso={round.startedAt} options={TIME_24} />
      </span>
    </div>
    {round.matches.map((match) => (
      <MatchCard key={match.room} match={match} entrants={entrants} live={live} t={t} />
    ))}
    {round.bye ? (
      <div className="flex items-center gap-2.5 border border-dashed border-line-mid bg-surface-100 px-4 py-3">
        <DashedMark label={t('standings.byeTag')} />
        <span className="truncate text-ink body-strong"><PlayerLink player={entrants.get(round.bye)?.player} /></span>
        <span className={twMerge(META, 'ml-auto shrink-0')}>{t('live.byePoints')}</span>
      </div>
    ) : null}
  </section>
)

/** Each duelist's result against each other, with the round it happened in. */
const CrossTable = ({ rounds, standings, live, t }: { rounds: TournamentRound[]; standings: Standing[]; live: boolean; t: T }) => {
  const against = (a: string, b: string) => {
    for (const round of rounds) {
      const match = round.matches.find((m) => (m.player1 === a && m.player2 === b) || (m.player1 === b && m.player2 === a))
      if (!match) continue
      if (match.outcome === 'unplayed') {
        if (live) return { result: 'live', round: round.number } as const
        continue
      }
      const side: Side = match.player1 === a ? 'player1' : 'player2'
      return { result: match.outcome === 'draw' ? 'D' : match.outcome === side ? 'W' : 'L', round: round.number } as const
    }
    return null
  }
  return (
    <section aria-label={t('pairings.crossTitle')} className="flex flex-col gap-4 pt-6">
      <RailHead num="02" label={t('pairings.crossTitle')} stamp={t('pairings.crossStamp')} as="h2" className="px-0" />
      <div className="overflow-x-auto">
        <table aria-label={t('pairings.crossTitle')} className="ot-matrix">
          <thead>
            <tr>
              <td className="bg-surface-200" />
              {standings.map(({ player }) => {
                const name = playerName(player, t('player.unknown'))
                return (
                  <th key={player.id} scope="col" title={name}>
                    <span className="mx-auto block max-w-30 truncate"><PlayerLink player={player} /></span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {standings.map(({ player }) => (
              <tr key={player.id}>
                <th scope="row"><PlayerLink player={player} /></th>
                {standings.map((col) => {
                  if (col.player.id === player.id) return <td key={col.player.id} data-result="self" />
                  const cell = against(player.id, col.player.id)
                  return (
                    <td key={col.player.id} data-result={cell?.result}>
                      {!cell ? null : cell.result === 'live' ? (
                        <LiveMark label={t('standings.live')} />
                      ) : (
                        <span className="inline-flex items-center gap-1.5">
                          <ResultPill result={cell.result} />
                          <span className={META}>R{cell.round}</span>
                        </span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

type RoundsProps = { tournament: TournamentSummary; rounds: TournamentRound[]; standings: Standing[]; stats: TournamentStats }

/** Every round side by side, a card per match, then who beat whom. */
export const Rounds = ({ tournament, rounds, standings, stats }: RoundsProps) => {
  const t = useTranslations('Tournaments')
  const current = rounds.at(-1)
  if (!current) return <EmptyBox title={t('rounds.empty')} />

  const entrants: Entrants = new Map(standings.map((standing) => [standing.player.id, standing]))
  // A stalled tournament is stuck: its unplayed matches are unplayed, not in play.
  const live = isRunning(tournament)
  const { played, total, games } = stats.matches

  return (
    <>
      <section aria-label={t('rounds.title')} className="flex flex-col gap-5">
        <RailHead
          num="01"
          label={t('rounds.title')}
          stamp={live ? t('rounds.liveStamp', { round: current.number, done: played, total }) : t('rounds.stamp', { rounds: rounds.length, matches: total, games })}
          as="h2"
          className="px-0"
        />
        <div className="grid items-start gap-6 min-[1101px]:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
          {rounds.map((round, i) => (
            <Round key={round.number} round={round} final={i + 1 === tournament.rounds} entrants={entrants} live={live} t={t} />
          ))}
        </div>
        <p className={twMerge(META, 'm-0 leading-4')}>
          <span className="text-azure-lift">{t('rounds.first')}</span> {t('pairings.firstLegend')} · {t('pairings.outcomeNote')}
        </p>
      </section>

      {standings.length <= CROSS_MAX ? <CrossTable rounds={rounds} standings={standings} live={live} t={t} /> : null}
    </>
  )
}
