'use client'

import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { ArtCard, Button, EmptyBox, Eyebrow, FilterChip, Icon, RailHead, Select } from '@omega-hub/ds'
import { AdBanner } from '@omega/ads/ad-banner'
import { FormatChip } from '@omega/tournament/format'
import { banlistLabel } from '@omega/tournament/labels'
import { LiveRefresh } from '@omega/tournament/live-refresh'
import { PageAfter, PageMark } from '@omega/tournament/page-art'
import { getTournamentsStats, isRateLimited, listTournaments } from '@utils/tournaments'
import type { CalendarEntry, TournamentDetail, TournamentPage, TournamentSummary, TournamentsStats } from '@utils/types'
import { appendPage, mergeFresh, type LoadedList } from './list'
import { NextUp } from './NextUp'
import { Summary } from './Summary'
import { Timeline } from './Timeline'
import { useStartRefresh } from './use-start-refresh'

const PAGE_SIZE = 20
/**
 * A rate-limited stats read waits this long when `Retry-After` can't be read, never longer than the cap, and never less
 * than the floor: `Retry-After: 0`, or a date a fast clock already passed, would otherwise retry in a tight loop.
 */
const STATS_RETRY_S = 15
const STATS_RETRY_MIN_S = 5
const STATS_RETRY_MAX_S = 60
const SHELL = 'relative mx-auto flex w-full max-w-page flex-col px-gutter'

type Banlist = Pick<TournamentSummary, 'banlist' | 'format'>

/** The banlists of `list`, the most played first. */
const banlistsOf = (list: TournamentSummary[]): Banlist[] => {
  const counts = new Map<string, { row: Banlist; count: number }>()
  for (const row of list) counts.set(row.banlist, { row, count: (counts.get(row.banlist)?.count ?? 0) + 1 })
  return [...counts.values()].sort((a, b) => b.count - a.count).map(({ row }) => row)
}

type TournamentBrowserProps = {
  /** The running tournament's page, if any. Separate from the list so its card survives every filter. */
  live: TournamentDetail | null
  first: TournamentPage
  upcoming: CalendarEntry[]
  /** When the server read the API, ISO. */
  now: string
}

