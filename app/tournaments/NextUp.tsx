'use client'

import { useTranslations } from 'next-intl'
import { ArtCard, Button, CharacterLine, Chip, EmptyBox, Icon } from '@omega-hub/ds'
import { LocalTime } from '@omega/profile/local-time'
import { useIsBrowser } from '@omega/profile/use-is-browser'
import { useNow } from '@omega/profile/use-now'
import { FormatChip, formatColor } from '@omega/tournament/format'
import { DAY, TIME_24, banlistLabel, minutesBetween } from '@omega/tournament/labels'
import { PlayerLink } from '../tournament/PlayerLink'
import { RoundBar } from '@omega/tournament/round-bar'
import { roundState } from '@omega/tournament/round-state'
import { calendarHref } from '@utils/tournaments'
import type { CalendarEntry, TournamentDetail } from '@utils/types'
import { Countdown } from './Countdown'
import { relativeDay } from './time'

const ART = '/home-art.webp'
const LATER_ART = ['18% 40%', '55% 20%', '88% 60%']
/** Cards under "Later today". */
const LATER = 3

const entryKey = ({ source, id, startsAt, format }: CalendarEntry) => `${source}-${id ?? startsAt}-${format}`

const useEntryLabel = () => {
  const t = useTranslations('Calendar')
  return ({ format, banlist }: CalendarEntry) => (format ? banlistLabel({ banlist: banlist ?? format, format }) : t('fallbackFormat'))
}

const NextCard = ({ entry, now, onStart }: { entry: CalendarEntry; now: string; onStart: () => void }) => {
  const t = useTranslations('Tournaments.list.next')
  const tt = useTranslations('Tournaments')
  const tc = useTranslations('Calendar')
  const label = useEntryLabel()(entry)
  const isBrowser = useIsBrowser()
  const day = relativeDay(entry.startsAt, now, isBrowser)
  const color = formatColor(entry.format)
  const join = entry.registration === 'ingame' ? t('ingame') : entry.registration === 'site' ? t('site') : null

  return (
    <ArtCard
      accent={color}
      art={ART}
      artPosition="30% 40%"
      icon={<Icon name="deck" size={24} />}
      animation="flip"
      eyebrow={
        <>
          {t('label')} · {day ? t(day) : <LocalTime iso={entry.startsAt} options={DAY} />} <LocalTime iso={entry.startsAt} options={TIME_24} />
        </>
      }
      title={entry.format ?? tc('fallbackFormat')}
      titleAs="h2"
      // A phone has no room for it beside the title; the text names the banlist too.
      badge={
        <FormatChip format={entry.format} className="max-[560px]:hidden">
          {label}
        </FormatChip>
      }
      chips={[
        ...(entry.source === 'panel' ? [t('staff')] : []),
        { label: <>{t('starts')} <LocalTime iso={entry.startsAt} options={TIME_24} /></> },
        { label: `${tt(`mode.short.${entry.mode}`)}${entry.structure ? ` ${tc(`structure.${entry.structure}`)}` : ''}` },
        ...(entry.source === 'panel' && entry.players !== null ? [tc('preRegistered', { count: entry.players })] : []),
        ...(entry.registration === 'ingame' ? [t('ingameShort')] : []),
      ]}
      footer={<Countdown key={entry.startsAt} to={entry.startsAt} now={now} color={color} onStart={onStart} />}
      href={calendarHref(entry) ?? undefined}
      interactive
      clamp={false}
      className="h-full"
    >
      {/* Only the game's own automatic tournaments are known to check decks. */}
      {entry.format === 'Genesys'
        ? t('genesys', { banlist: label })
        : t(entry.source === 'scheduler' ? 'checked' : 'plain', { banlist: label, mode: tt(`mode.long.${entry.mode}`) })}{' '}
      {join}
    </ArtCard>
  )
}

const LiveCard = ({ detail, now }: { detail: TournamentDetail; now: string }) => {
  const t = useTranslations('Tournaments.list.live')
  const { tournament, standings, rounds } = detail
  const tt = useTranslations('Tournaments')
  const { current, paired, final, pending } = roundState(rounds, tournament.rounds)
  const bye = current?.bye ? standings.find(({ player }) => player.id === current.bye)?.player : null

  return (
    <ArtCard
      accent={formatColor(tournament.format)}
      art={ART}
      artPosition="62% 35%"
      icon={<Icon name="sword" size={24} />}
      animation="clash"
      eyebrow={`${t('label')} · #${tournament.id} · ${banlistLabel(tournament)}`}
      title={current ? t('progress', { round: paired, rounds: tournament.rounds }) : banlistLabel(tournament)}
      titleAs="h2"
      badge={<Chip tone="live">{tt('status.live')}</Chip>}
      chips={[
        t('duelists', { count: tournament.players }),
        { label: <>{t('started')} <LocalTime iso={tournament.startedAt} options={TIME_24} /></> },
        { label: <>{t('updated')} <LocalTime iso={now} options={TIME_24} /></> },
      ]}
      footer={
        <>
          <RoundBar
            round={paired}
            rounds={tournament.rounds}
            label={t('progress', { round: paired, rounds: tournament.rounds })}
            className="min-w-24 flex-[1_1_160px]"
          />
          <a href={`/tournament/${tournament.id}`} className="text-ink signal-strong hover:text-cyan">{t('follow')}</a>
        </>
      }
      clamp={false}
      className="h-full"
    >
      {current
        ? <>{[final && t('finalRound'), t('left', { count: pending.length })].filter(Boolean).join(' ')}{' '}{bye && t.rich('byeHas', { name: () => <PlayerLink player={bye} /> })}</>
        : t('pairing')}
    </ArtCard>
  )
}

