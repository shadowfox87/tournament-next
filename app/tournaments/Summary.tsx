'use client'

import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { Avatar, Icon, type CutStyle, type IconName } from '@omega-hub/ds'
import { LocalTime } from '@omega/profile/local-time'
import { FormatChip, formatColor } from '@omega/tournament/format'
import { formatDecimal, formatDuration, formatNumber, minutesBetween } from '@omega/tournament/labels'
import { knownName } from '@omega/tournament/player'
import type { TournamentPlayer, TournamentSummary } from '@utils/types'

const DAY_SHORT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
/** Repeat winners listed. */
const REPEATS = 3

const runTime = (row: TournamentSummary) => (row.endedAt ? minutesBetween(row.startedAt, row.endedAt) : 0)

type TileProps = { icon: IconName; label: string; value: string; children: React.ReactNode }

const Tile = ({ icon, label, value, children }: TileProps) => (
  <div className="relative flex flex-col gap-2 bg-surface-100 px-3.5 pt-3.5 pb-3">
    <span aria-hidden className="absolute top-0 left-0 h-0.75 w-7 bg-ember" />
    <dt className="flex items-center gap-1.5 text-ink-dim signal-sm">
      <Icon name={icon} size={16} className="text-ember" />
      {label}
    </dt>
    <dd className="m-0 text-ink stat-lg text-[32px] whitespace-nowrap">{value}</dd>
    <dd className="m-0 text-ink-muted caption">{children}</dd>
  </div>
)

/** The first page in figures: entries, average field, the biggest, the longest, the split by format, repeat winners. */
export const Summary = ({ list }: { list: TournamentSummary[] }) => {
  const t = useTranslations('Tournaments.list.summary')
  const locale = useLocale()
  const [newest] = list
  const oldest = list.at(-1)
  if (!newest || !oldest) return null

  const entries = list.reduce((sum, row) => sum + row.players, 0)
  const biggest = list.reduce((best, row) => (row.players > best.players ? row : best))
  const longest = list.reduce((best, row) => (runTime(row) > runTime(best) ? row : best))
  const formats = [...list.reduce((map, row) => map.set(row.format, (map.get(row.format) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1])

  const wins = new Map<string, { player: TournamentPlayer; name: string; ids: number[]; formats: Set<string> }>()
  for (const { id, format, winner } of list) {
    const name = knownName(winner)
    if (!winner || !name) continue
    const won = wins.get(winner.id)
    wins.set(winner.id, { player: winner, name, ids: [...(won?.ids ?? []), id], formats: new Set([...(won?.formats ?? []), format]) })
  }
  const repeats = [...wins.values()].filter(({ ids }) => ids.length > 1).sort((a, b) => b.ids.length - a.ids.length).slice(0, REPEATS)

  const link = (row: TournamentSummary) => (
    <Link href={`/tournament/${row.id}`} className="text-cyan-lift hover:text-ink">
      #{row.id}
    </Link>
  )
  const plate: CutStyle = { '--cut': 'var(--cut-xs)', '--fill': 'var(--color-ember)', '--edge': 'var(--color-ember)' }

  return (
    <section aria-labelledby="t-summary" className="cut notch flex flex-col gap-4.5 p-5 [--cut:var(--cut-lg)]">
      <div className="flex items-center gap-3">
        <span aria-hidden className="cut grid size-9 shrink-0 place-items-center text-ember-on" style={plate}>
          <Icon name="trophy" size={20} />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h3 id="t-summary" className="m-0 text-ink display-3">
            {t('title', { count: list.length })}
          </h3>
          <span className="text-ink-muted signal-sm">
            #{oldest.id} – #{newest.id} · <LocalTime iso={oldest.startedAt} options={DAY_SHORT} /> – <LocalTime iso={newest.startedAt} options={DAY_SHORT} />
          </span>
        </div>
      </div>

      <dl className="m-0 grid grid-cols-2 gap-px border border-line bg-line">
        <Tile icon="user" label={t('entries')} value={formatNumber(entries, locale)}>
          {t('entriesHint', { count: list.length })}
        </Tile>
        <Tile icon="host" label={t('avgField')} value={formatDecimal(Math.round((entries / list.length) * 10) / 10, locale)}>
          {t('avgHint')}
        </Tile>
        <Tile icon="star" label={t('biggest')} value={formatNumber(biggest.players, locale)}>
          {link(biggest)} · {biggest.format}, <LocalTime iso={biggest.startedAt} options={DAY_SHORT} />
        </Tile>
        <Tile icon="history" label={t('longest')} value={longest.endedAt ? formatDuration(longest.startedAt, longest.endedAt) : '—'}>
          {longest.endedAt ? (
            <>
              {link(longest)} · {t('rounds', { count: longest.rounds })}
            </>
          ) : null}
        </Tile>
      </dl>

      <div className="flex flex-col gap-2.5">
        <div className="flex justify-between gap-3">
          <span className="text-ink signal-strong">{t('byFormat')}</span>
          <span className="text-ink-muted signal-sm">{t('events', { count: list.length })}</span>
        </div>
        <span aria-hidden className="flex h-3 gap-0.5">
          {formats.map(([format, count]) => (
            <span key={format} className="first:rounded-l-xs last:rounded-r-xs" style={{ flex: count, background: formatColor(format) }} />
          ))}
        </span>
        <span className="flex flex-wrap gap-x-5 gap-y-2">
          {formats.map(([format, count]) => (
            <span key={format} className="flex items-center gap-2">
              <FormatChip format={format} />
              <b className="text-ink stat text-base">{count}</b>
            </span>
          ))}
        </span>
      </div>

      {repeats.length ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-ink signal-strong">{t('repeat')}</span>
          <ul className="flex flex-col">
            {repeats.map(({ player, name, ids, formats }) => (
              <li key={player.id} className="flex items-center gap-2.5 border-t border-line py-2 first:border-t-0">
                <Avatar name={name} src={player.avatar} cosmetics={player.cosmetics} size="sm" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/profile/${player.id}`} className="truncate text-ink body-strong hover:text-cyan">
                    {name}
                  </Link>
                  <span className="text-ink-muted signal-sm">{[...ids.map((id) => `#${id}`), ...formats].join(' · ')}</span>
                </span>
                <span role="img" aria-label={t('wins', { count: ids.length })} className="flex items-center gap-1 text-gold">
                  <Icon name="trophy" size={16} />
                  <span className="stat text-base">×{ids.length}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
