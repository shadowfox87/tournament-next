import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { twMerge } from 'tailwind-merge'
import { ArtCard, Avatar, Chip, Icon, type ArtCardChip, type CutStyle } from '@omega-hub/ds'
import { LocalTime } from '@omega/profile/local-time'
import { CopyButton } from '@omega/tournament/copy-deck'
import { formatColor } from '@omega/tournament/format'
import { DAY, TIME_24, banlistLabel, cardPoolYear, formatDuration, formatNumber, formatRecord } from '@omega/tournament/labels'
import { playerName } from '@omega/tournament/player'
import { RoundBar } from '@omega/tournament/round-bar'
import { roundState } from '@omega/tournament/round-state'
import { isStalled } from '@utils/tournaments'
import type { Standing, TournamentDetail, TournamentSummary } from '@utils/types'
import { deckName } from './helpers'

/* `ArtCard` puts its content in a `<span>`, where blocks and lists are invalid: these are spans with list roles. */

/** Places on the podium, and leaders while it runs. */
const TOP = 3

/** The format, then the rules the game ran with. */
const useSettings = ({ format, settings, cardPool }: TournamentSummary): ArtCardChip[] => {
  const t = useTranslations('Tournaments')
  const locale = useLocale()
  const year = cardPoolYear(cardPool)
  return [
    { label: format, color: formatColor(format) },
    { label: t(`mode.long.${settings.mode}`) },
    { label: t('detail.chips.masterRule', { rule: settings.masterRule }) },
    { label: t('detail.chips.lp', { lp: formatNumber(settings.startingLp, locale) }) },
    { label: t('detail.chips.timer', { seconds: settings.timer }) },
    { label: t('detail.chips.hand', { cards: settings.startingHand }) },
    ...(year ? [{ label: t('cardPool', { year }) }] : []),
  ]
}

/** One height per place, and gold only for the first. */
const STEP: Record<number, { block: string; rank: string; style: CutStyle }> = {
  1: { block: 'min-h-37.5', rank: 'text-5xl text-gold', style: { '--fill': 'color-mix(in srgb, var(--color-gold) 8%, var(--color-surface-100))', '--edge': 'var(--color-gold)' } },
  2: { block: 'min-h-28', rank: 'text-[34px] text-ink', style: { '--fill': 'var(--color-surface-200)', '--edge': 'var(--color-line-mid)' } },
  3: { block: 'min-h-23', rank: 'text-[34px] text-ink', style: { '--fill': 'var(--color-surface-200)', '--edge': 'var(--color-line-mid)' } },
}

/** The final top three. In the HTML first to third; CSS puts the winner in the middle. */
const Podium = ({ standings }: { standings: Standing[] }) => {
  const t = useTranslations('Tournaments')
  return (
    <span role="list" aria-label={t('page.podium')} className="ot-podium">
      {standings.slice(0, TOP).map((standing, i) => {
        const { player, points, deck } = standing
        const place = i + 1
        const step = STEP[place]!
        const name = playerName(player, t('player.unknown'))
        return (
          <span key={player.id} role="listitem" data-rank={place}>
            <Avatar name={name} src={player.avatar} cosmetics={player.cosmetics} size={place === 1 ? 'lg' : 'md'} eager />
            <Link href={`/profile/${player.id}`} className="max-w-full truncate text-sm leading-5 font-bold text-ink hover:text-cyan">
              {name}
            </Link>
            <span style={step.style} className={twMerge('cut notch flex w-full flex-col items-center gap-1 px-2 py-3.5 [--cut:var(--cut-md)]', step.block)}>
              <span className={twMerge('stat', step.rank)}>{standing.rank}</span>
              <span className="text-ink-dim signal-sm">
                {t('detail.points', { points })} · <span className="whitespace-nowrap">{formatRecord(standing)}</span>
              </span>
              <span className="mt-0.5 max-w-full text-ink-dim body-sm wrap-break-word">{deckName(deck) ?? t('standings.noArchetype')}</span>
            </span>
          </span>
        )
      })}
    </span>
  )
}

