// A server component, like the other tabs. TopCutCard is the one client leaf.
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { twMerge } from 'tailwind-merge'
import { EmptyBox, Panel, RailHead, StatGrid } from '@omega-hub/ds'
import { formatRate, formatRecord } from '@omega/tournament/labels'
import { NodeTable } from '@omega/tournament/node-table'
import { TopCutCard } from '@omega/tournament/top-cut-card'
import type { ArchetypeStat, CardStat, MatchupStat, Standing, TournamentStats, TournamentSummary } from '@utils/types'
import type { Cards } from '../cards'
import { FIGURE, FRAME_BG, META, SERIES } from '../helpers'

/** Top 8 by final rank; Top 4 under 16 entrants, where a Top 8 is half the field. */
const topCutOf = (players: number) => (players < 16 ? 4 : 8)

/** Games won and lost by the decks running a card; draws only when there are any. */
const gamesRecord = ({ wins, loses, draws }: CardStat) => `${wins}–${loses}${draws ? `–${draws}` : ''}`

/** `rec[a|b]` from `a`'s side, filled both ways so the matrix reads from either row. */
const recordsOf = (matchups: MatchupStat[]) => {
  const rec = new Map<string, { wins: number; loses: number; draws: number }>()
  for (const m of matchups) {
    rec.set(`${m.archetype}|${m.opponent}`, m)
    if (!rec.has(`${m.opponent}|${m.archetype}`)) rec.set(`${m.opponent}|${m.archetype}`, { wins: m.loses, loses: m.wins, draws: m.draws })
  }
  return rec
}

type BarProps = {
  label: string
  /** 0 to 1; `null` draws no bar. */
  value: number | null
  color: string
  figure: string
  note: string
  /** A tick at 50%. */
  half?: boolean
}

/** A name, its bar on a 0–100% track, then the figure and what it's out of. */
const Bar = ({ label, value, color, figure, note, half }: BarProps) => (
  <li className="grid grid-cols-[90px_minmax(0,1fr)_84px] items-center gap-3 min-[721px]:grid-cols-[120px_minmax(0,1fr)_128px]">
    <span title={label} className="truncate text-ink text-sm leading-5 font-bold">
      {label}
    </span>
    <span aria-hidden className="relative h-2.5 bg-surface-200">
      {value === null ? null : <span className="absolute inset-y-0 left-0 rounded-r-xs" style={{ width: `${Math.max(value * 100, 1)}%`, background: color }} />}
      {half ? <span className="absolute -inset-y-1 left-1/2 w-px bg-line-strong" /> : null}
    </span>
    <span className="flex flex-wrap items-baseline justify-end gap-x-2 text-right">
      <span className="text-ink stat text-sm">{figure}</span>
      <span className={META}>{note}</span>
    </span>
  </li>
)

type CardTableProps = {
  rows: CardStat[]
  cards: Cards
  players: number
  /** Copies and side-deck columns, for the main deck. */
  zones?: boolean
  label: string
}

const CardTable = ({ rows, cards, players, zones, label }: CardTableProps) => {
  const t = useTranslations('Tournaments')
  return (
    <NodeTable
      columns={[
        { key: 'card', label: t('stats.card'), strong: true },
        { key: 'decks', label: t('charts.inDecks'), numeric: true },
        ...(zones
          ? [
              { key: 'copies', label: t('stats.copies'), numeric: true },
              { key: 'side', label: t('standings.side'), numeric: true },
            ]
          : []),
        { key: 'games', label: t('stats.gamesRecord'), numeric: true },
      ]}
      rows={rows.map((card) => {
        const frame = cards[card.id]?.frame
        return {
          id: card.id,
          cells: {
            card: (
              <span className="flex items-center gap-2.5">
                <span aria-hidden className={twMerge('h-3.5 w-2.5 shrink-0 outline -outline-offset-1 outline-line-strong', frame ? FRAME_BG[frame] : 'bg-surface-400')} />
                <Link href={`/wiki/card/${card.id}`} className="text-ink hover:text-cyan">
                  {card.name ?? t('stats.fallbackName', { id: card.id })}
                </Link>
              </span>
            ),
            decks: (
              <span className={twMerge(FIGURE, 'text-ink')}>
                {card.decks}/{players}
              </span>
            ),
            copies: <span className={twMerge(FIGURE, 'text-ink')}>{card.copies}</span>,
            side: <span className={FIGURE}>{card.side.decks}</span>,
            games: <span className={twMerge(FIGURE, 'text-ink')}>{gamesRecord(card)}</span>,
          },
        }
      })}
      label={label}
      className={zones ? 'min-w-160' : 'min-w-140'}
    />
  )
}

type StatsProps = { tournament: TournamentSummary; stats: TournamentStats; standings: Standing[]; cards: Cards; live: boolean }

