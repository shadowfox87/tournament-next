import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { playerName } from '@omega/tournament/player'
import type { TournamentPlayer } from '@utils/types'

export function PlayerLink({ player, compact }: { player?: TournamentPlayer; compact?: boolean }) {
  const t = useTranslations('Tournaments')
  const name = playerName(player, t('player.unknown'))
  if (!player?.id) return <>{name}</>
  return (
    <Link href={`/profile/${encodeURIComponent(player.id)}`} prefetch={false} className="hover:text-cyan" aria-label={compact ? name : undefined}>
      {compact && name.length > 9 ? `${name.slice(0, 8)}…` : name}
    </Link>
  )
}