/** The round being played and who leads, while it runs. `stalled`: where it stopped, nothing in play. */
const Leaders = ({ detail, stalled }: { detail: TournamentDetail; stalled: boolean }) => {
  const t = useTranslations('Tournaments')
  const tl = useTranslations('Tournaments.list.live')
  const { tournament, standings, rounds } = detail
  const { current, paired, pending } = roundState(rounds, tournament.rounds)
  const progress = tl('progress', { round: paired, rounds: tournament.rounds })

  return (
    <span className="flex min-w-0 flex-col gap-3.5">
      <span className="flex flex-col gap-2">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="text-ink title text-[22px]">{current ? progress : t('live.waitingFirst')}</span>
          {current && !stalled ? (
            <span className="text-ink-dim signal-sm">
              {t('rounds.paired')} <LocalTime iso={current.startedAt} options={TIME_24} /> · {t('page.inPlay', { count: pending.length })}
            </span>
          ) : null}
        </span>
        {/* Stuck: the bar shows how far it got, with nothing in play. */}
        <RoundBar round={paired} rounds={tournament.rounds} label={progress} active={!stalled} />
      </span>
      <span className="text-ink signal-strong">{t('page.leading')}</span>
      <span role="list" className="flex flex-col gap-3.5">
        {standings.slice(0, TOP).map(({ rank, player, points }) => {
          const name = playerName(player, t('player.unknown'))
          return (
            <span key={player.id} role="listitem" className="grid grid-cols-[28px_auto_minmax(0,1fr)_auto] items-center gap-3 border border-line-mid bg-surface-200 px-3 py-2.5">
              <span className={twMerge('stat text-xl', rank === 1 ? 'text-gold' : 'text-ink')}>{rank}</span>
              <Avatar name={name} src={player.avatar} cosmetics={player.cosmetics} size="sm" />
              <Link href={`/profile/${player.id}`} className="truncate text-ink body-strong hover:text-cyan">{name}</Link>
              <span className="text-ink stat text-lg">{t('detail.points', { points })}</span>
            </span>
          )
        })}
      </span>
    </span>
  )
}

/** The page's card: when, what and how it ran, and the podium, or the round and the leaders. */
export const Banner = ({ detail, now }: { detail: TournamentDetail; now: string }) => {
  const t = useTranslations('Tournaments')
  const tl = useTranslations('Tournaments.list.live')
  const { tournament, standings, rounds } = detail
  const { id, format, players, startedAt, endedAt } = tournament
  const settings = useSettings(tournament)
  const stalled = isStalled(tournament)
  // A stalled tournament is `live` in the data but stuck: it reads as not completed, never as live.
  const live = tournament.status === 'live' && !stalled
  const status = t(stalled ? 'status.stalled' : live ? 'status.live' : 'status.finished')
  const { current, phase } = roundState(rounds, tournament.rounds)
  const facts = { players, rounds: tournament.rounds }

  return (
    <ArtCard
      accent={formatColor(format)}
      art="/home-art.webp"
      artPosition="62% 35%"
      icon={<Icon name={live ? 'sword' : 'trophy'} size={24} />}
      eyebrow={
        <>
          {/* A phone has no room for the badge beside the title. */}
          <span className="min-[561px]:hidden">{status} · </span>
          {live || stalled ? `${t('page.started')} ` : null}
          <LocalTime iso={startedAt} options={DAY} /> · <LocalTime iso={startedAt} options={TIME_24} />
          {endedAt ? (
            <>
              {' – '}
              <LocalTime iso={endedAt} options={TIME_24} />
            </>
          ) : null}
        </>
      }
      title={
        // The card's titles are 18px: this one is the page's.
        <span className="block text-[26px] leading-[1.1] tracking-[-0.02em] wrap-anywhere min-[721px]:text-[40px]">
          {banlistLabel(tournament)}{' '}
          <span className="stat text-[0.9em]" style={{ color: formatColor(format) }}>
            #{id}
          </span>
        </span>
      }
      titleAs="h1"
      badge={
        <Chip tone={live ? 'live' : 'neutral'} className="max-[560px]:hidden">
          {status}
        </Chip>
      }
      chips={settings}
      footer={
        <span className="flex flex-1 flex-wrap items-center justify-between gap-3 pt-1">
          {live ? (
            <span className="text-ink-dim signal-sm">
              {tl('updated')} <LocalTime iso={now} options={TIME_24} /> · {tl('refreshes')}
            </span>
          ) : null}
          <CopyButton label={t('detail.copyLink')} icon="link" size="sm" />
        </span>
      }
      clamp={false}
      className={live ? 'bg-crimson-lift' : undefined}
    >
      <span className="grid items-end gap-6 min-[1101px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] min-[1101px]:gap-10">
        <span className="text-base leading-6">
          {endedAt
            ? t('page.lead.done', { ...facts, duration: formatDuration(startedAt, endedAt) })
            : stalled
              ? t('page.lead.stalled', { ...facts, round: current?.number ?? 0 })
              : t(`page.lead.${phase}`, { ...facts, round: current?.number ?? 0 })}
        </span>
        {live || stalled ? <Leaders detail={detail} stalled={stalled} /> : standings.length ? <Podium standings={standings} /> : null}
      </span>
    </ArtCard>
  )
}
