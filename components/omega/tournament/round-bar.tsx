import { twMerge } from 'tailwind-merge'

type RoundBarProps = {
  /** The round being played, 0 before the first pairing. */
  round: number
  rounds: number
  label: string
  /** `false` for a stalled tournament: the current round is drawn as reached, not blinking as in play. */
  active?: boolean
  className?: string
}

/** One segment per round: played in cyan, the current one blinking while the tournament runs. */
export const RoundBar = ({ round, rounds, label, active = true, className }: RoundBarProps) => (
  <span role="img" aria-label={label} className={twMerge('grid auto-cols-fr grid-flow-col gap-1', className)}>
    {Array.from({ length: rounds }, (_, i) => (
      <span
        key={i}
        className={twMerge('h-2 rounded-xs bg-steel-lift', i + 1 < round && 'bg-cyan', i + 1 === round && (active ? 'bg-crimson-lift motion-safe:animate-blink' : 'bg-line-strong'))}
      />
    ))}
  </span>
)
