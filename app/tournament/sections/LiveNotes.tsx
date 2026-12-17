import { useLocale, useTranslations } from 'next-intl'
import { Panel } from '@omega-hub/ds'
import { banlistLabel, cardPoolYear } from '@omega/tournament/labels'
import { PlayerLink } from '../PlayerLink'
import { roundState } from '@omega/tournament/round-state'
import type { Standing, TournamentDetail, TournamentMatch } from '@utils/types'
import { rosterOf } from '../helpers'

type Scenario = { winner: string; rank: number; points: number; tie: { ids: string[]; points: number; rank: number } | null }

/**
 * What each pending match of the last round does to the top of the table, on points alone: the winner's new
 * place, and the biggest tie it leaves for the tiebreakers to settle. A draw isn't projected.
 */
const scenariosOf = (pending: TournamentMatch[], standings: Standing[]): Scenario[] =>
  pending.flatMap((match) =>
    (['player1', 'player2'] as const).map((side) => {
      const winner = match[side]
      const points = new Map(standings.map((standing) => [standing.player.id, standing.points]))
      points.set(winner, (points.get(winner) ?? 0) + 3)
      const sorted = [...points.entries()].sort((a, b) => b[1] - a[1])
      const own = points.get(winner) ?? 0
      const groups = new Map<number, string[]>()
      for (const [id, pts] of sorted) if (id !== winner) groups.set(pts, [...(groups.get(pts) ?? []), id])
      const tie = [...groups.entries()].filter(([, ids]) => ids.length >= 2).sort((a, b) => b[1].length - a[1].length || b[0] - a[0])[0]
      return {
        winner,
        rank: sorted.filter(([, pts]) => pts > own).length + 1,
        points: own,
        tie: tie ? { ids: tie[1], points: tie[0], rank: sorted.filter(([, pts]) => pts > tie[0]).length + 1 } : null,
      }
    }),
  )

/** Under the live standings: what the last match still decides, and how the tournament runs. */
export const LiveNotes = ({ detail }: { detail: TournamentDetail }) => {
  const t = useTranslations('Tournaments')
  const locale = useLocale()
  const { tournament, standings, rounds } = detail
  const roster = rosterOf(standings)
  const { final, pending } = roundState(rounds, tournament.rounds)
  // Each match is projected on its own, so with two still running every "takes 1st" could be wrong.
  const scenarios = final && pending.length === 1 ? scenariosOf(pending, standings) : []
  const year = cardPoolYear(tournament.cardPool)
  const list = new Intl.ListFormat(locale, { type: 'conjunction' })

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] items-start gap-6">
      {scenarios.length ? (
        <Panel title={t('live.decides')}>
          <ul className="flex flex-col gap-2.5">
            {scenarios.map((scenario) => {
              const winner = () => <PlayerLink player={roster.get(scenario.winner)} />
              const tied = () => list.formatToParts(scenario.tie?.ids ?? []).map((part) =>
                part.type === 'element' ? <PlayerLink key={part.value} player={roster.get(part.value)} /> : part.value,
              )
              return (
                <li key={scenario.winner} className="flex flex-col gap-1 border border-line bg-surface-200 p-3.5">
                  <span className="text-ink-muted signal-sm">{t.rich('live.ifWins', { winner })}</span>
                  <span className="text-ink body-strong">{t.rich('live.takes', { winner, rank: t('record.rank', { rank: scenario.rank }), points: scenario.points })}</span>
                  {scenario.tie ? (
                    <span className="text-ink-dim body-sm">
                      {t.rich('live.tie', { tied, points: scenario.tie.points, rank: t('record.rank', { rank: scenario.tie.rank }) })}
                    </span>
                  ) : null}
                </li>
              )
            })}
          </ul>
          <p className="mt-3 mb-0 text-ink-muted caption">{t('live.projected')}</p>
        </Panel>
      ) : null}

      <Panel title={t('detail.ran.title')}>
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-4.5 text-ink-dim body-sm">
          <li>{t('detail.ran.swiss', { rounds: tournament.rounds })}</li>
          <li>{t('detail.ran.decks', { banlist: banlistLabel(tournament) })}</li>
          {year ? <li>{t('detail.ran.cardPool', { year })}</li> : null}
          <li>{t('detail.ran.engine')}</li>
        </ul>
      </Panel>
    </div>
  )
}