const LaterCard = ({ entry, now, artPosition }: { entry: CalendarEntry; now: string; artPosition?: string }) => {
  const t = useTranslations('Tournaments.list.next')
  const tc = useTranslations('Calendar')
  const label = useEntryLabel()(entry)
  const isBrowser = useIsBrowser()
  // Ticks by the minute in the browser; the server and the first render use the time of the read.
  const at = useNow()
  const minutes = minutesBetween(at ? new Date(at).toISOString() : now, entry.startsAt)
  const day = relativeDay(entry.startsAt, now, isBrowser)
  const note =
    entry.source === 'panel'
      ? [t('staff'), entry.registration === 'site' && t('preRegister'), entry.players !== null && tc('preRegistered', { count: entry.players })]
      : [entry.registration === 'ingame' && t('ingameShort')]

  return (
    <ArtCard
      size="sm"
      layout="row"
      interactive
      href={calendarHref(entry) ?? undefined}
      accent={formatColor(entry.format)}
      art={ART}
      artPosition={artPosition}
      icon={<Icon name="deck" size={20} />}
      animation="flip"
      eyebrow={
        <>
          {entry.format ?? tc('fallbackFormat')} · {day ? t(day) : <LocalTime iso={entry.startsAt} options={DAY} />}
        </>
      }
      title={<LocalTime iso={entry.startsAt} options={TIME_24} />}
      titleAs="h3"
      clamp={false}
      footer={
        <span className="whitespace-nowrap">
          {minutes < 60
            ? t('inMinutes', { minutes })
            : minutes < 1440
              ? t('inHours', { hours: Math.floor(minutes / 60), minutes: minutes % 60 })
              : t('inDays', { days: Math.round(minutes / 1440) })}
        </span>
      }
    >
      {[label, ...note].filter(Boolean).join(' · ')}
    </ArtCard>
  )
}

/** KurAI on what's live or next. A quip: every fact in it is on the cards. */
const HostLine = ({ live, next }: { live: TournamentDetail | null; next: CalendarEntry | undefined }) => {
  const t = useTranslations('Tournaments.list')
  if (live) {
    const { current, phase } = roundState(live.rounds, live.tournament.rounds)
    return (
      <CharacterLine character="kurai" mood="point" compact stamp={`${t('live.label')} · #${live.tournament.id}`} className="max-w-190">
        {t(`host.${phase}`, { round: current?.number ?? 0 })}
      </CharacterLine>
    )
  }
  if (!next?.format) return null
  const time = () => <LocalTime iso={next.startsAt} options={TIME_24} />
  return (
    <CharacterLine character="kurai" mood="point" compact stamp={<>{t('next.label')} · {time()}</>} className="max-w-190">
      {next.format === 'Genesys' ? t.rich('host.genesys', { time }) : t.rich('host.other', { format: next.format, time })}
    </CharacterLine>
  )
}

type NextUpProps = {
  live: TournamentDetail | null
  upcoming: CalendarEntry[]
  now: string
  /** Called when the next tournament's time comes. */
  onStart: () => void
}

/** The running tournament, or the next one with its countdown; beside it the ones after that. */
export const NextUp = ({ live, upcoming, now, onStart }: NextUpProps) => {
  const t = useTranslations('Tournaments.list.next')
  const isBrowser = useIsBrowser()
  const [next] = upcoming
  const later = (live ? upcoming : upcoming.slice(1)).slice(0, LATER)
  const today = later.length > 0 && later.every((entry) => relativeDay(entry.startsAt, now, isBrowser) === 'today')

  return (
    <>
      <section aria-label={t('label')} className="grid gap-5 min-[1101px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {live ? <LiveCard detail={live} now={now} /> : next ? <NextCard entry={next} now={now} onStart={onStart} /> : <EmptyBox title={t('empty')} className="grid place-content-center" />}

        <div className="flex min-w-0 flex-col gap-2.5">
          {later.length ? (
            <>
              <div className="flex items-center gap-2.5">
                <span className="text-ink signal-strong">{t(today ? 'later' : 'comingUp')}</span>
                <span aria-hidden className="h-px flex-1 bg-line" />
                {today ? (
                  <span className="text-ink-muted signal-sm">
                    <LocalTime iso={now} options={DAY} />
                  </span>
                ) : null}
              </div>
              {later.map((entry, i) => (
                <LaterCard key={entryKey(entry)} entry={entry} now={now} artPosition={LATER_ART[i]} />
              ))}
            </>
          ) : null}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
            <span className="text-ink-dim body-sm">{t('calendarNote')}</span>
            <Button variant="secondary" href="/calendar">
              <Icon name="calendar" />
              {t('openCalendar')}
            </Button>
          </div>
        </div>
      </section>

      <HostLine live={live} next={next} />
    </>
  )
}
