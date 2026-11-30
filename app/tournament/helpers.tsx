import { twMerge } from 'tailwind-merge'
import { ResultPill } from '@omega-hub/ds'
import type { CardFrame } from '@utils/deck/model'
import type { Standing, TournamentDeck, TournamentPlayer, TournamentRound } from '@utils/types'

/** Only `standings` carries full players; rounds reference them by id. */
export type Roster = Map<string, TournamentPlayer>
export const rosterOf = (standings: Standing[]): Roster => new Map(standings.map(({ player }) => [player.id, player]))

/**
 * A duelist's result in one round. `pending`: still being played; `unplayed`: the tournament ended without it;
 * `none`: not paired (dropped, or no pairing yet).
 */
export type RoundResult = 'W' | 'L' | 'D' | 'BYE' | 'pending' | 'unplayed' | 'none'

export const resultIn = (round: TournamentRound | undefined, playerId: string, live: boolean): RoundResult => {
  if (!round) return 'none'
  if (round.bye === playerId) return 'BYE'
  const match = round.matches.find((m) => m.player1 === playerId || m.player2 === playerId)
  if (!match) return 'none'
  if (match.outcome === 'unplayed') return live ? 'pending' : 'unplayed'
  if (match.outcome === 'draw') return 'D'
  return match.outcome === (match.player1 === playerId ? 'player1' : 'player2') ? 'W' : 'L'
}

/** A result that isn't a letter: the word carries it. */
const MARK = 'inline-flex h-5.5 items-center gap-1.5 rounded-xs px-1.5 whitespace-nowrap signal-count'

/** The bye, or a match nobody played. */
export const DashedMark = ({ label }: { label: string }) => (
  <span className={twMerge(MARK, 'border border-dashed border-line-strong text-ink-muted')}>{label}</span>
)

/** A match on the table. */
export const LiveMark = ({ label }: { label: string }) => (
  <span className={twMerge(MARK, 'bg-crimson/20 text-crimson-lift')}>
    <span aria-hidden className="size-1.5 shrink-0 rounded-round bg-current motion-safe:animate-blink" />
    {label}
  </span>
)

type RoundMarkProps = { result: RoundResult; labels: { bye: string; live: string; unplayed: string; none: string } }

/** A duelist's round: the design system's W, L or D pill, the bye, a match being played or never played, or a dash. */
export const RoundMark = ({ result, labels }: RoundMarkProps) => {
  if (result === 'BYE') return <DashedMark label={labels.bye} />
  if (result === 'unplayed') return <DashedMark label={labels.unplayed} />
  if (result === 'pending') return <LiveMark label={labels.live} />
  if (result === 'none') {
    return (
      <span role="img" aria-label={labels.none} className={twMerge(MARK, 'w-5.5 justify-center border border-dashed border-line-mid text-ink-muted')}>
        –
      </span>
    )
  }
  return <ResultPill result={result} />
}

export const FRAME_BG: Record<CardFrame, string> = {
  normal: 'bg-type-normal',
  effect: 'bg-type-effect',
  ritual: 'bg-type-ritual',
  fusion: 'bg-type-fusion',
  synchro: 'bg-type-synchro',
  xyz: 'bg-type-xyz',
  link: 'bg-type-link',
  spell: 'bg-type-spell',
  trap: 'bg-type-trap',
}

/** The deck as the game names it, else its top archetype, else its stat grouping. */
export const deckName = (deck: TournamentDeck | null) => deck?.name ?? deck?.archetypes[0]?.name ?? deck?.archetype ?? null

/** Chart series, fixed order: archetype shares in a deck, archetypes in the stats. */
export const SERIES = [1, 2, 3, 4, 5, 6].map((n) => `var(--color-series-${n})`)

export const META = 'signal-sm text-ink-muted'
/** A number in a table cell. */
export const FIGURE = 'stat text-sm whitespace-nowrap'
