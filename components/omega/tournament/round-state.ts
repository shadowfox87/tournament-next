import type { TournamentMatch, TournamentRound } from '@utils/types'

/** `waiting` for another pairing; `ending`, when the last round is over and only the final standings are left. */
export type RoundPhase = 'pairing' | 'playing' | 'waiting' | 'ending'

type RoundState = { current: TournamentRound | undefined; /** `current` is the last round. */ final: boolean; pending: TournamentMatch[]; phase: RoundPhase }

/**
 * Where a running tournament is: its latest round, that round's matches still on the table, and what comes next.
 * It counts rounds rather than reading their numbers, which can skip one.
 */
export const roundState = (rounds: TournamentRound[], total: number): RoundState => {
  const current = rounds.at(-1)
  const pending = current?.matches.filter((match) => match.outcome === 'unplayed') ?? []
  const final = rounds.length > 0 && rounds.length >= total
  const phase = !current ? 'pairing' : pending.length ? 'playing' : final ? 'ending' : 'waiting'
  return { current, final, pending, phase }
}