export const TournamentBrowser = ({ live, first, upcoming, now }: TournamentBrowserProps) => {
  const t = useTranslations('Tournaments')
  const tl = useTranslations('Tournaments.list')
  const [banlist, setBanlist] = useState('')
  const [list, setList] = useState<LoadedList>({ ...first, banlist: '' })
  const [read, setRead] = useState(first)
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [stats, setStats] = useState<TournamentsStats | null>(null)
  // Over the stats rate limit: the counts say they're coming instead of failing, and the read tries again.
  const [statsBusy, setStatsBusy] = useState(false)
  const [statsAttempt, setStatsAttempt] = useState(0)

  const onStart = useStartRefresh(live !== null)
  const { tournaments, nextCursor } = list

  // The server read the first page again: the results take it without losing the filter or the older pages.
  if (read !== first) {
    setRead(first)
    setList((current) => mergeFresh(current, first))
  }

  // Only the newest answer wins: clicking two filters in a row must not resurrect the first one.
  const run = useRef(0)

  /* /tournaments/stats is seconds slow when its cache is cold, so it loads after paint and only feeds the
     filter's counts and older banlists — never the list itself. */
  useEffect(() => {
    const controller = new AbortController()
    let retry: ReturnType<typeof setTimeout> | undefined
    getTournamentsStats({}, controller.signal)
      .then((read) => {
        setStats(read)
        setStatsBusy(false)
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (isRateLimited(error)) {
          setStatsBusy(true)
          const wait = Math.max(STATS_RETRY_MIN_S, Math.min(error.retryAfter ?? STATS_RETRY_S, STATS_RETRY_MAX_S))
          retry = setTimeout(() => setStatsAttempt((n) => n + 1), wait * 1000)
          return
        }
        setStatsBusy(false)
        console.error(error)
      })
    return () => {
      controller.abort()
      clearTimeout(retry)
    }
  }, [statsAttempt])

  const load = async (filter: string, cursor?: string) => {
    const token = ++run.current
    setState('loading')
    try {
      const page = await listTournaments({ banlist: filter || undefined, limit: PAGE_SIZE, cursor })
      if (run.current !== token) return
      setList((current) => (cursor ? appendPage(current, page) : { ...page, banlist: filter }))
      setState('idle')
    } catch (error) {
      if (run.current !== token) return
      console.error(error)
      // The results didn't change, so neither does the filter: "Load more" needs the one its cursor came with.
      setBanlist(list.banlist)
      setState('error')
    }
  }

  const apply = (next: string) => {
    setBanlist(next)
    load(next)
  }

  // Banlists in play get a chip; the rest, known once the stats arrive, share a select.
  const current = banlistsOf(first.tournaments)
  const older = (stats?.banlists ?? []).filter((row) => !current.some((chip) => chip.banlist === row.banlist))
  const countOf = (row: Banlist) => stats?.banlists.find((total) => total.banlist === row.banlist)?.tournaments
  const [top] = current

  return (
    <>
      <div className={`${SHELL} isolate gap-7 pt-9 max-[720px]:pt-6`}>
        <PageMark />
        <header className="flex flex-col">
          <Eyebrow tone="ember" meta={t('browser.eyebrowMeta')}>
            {t('browser.eyebrow')}
          </Eyebrow>
          <h1 className="mt-3 mb-0 text-ink display-1">{t('browser.heading')}</h1>
          <p className="mt-2 mb-0 max-w-140 text-ink-dim body">{t('browser.lead')}</p>
        </header>

        {live ? <LiveRefresh /> : null}
        <NextUp live={live} upcoming={upcoming} now={now} onStart={onStart} />
        <AdBanner id="ad-top" placement="band" />
      </div>

      <PageAfter>
        <section aria-label={tl('results.label')} className={`${SHELL} gap-5 pt-12 max-[720px]:pt-9`}>
          <RailHead num="01" label={tl('results.label')} stamp={tl('results.stamp', { count: tournaments.length })} as="h2" className="px-0" />

          <div role="group" aria-label={t('browser.banlist')} className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
            <span className="mr-1 text-ink-muted signal-sm">{t('browser.banlist')}</span>
            <FilterChip pressed={!banlist} label={tl('results.all')} count={stats?.tournaments} onClick={() => apply('')} />
            {current.map((row) => (
              <FilterChip key={row.banlist} pressed={banlist === row.banlist} label={banlistLabel(row)} count={countOf(row)} onClick={() => apply(row.banlist)} />
            ))}
            {older.length ? (
              <Select
                aria-label={tl('results.moreBanlists')}
                options={[
                  { value: '', label: tl('results.moreBanlists') },
                  ...older.map((row) => ({ value: row.banlist, label: `${banlistLabel(row)} (${row.tournaments})` })),
                ]}
                value={older.some((row) => row.banlist === banlist) ? banlist : ''}
                onChange={(event) => apply(event.target.value)}
              />
            ) : null}
            {statsBusy ? (
              <span role="status" className="text-ink-muted signal-sm">
                {t('browser.statsBusy')}
              </span>
            ) : null}
          </div>

          {tournaments.length ? (
            <Timeline tournaments={tournaments} now={now} busy={state === 'loading'} />
          ) : (
            <EmptyBox title={t('browser.emptyTitle')}>{t('browser.emptyBanlist')}</EmptyBox>
          )}

          {state === 'error' ? (
            <p role="alert" className="m-0 text-crimson-lift body-sm">
              {t('browser.error')}
            </p>
          ) : null}

          {nextCursor ? (
            <div className="flex flex-wrap items-center gap-4">
              <Button variant="secondary" onClick={() => load(list.banlist, nextCursor)} disabled={state === 'loading'}>
                {state === 'loading' ? t('browser.loading') : tl('results.loadMore', { count: PAGE_SIZE })}
              </Button>
              <span className="text-ink-muted signal-sm">{tl('results.showing', { count: tournaments.length, cursor: nextCursor })}</span>
            </div>
          ) : null}

          <AdBanner id="ad-results" placement="band" />

          {/* Without the ad (VIP, phones) the other two share the width. */}
          <aside aria-label={tl('summary.label')} className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] items-start gap-5">
            <Summary list={first.tournaments} />
            <ArtCard
              href="/statistics"
              accent="cyan"
              art="/home-art.webp"
              artPosition="60% 30%"
              icon={<Icon name="chart" size={24} />}
              animation="spin"
              eyebrow={tl('report.label')}
              title={tl('report.title', { banlist: top ? banlistLabel(top) : t('browser.allBanlists') })}
              titleAs="h3"
              badge={top ? <FormatChip format={top.format} /> : undefined}
              chips={[tl('report.archetypes'), tl('report.winRates'), tl('report.topCards')]}
              footer={tl('report.open')}
              clamp={false}
            >
              {tl('report.body')}
            </ArtCard>
            <AdBanner id="ad-rail" placement="aside" />
          </aside>
        </section>
      </PageAfter>
    </>
  )
}
