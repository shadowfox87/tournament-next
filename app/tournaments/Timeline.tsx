'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { twMerge } from 'tailwind-merge'
import type { CutStyle } from '@omega-hub/ds'
import { LocalTime } from '@omega/profile/local-time'
import { useIsBrowser } from '@omega/profile/use-is-browser'
import { FormatChip, formatColor } from '@omega/tournament/format'
import { TIME_24, banlistLabel, formatDuration, minutesBetween } from '@omega/tournament/labels'
import { playerName } from '@omega/tournament/player'
import { isRunning, isStalled } from '@utils/tournaments'
import type { TournamentSummary } from '@utils/types'
import { dayOf, hourOf } from './time'
import { placeDay } from './place-day'

const DAY_NUMBER: Intl.DateTimeFormatOptions = { day: 'numeric' }
const WEEKDAY: Intl.DateTimeFormatOptions = { weekday: 'short' }
const MONTH: Intl.DateTimeFormatOptions = { month: 'short' }
const SCALE = ['00:00', '06:00', '12:00', '18:00', '24:00']

type ItemStyle = React.CSSProperties & Record<'--acc' | '--row' | '--left' | '--width' | '--ran', string | number>

/** The banlist without the format in front of it, which the chip beside it already says. */
const shortBanlist = ({ banlist, format }: TournamentSummary) => {
  const label = banlistLabel({ banlist, format })
  return label.startsWith(format) ? label.slice(format.length).replace(/^[\s·]+/, '') : label
}

/** The banlist, after its format when it doesn't start with it. */
const fullBanlist = ({ banlist, format }: TournamentSummary) => {
  const label = banlistLabel({ banlist, format })
  return label.startsWith(format) ? label : `${format} · ${label}`
}

type TimelineProps = {
  /** Newest first. */
  tournaments: TournamentSummary[]
  /** When the server read the API, ISO: how long a live one has been running. */
  now: string
  busy: boolean
}

/** Tournaments by day, each at its hour in the reader's zone. On a phone, a column per day. */
export const Timeline = ({ tournaments, now, busy }: TimelineProps) => {
  const t = useTranslations('Tournaments.list.results')
  const tt = useTranslations('Tournaments')
  const isBrowser = useIsBrowser()

  const days: { key: string; rows: TournamentSummary[] }[] = []
  for (const row of tournaments) {
    const key = dayOf(row.startedAt, isBrowser)
    const day = days.at(-1)
    if (day?.key === key) day.rows.push(row)
    else days.push({ key, rows: [row] })
  }

  const legend = new Map<string, Set<string>>()
  for (const row of tournaments) legend.set(row.format, (legend.get(row.format) ?? new Set()).add(shortBanlist(row)))

  // Two banlists of one format only differ at the end of their names, which one line would cut.
  const several = [...legend.values()].some((banlists) => banlists.size > 1)

  return (
    <div className="flex flex-col gap-3">
      {/* Focusable: between a phone and a laptop the lanes scroll sideways. */}
      <div className="ot-tl" data-banlists={several || undefined} tabIndex={0} role="group" aria-label={t('label')} aria-busy={busy}>
        <div className="ot-tl-in">
          <div aria-hidden className="ot-tl-ruler">
            <span />
            <div className="ot-tl-scale text-ink-muted signal-count">
              {SCALE.map((hour, i) => (
                <span key={hour} style={{ left: `${i * 25}%` }}>
                  {hour}
                </span>
              ))}
            </div>
          </div>

          {days.map(({ key, rows }) => {
            // Only a running one stretches to now. Stuck or missing its end, it has no length: the narrowest block.
            const ends = rows.map((row) => row.endedAt ?? (isRunning(row) ? now : row.startedAt))
            const day = placeDay(rows.map((row, i) => ({ start: hourOf(row.startedAt, isBrowser), hours: minutesBetween(row.startedAt, ends[i]!) / 60 })))
            const { startedAt } = rows[0]!
            const track: React.CSSProperties & { '--rows': number } = { '--rows': day.rows }
            return (
              <div key={key} className="ot-tl-lane">
                <div className="ot-tl-day">
                  <span className="text-ink stat text-[26px]">
                    <LocalTime iso={startedAt} options={DAY_NUMBER} />
                  </span>
                  <span className="whitespace-nowrap text-ink-dim uppercase signal-count font-normal">
                    <LocalTime iso={startedAt} options={WEEKDAY} /> · <LocalTime iso={startedAt} options={MONTH} />
                  </span>
                </div>
                <ul className="ot-tl-track" style={track}>
                  {rows.map((row, i) => {
                    const { id, format, players, winner } = row
                    const live = isRunning(row)
                    const stalled = isStalled(row)
                    const block = day.blocks[i]!
                    const color = formatColor(format)
                    const duration = row.endedAt || live ? formatDuration(row.startedAt, ends[i]!) : '—'
                    const name = winner ? playerName(winner, t('unlinked')) : null
                    const banlist = fullBanlist(row)
                    const item: ItemStyle = { '--acc': color, '--row': block.row, '--left': `${block.left}%`, '--width': `${block.width}%`, '--ran': `${block.ran}%` }
                    const cut: CutStyle = { '--cut': 'var(--cut-sm)' }
                    return (
                      <li key={id} className="ot-tl-item" style={item}>
                        <div
                          title={[banlist, name].filter(Boolean).join(' · ')}
                          data-live={live || undefined}
                          className="cut ot-tl-ev"
                          style={cut}
                        >
                          <Link href={`/tournament/${id}`} className="flex items-baseline gap-1 overflow-hidden whitespace-nowrap after:absolute after:inset-0">
                            <span className="text-ink stat text-[13px]">
                              <LocalTime iso={row.startedAt} options={TIME_24} />
                            </span>
                            <span className="tracking-normal signal-count" style={{ color }}>
                              #{id}
                            </span>
                          </Link>
                          <span className={twMerge('text-[11px] leading-4 font-medium text-ink-dim', several ? 'line-clamp-2' : 'truncate')}>{banlist}</span>
                          {live ? (
                            <span className="flex items-center gap-1.5 text-crimson-lift signal-chip">
                              <span aria-hidden className="size-1.5 shrink-0 rounded-round bg-current motion-safe:animate-blink" />
                              {tt('status.live')}
                            </span>
                          ) : stalled ? (
                            <span className="truncate text-ink-muted signal-chip">{tt('status.stalled')}</span>
                          ) : (
                            <span className={name ? 'truncate text-[13px] leading-5 font-bold text-ink' : 'truncate text-ink-muted body-sm'}>{winner && name ? <Link className="relative z-10 hover:text-cyan" href={`/profile/${winner.id}`}>{name}</Link> : t('noWinner')}</span>
                          )}
                          {/* The narrowest block has room for the figures; the legend names them. */}
                          <span className="overflow-hidden font-mono text-[11px] leading-4 whitespace-nowrap text-ink-dim">
                            <span aria-hidden className="max-[720px]:hidden">{`${players} · ${duration}`}</span>
                            <span className="min-[721px]:sr-only">{t('block', { players, duration })}</span>
                          </span>
                          <span aria-hidden className="ot-tl-ran" />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {[...legend].map(([format, banlists]) => (
          <span key={format} className="flex items-center gap-2 text-ink-dim body-sm">
            <FormatChip format={format} />
            {[...banlists].filter(Boolean).join(', ')}
          </span>
        ))}
        <span className="ml-auto text-ink-muted signal-sm max-[720px]:hidden">{t('bar')}</span>
      </div>
    </div>
  )
}