/** `live`: the API holds back decklists until the end, so archetypes, matchups and cards are empty. */
export const Stats = ({ tournament, stats, standings, cards: lookup, live }: StatsProps) => {
  const t = useTranslations('Tournaments')
  const locale = useLocale()
  const { players } = tournament
  const { matches, archetypes, matchups, cards } = stats
  const play = matches.onThePlay
  const rate = (value: number | null) => formatRate(value, locale)
  const unclassified = players - archetypes.reduce((sum, row) => sum + row.players, 0)
  const top = topCutOf(players)
  const cut = standings.filter((standing) => standing.rank <= top)
  const topShare = (row: ArchetypeStat) => (cut.length ? cut.filter((standing) => standing.deck?.archetype === row.archetype).length / cut.length : 0)
  const showConversion = !live && archetypes.some((row) => topShare(row) > 0)
  const rec = recordsOf(matchups)

  // Sections are numbered in the order they appear; an empty one is left out.
  const sections = [archetypes.length && 'meta', cards.main.length && 'main', cards.extra.length && 'extra', matchups.length && 'matchups', play.games && 'first'].filter(Boolean)
  const num = (key: string) => String(sections.indexOf(key) + 1).padStart(2, '0')

  return (
    <div className="flex flex-col gap-10">
      <StatGrid
        items={[
          { label: t('stats.played'), value: `${matches.played}/${matches.total}`, hint: t('stats.playedHint', { unplayed: matches.unplayed, draws: matches.draws }) },
          { label: t('stats.games'), value: matches.games, hint: t('stats.gamesHint', { count: matches.threeGameMatches }) },
          {
            label: t('stats.onThePlay'),
            value: play.games ? rate(play.wins / play.games) : '—',
            hint: t('stats.onThePlayHint', { wins: play.wins, games: play.games }),
          },
          {
            label: t('stats.archetypes'),
            value: live ? '—' : archetypes.length,
            hint: live ? t('standings.deckHidden') : unclassified ? t('stats.archetypesHint', { count: unclassified }) : t('stats.allClassified'),
          },
        ]}
      />

      {live ? (
        <EmptyBox title={t('stats.hiddenTitle')}>{t('stats.hiddenNote')}</EmptyBox>
      ) : archetypes.length ? (
        <section aria-label={t('stats.metagame')} className="flex flex-col gap-6">
          <RailHead num={num('meta')} label={t('stats.metagame')} stamp={t('stats.metagameStamp', { count: players })} as="h2" className="px-0" />
          <div className="grid items-start gap-6 min-[1101px]:grid-cols-2">
            <Panel title={t('stats.share')} meta={t('stats.shareSub')}>
              <ul className="flex flex-col gap-3.5">
                {archetypes.map((row, i) => (
                  <Bar
                    key={row.archetype}
                    label={row.archetype}
                    value={row.share}
                    color={SERIES[i % SERIES.length]!}
                    figure={rate(row.share)}
                    note={t('stats.of', { count: row.players, total: players })}
                  />
                ))}
              </ul>
            </Panel>
            <Panel title={t('charts.winRate')} meta={t('charts.winRateSub')}>
              <ul className="flex flex-col gap-3.5">
                {archetypes.map((row) => (
                  <Bar
                    key={row.archetype}
                    label={row.archetype}
                    value={row.winRate}
                    color={(row.winRate ?? 0) >= 0.5 ? 'var(--color-win)' : 'var(--color-loss)'}
                    figure={rate(row.winRate)}
                    note={formatRecord(row)}
                    half
                  />
                ))}
              </ul>
            </Panel>
            {showConversion ? (
              <Panel
                title={t('charts.fieldVsTop', { top })}
                meta={
                  <>
                    <span className="text-line-strong">■</span> {t('stats.field')} <span className="pl-2 text-gold">■</span> {t('stats.topCut', { top })}
                  </>
                }
                className="min-[1101px]:col-span-2"
              >
                <ul className="grid gap-x-10 gap-y-3.5 min-[1101px]:grid-cols-2">
                  {archetypes.map((row) => {
                    const share = topShare(row)
                    const over = share > row.share
                    // A 100% bar stops short of its figure's width.
                    const width = (value: number) => ({ width: `calc((100% - 64px) * ${value})` })
                    return (
                      <li key={row.archetype} className="grid grid-cols-[90px_minmax(0,1fr)] items-center gap-3 min-[721px]:grid-cols-[120px_minmax(0,1fr)]">
                        <span title={row.archetype} className="truncate text-sm leading-5 font-bold text-ink">
                          {row.archetype}
                        </span>
                        <span className="flex flex-col gap-1">
                          <span className="flex items-center gap-2">
                            <span aria-hidden className="h-2 min-w-0.5 rounded-r-xs bg-line-strong" style={width(row.share)} />
                            <span className={META}>{rate(row.share)}</span>
                          </span>
                          <span className="flex items-center gap-2">
                            <span aria-hidden className={twMerge('h-2 min-w-0.5 rounded-r-xs', over ? 'bg-gold' : 'bg-surface-400')} style={width(share)} />
                            <span className={twMerge(META, over && 'text-gold')}>{rate(share)}</span>
                          </span>
                        </span>
                      </li>
                    )
                  })}
                </ul>
                <p className="mt-4 mb-0 text-ink-muted caption">{t('stats.conversionNote', { top })}</p>
              </Panel>
            ) : null}
          </div>
        </section>
      ) : (
        <EmptyBox title={t('stats.noArchetypes')} />
      )}

      {!live && standings.some((standing) => standing.rank <= top && standing.deck) ? (
        <TopCutCard tournament={tournament} standings={standings} archetypes={archetypes} top={top} />
      ) : null}

      {cards.main.length ? (
        <section aria-label={t('stats.topCards')} className="flex flex-col gap-4">
          <RailHead num={num('main')} label={t('stats.topCards')} stamp={t('stats.cardsStamp')} as="h2" className="px-0" />
          <CardTable rows={cards.main.slice(0, 10)} cards={lookup} players={players} label={t('stats.topCards')} zones />
          <p className="m-0 max-w-190 text-ink-muted caption">{t('charts.readingBody')}</p>
        </section>
      ) : null}

      {cards.extra.length ? (
        <section aria-label={t('stats.topExtra')} className="flex flex-col gap-4">
          <RailHead num={num('extra')} label={t('stats.topExtra')} stamp={t('stats.cardsStamp')} as="h2" className="px-0" />
          <CardTable rows={cards.extra.slice(0, 5)} cards={lookup} players={players} label={t('stats.topExtra')} />
        </section>
      ) : null}

      {matchups.length ? (
        <section aria-label={t('stats.matchups')} className="flex flex-col gap-4">
          <RailHead num={num('matchups')} label={t('stats.matchups')} stamp={t('charts.matchupsStamp')} as="h2" className="px-0" />
          <div className="overflow-x-auto">
            <table aria-label={t('stats.matchups')} className="ot-matrix">
              <thead>
                <tr>
                  <td className="bg-surface-200 text-ink-muted signal-sm">{t('charts.vs')}</td>
                  {archetypes.map((col) => (
                    <th key={col.archetype} scope="col" title={col.archetype}>
                      <span className="mx-auto block max-w-30 truncate">{col.archetype}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {archetypes.map((row) => (
                  <tr key={row.archetype}>
                    <th scope="row">{row.archetype}</th>
                    {archetypes.map((col) => {
                      if (col.archetype === row.archetype) return <td key={col.archetype} data-result="self" />
                      const cell = rec.get(`${row.archetype}|${col.archetype}`)
                      if (!cell) return <td key={col.archetype} />
                      const result = cell.wins > cell.loses ? 'W' : cell.wins < cell.loses ? 'L' : 'D'
                      return (
                        <td key={col.archetype} data-result={result}>
                          <span className={twMerge('stat text-sm whitespace-nowrap', result === 'W' ? 'text-win' : result === 'L' ? 'text-loss' : 'text-draw')}>
                            {cell.wins}–{cell.loses}
                            {cell.draws ? `–${cell.draws}` : ''}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-4">
            <span className={META}>
              <span className="text-win">■</span> {t('charts.rowWon')}
            </span>
            <span className={META}>
              <span className="text-loss">■</span> {t('charts.rowLost')}
            </span>
            <span className={META}>
              <span className="text-draw">■</span> {t('charts.split')}
            </span>
            <span className={META}>{t('charts.neverMet')}</span>
          </div>
        </section>
      ) : null}

      {play.games ? (
        <section aria-label={t('stats.turnOrder')} className="flex flex-col gap-4">
          <RailHead num={num('first')} label={t('stats.turnOrder')} stamp={t('charts.firstStamp', { games: play.games })} as="h2" className="px-0" />
          <Panel label={t('stats.turnOrder')}>
            <div className="flex flex-wrap justify-between gap-3 text-ink signal">
              <span>
                {t('stats.goingFirst')} · {rate(play.wins / play.games)}
              </span>
              <span>
                {rate(1 - play.wins / play.games)} · {t('stats.goingSecond')}
              </span>
            </div>
            <div aria-hidden className="my-3 flex h-3 gap-0.5">
              <span className="rounded-l-xs bg-series-1" style={{ flex: play.wins }} />
              <span className="rounded-r-xs bg-series-2" style={{ flex: play.games - play.wins }} />
            </div>
            <span className="text-ink-muted caption">{t('charts.firstNote', { wins: play.wins, games: play.games })}</span>
          </Panel>
        </section>
      ) : null}
    </div>
  )
}
