'use client'

/**
 * The public ranked leaderboard (design: https://claude.ai/artifact/Bi3WkghqHpeZpvNdDwiFh1,
 * RankedLeaderboard / LeaderboardPodium / Leaderboard / LadderSwitch), wired to
 * GET /ranked/leaderboard, or to GET /ranked/seasons/:code/standings for a closed season.
 * Controls, avatars, tier badges and the rail head are the shared ones in components/ui;
 * ./leaderboard.css holds the ladder switch, the podium and the ledger.
 */

import { Fragment, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { twMerge } from 'tailwind-merge'
import { useAuth } from '@contexts/auth/auth.context'
import { LocalTime } from '@omega/profile/local-time'
import { Alert } from '@ui/alert'
import { Avatar } from '@ui/avatar'
import { Button } from '@ui/button'
import { Select } from '@ui/field'
import { Icon } from '@ui/icon'
import { RailHead } from '@ui/rail-head'
import { TierBadge } from '@ui/tier-badge'
import { can } from '@utils/articles'
import { idLabel } from '@utils/duelist'
import { LEADERBOARD_PAGE_SIZE, RankedApiError, getLeaderboard, getSeasonStandings, refreshLeaderboard, type PageQuery } from '@utils/ranked'
import type { Cosmetics, LeaderboardEntry, LeaderboardPage, PastSeason, RankedLadderId, RankedSeason, Tier } from '@utils/types'
import './leaderboard.css'

const LADDERS: Record<RankedLadderId, { format: string; tone: string }> = {
  tcg: { format: 'TCG', tone: 'tcg' },
  genesys: { format: 'Genesys', tone: 'genesys' },
}
const IDS = Object.keys(LADDERS) as RankedLadderId[]

const fmtElo = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const fmtCount = (n: number) => n.toLocaleString('en-US')
const winRate = (w: number, l: number, d: number) => {
  const g = w + l + d
  return g ? (Math.round((w / g) * 1000) / 10).toFixed(1) + '%' : '—'
}
const pad2 = (n: number) => (n < 10 ? '0' : '') + n
const hm = (iso: string) => {
  const d = new Date(iso)
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes())
}
const HM: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
const DAY: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }
const profileHref = (id: string) => `/profile/${id}`
const seasonTitle = (s: Pick<RankedSeason, 'label' | 'ordinal'>) => s.label || `Season ${s.ordinal}`
/** Below rank 100 the API drops VIPs who hide this ladder's rating, and everyone else keeps their real rank. */
const HIDDEN_NOTE = 'Below rank 100, VIPs who hide their rating are left out, so a rank can be skipped.'
/** A new season shows no ladder for its first two hours: the first games don't make a ranking yet. */
const GATHER_MS = 2 * 3_600_000

type Row = {
  rank: number
  id: string
  name: string
  unnamed: boolean
  handle: string | null
  avatar: string | null
  cosmetics: Cosmetics
  tier: Tier
  elo: string
  w: number
  l: number
  d: number
  rate: string
  /** Places moved since the day's first sync: positive = climbed, 0 = unchanged or unknown. */
  change: number
  me: boolean
}

/** A blank name is no name: the handle names the duelist then (`@drewwww` → `drewwww`), as the profile does. */
const nameOf = (e: LeaderboardEntry) => e.name?.trim() || e.handle?.trim().replace(/^@/, '') || null

/** API entry → display row */
const entryRow = (e: LeaderboardEntry, meId?: string): Row => ({
  rank: e.rank,
  id: e.id,
  name: nameOf(e) ?? 'Unlinked duelist',
  unnamed: !nameOf(e),
  // No Discord data at all (common here): the ID under "Unlinked duelist", so two of them stay apart.
  handle: e.handle || (nameOf(e) ? null : idLabel(e.id)),
  avatar: e.avatar,
  cosmetics: e.cosmetics,
  tier: e.tier,
  elo: fmtElo(e.elo),
  w: e.wins,
  l: e.loses,
  d: e.draws,
  rate: winRate(e.wins, e.loses, e.draws),
  change: e.rankChange ?? 0,
  me: meId != null && e.id === meId,
})
const recordOf = (r: Row) => `${r.w}–${r.l}–${r.d}`

/** The podium's portraits drop from 64px to 48px once its cards stack (see the 900px container query). */
const PODIUM_PORTRAIT = '@max-[900px]:size-12'

const Who = ({ r, size, className }: { r: Row; size: 'sm' | 'lg'; className: string }) => (
  <>
    {r.unnamed ? (
      <span
        aria-hidden="true"
        className={twMerge('grid shrink-0 place-items-center border border-dashed border-line-mid bg-surface-200 text-ink-muted', size === 'sm' ? 'size-7' : 'size-16', size === 'lg' && PODIUM_PORTRAIT)}
      >
        <Icon name="user" size={size === 'sm' ? 16 : 28} />
      </span>
    ) : (
      <Avatar name={r.name} src={r.avatar} cosmetics={r.cosmetics} size={size} className={size === 'lg' ? PODIUM_PORTRAIT : undefined} />
    )}
    <span className={size === 'sm' ? 'oh-lb-id' : 'oh-podium-id'}>
      <Link className={twMerge(className, r.unnamed && 'is-anon')} href={profileHref(r.id)}>
        {r.name}
      </Link>
      {r.handle ? <span className="oh-lb-handle">{r.handle}</span> : null}
      {size === 'sm' ? (
        <span className="oh-lb-mini">
          <TierBadge tier={r.tier} className="h-5 text-[9px]" />
          <span>{recordOf(r) + ' · ' + r.rate}</span>
        </span>
      ) : null}
    </span>
  </>
)

/** Green up / red down since the day's first sync; nothing when the place didn't move. */
const RankMove = ({ change, className }: { change: number; className?: string }) => {
  if (!change) return null
  const up = change > 0
  const n = Math.abs(change)
  const label = `${up ? 'Up' : 'Down'} ${n} ${n === 1 ? 'place' : 'places'} today`
  return (
    <svg viewBox="0 0 10 8" role="img" aria-label={label} className={twMerge('size-2.5 shrink-0', up ? 'text-win' : 'rotate-180 text-loss', className)}>
      <title>{label}</title>
      <path d="M5 0l5 8H0z" fill="currentColor" />
    </svg>
  )
}

/* ---------- Leaderboard: rank 4 and below ---------- */
const COLS = ['#', 'Duelist', 'Tier', 'Rating', 'W–L–D', 'Win rate']

const Leaderboard = ({ rows, loading, label }: { rows: Row[]; loading: boolean; label: string }) => (
  <div className="oh-lb has-rate" role="table" aria-label={label}>
    <div className="oh-lb-row oh-lb-head" role="row">
      {COLS.map((c, i) => (
        <span
          key={c}
          role="columnheader"
          className={twMerge(i === 2 && 'oh-lb-c-tier', i >= 4 && 'oh-lb-c-extra')}
          style={{ textAlign: i === 0 ? 'center' : i >= 3 ? 'right' : 'left' }}
        >
          {c}
        </span>
      ))}
    </div>
    {rows.map((r) => (
      <div key={r.id} className={twMerge('oh-lb-row', r.me && 'is-me')} role="row">
        <span className={twMerge('oh-lb-rank flex items-center justify-center gap-1', r.rank <= 3 && `p${r.rank}`)} role="cell">
          {r.rank}
          <RankMove change={r.change} />
        </span>
        <span className="oh-lb-who" role="cell">
          <Who r={r} size="sm" className="oh-lb-name" />
        </span>
        <span role="cell" className="oh-lb-c-tier">
          <TierBadge tier={r.tier} />
        </span>
        <span className="oh-lb-elo" role="cell">
          {r.elo}
        </span>
        <span className="oh-lb-num oh-lb-c-extra" role="cell">
          <span className="oh-lb-rec">
            <b className="text-win">{r.w}</b>–<b className="text-loss">{r.l}</b>–<b className="text-draw">{r.d}</b>
          </span>
        </span>
        <span className="oh-lb-num oh-lb-c-extra" role="cell">
          {r.rate}
        </span>
      </div>
    ))}
    {loading
      ? [0, 1, 2, 3, 4].map((i) => (
          <div key={'s' + i} className="oh-lb-row oh-lb-skel" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        ))
      : null}
  </div>
)

/* ---------- LeaderboardPodium: ranks 1–3 ---------- */
const PLACE = ['First', 'Second', 'Third']

const LeaderboardPodium = ({ rows, label }: { rows: Row[]; label: string }) =>
  rows.length ? (
    <ol className={twMerge('oh-podium', `is-${rows.length}`)} aria-label={label}>
      {rows.map((r) => (
        <li key={r.id} className={twMerge('cut notch oh-podium-card', `p${r.rank}`, r.me && 'is-me')}>
          <div className="oh-podium-top">
            <span className="flex items-end gap-1.5">
              {/* A name on a plain span isn't read out: the place is hidden text, the figure is for the eye. */}
              <span className="oh-podium-rank">
                <span aria-hidden="true">{r.rank}</span>
                <span className="sr-only">{PLACE[r.rank - 1] + ' place'}</span>
              </span>
              <RankMove change={r.change} className="size-3" />
            </span>
            <TierBadge tier={r.tier} />
          </div>
          <div className="oh-podium-who">
            <Who r={r} size="lg" className="oh-podium-name" />
          </div>
          <dl className="oh-podium-stats">
            <div className="is-elo">
              <dt>Rating</dt>
              <dd>{r.elo}</dd>
            </div>
            <div>
              <dt>W–L–D</dt>
              <dd>{recordOf(r)}</dd>
            </div>
            <div>
              <dt>Win rate</dt>
              <dd>{r.rate}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ol>
  ) : null

/* ---------- LadderSwitch: one tab per ladder ---------- */
const LadderSwitch = ({
  value,
  onChange,
  controls,
}: {
  value: RankedLadderId
  onChange: (id: RankedLadderId) => void
  controls: string
}) => {
  const key = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!n) return
    e.preventDefault()
    const next = (i + n + IDS.length) % IDS.length
    onChange(IDS[next] ?? value)
    e.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
  }
  return (
    <div className="oh-ladders" role="tablist" aria-label="Ranked ladder">
      {IDS.map((id, i) => {
        const sel = id === value
        const L = LADDERS[id]
        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={`ladder-tab-${id}`}
            aria-selected={sel}
            aria-controls={controls}
            tabIndex={sel ? 0 : -1}
            className={twMerge('cut oh-ladder', `is-${L.tone}`)}
            onClick={() => onChange(id)}
            onKeyDown={(e) => key(e, i)}
          >
            <span className="oh-ladder-sq" aria-hidden="true" />
            <span className="oh-ladder-name">{L.format}</span>
          </button>
        )
      })}
    </div>
  )
}

/* ---------- RankedLeaderboard: the whole public list ---------- */
type Board = {
  status: 'idle' | 'loading' | 'ready' | 'more' | 'error'
  season: Pick<RankedSeason, 'label' | 'ordinal' | 'startsAt'> | null
  syncedAt: string | null
  entries: LeaderboardEntry[]
  nextCursor: string | null
}
/** `board`: the notice is about that board only, and hides while another is shown. */
type Notice = { tone: 'info' | 'negative'; title: string; body: string; board?: string }

/** Boards are kept per ladder and season. No `code` is the open season, live; `/` never appears in a code. */
const boardKey = (ladder: RankedLadderId, code?: string) => (code ? `${ladder}/${code}` : ladder)

/** A closed season never changes, so its `null` `syncedAt` also means a walk has no refresh to cross. */
const readPage = (ladder: RankedLadderId, code: string | undefined, query: PageQuery): Promise<Omit<Board, 'status'>> =>
  code ? getSeasonStandings(code, query).then((pg) => ({ ...pg, syncedAt: null })) : getLeaderboard(ladder, query)

/** A fallback page (API unreachable at render) has no `syncedAt`: show it as the error it is. */
const fromPage = (pg: LeaderboardPage): Board => ({
  status: pg.syncedAt ? 'ready' : 'error',
  season: pg.season,
  syncedAt: pg.syncedAt,
  entries: pg.entries,
  nextCursor: pg.nextCursor,
})

const IDLE: Board = { status: 'idle', season: null, syncedAt: null, entries: [], nextCursor: null }

export const LeaderboardBrowser = ({
  initial,
  past,
}: {
  initial: Record<RankedLadderId, LeaderboardPage>
  past: Record<RankedLadderId, PastSeason[]>
}) => {
  const { user } = useAuth()
  const meId = user?.id
  const limit = LEADERBOARD_PAGE_SIZE
  const [ladder, setLadder] = useState<RankedLadderId>('tcg')
  const [picked, setPicked] = useState<Partial<Record<RankedLadderId, string>>>({})
  const [boards, setBoards] = useState<Partial<Record<string, Board>>>(() => ({
    [boardKey('tcg')]: fromPage(initial.tcg),
    [boardKey('genesys')]: fromPage(initial.genesys),
  }))
  const [notice, setNotice] = useState<Notice | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const code = picked[ladder]
  const key = boardKey(ladder, code)
  const st = boards[key] ?? IDLE

  /* Every read of a board takes a ticket; an answer whose ticket is no longer that board's latest is dropped. Without it a
     slow "more" could land after a refresh and write the old list, and its old cursor, back over the fresh one. */
  const tickets = useRef<Record<string, number>>({})
  const ticket = (k: string) => (tickets.current[k] = (tickets.current[k] ?? 0) + 1)
  const current = (k: string, t: number) => tickets.current[k] === t
  /** Ladders refreshed by an admin on this page: their live reads skip the browser cache from then on, every page of them. */
  const refreshed = useRef(new Set<RankedLadderId>())
  /** What's on screen now, for answers that arrive after the user moved on. */
  const view = useRef({ ladder, code })
  useEffect(() => {
    view.current = { ladder, code }
  })

  const setL = (k: string, v: Partial<Board>) =>
    setBoards((o) => ({ ...o, [k]: { ...(o[k] ?? IDLE), ...v } }))

  /** Closed seasons never change and aren't refreshed, so only a live read can need the cache skipped. */
  const query = (id: RankedLadderId, seasonCode: string | undefined, q: PageQuery): PageQuery =>
    !seasonCode && refreshed.current.has(id) ? { ...q, reload: true } : q

  const loadTop = (id: RankedLadderId, seasonCode?: string) => {
    const k = boardKey(id, seasonCode)
    const t = ticket(k)
    setL(k, { status: 'loading', entries: [], nextCursor: null })
    return readPage(id, seasonCode, query(id, seasonCode, { limit })).then(
      (pg) => current(k, t) && setL(k, { status: 'ready', season: pg.season, syncedAt: pg.syncedAt, entries: pg.entries, nextCursor: pg.nextCursor }),
      () => current(k, t) && setL(k, { status: 'error' }),
    )
  }

  const choose = (id: RankedLadderId) => {
    setLadder(id)
    if (!boards[boardKey(id, picked[id])]) loadTop(id, picked[id])
  }

  const pick = (seasonCode?: string) => {
    setPicked((o) => ({ ...o, [ladder]: seasonCode }))
    if (!boards[boardKey(ladder, seasonCode)]) loadTop(ladder, seasonCode)
  }

  /* A page can come back short, even empty, while `nextCursor` is still set (hidden VIPs are dropped after the
     page is cut): only a `null` cursor ends the ladder, so the button stays until then. */
  const more = () => {
    const id = ladder
    const k = key
    const cur = st
    if (!cur.nextCursor) return
    const t = ticket(k)
    setL(k, { status: 'more' })
    readPage(id, code, query(id, code, { cursor: cur.nextCursor, limit })).then(
      (pg) => {
        if (!current(k, t)) return
        /* `rank` is recomputed by every read, so a walk that crosses one can skip or repeat a duelist. */
        if (pg.syncedAt !== cur.syncedAt) {
          setNotice({
            tone: 'info',
            title: 'The ladder was re-read',
            body: `The list refreshed at ${hm(pg.syncedAt ?? new Date().toISOString())} while you were paging, so ranks may have moved. You're back at the top of the new read.`,
            board: k,
          })
          return loadTop(id, code)
        }
        setL(k, { status: 'ready', entries: cur.entries.concat(pg.entries), nextCursor: pg.nextCursor })
      },
      () => {
        if (!current(k, t)) return
        setL(k, { status: 'ready' })
        setNotice({ tone: 'negative', title: "Couldn't load more", body: "The next page didn't arrive. Try again in a moment.", board: k })
      },
    )
  }

  const refresh = () => {
    setRefreshing(true)
    refreshLeaderboard().then(
      (r) => {
        setRefreshing(false)
        setNotice({
          tone: 'info',
          title: 'Leaderboard re-read at ' + hm(r.readAt),
          body: `TCG ${fmtCount(r.tcg)} duelists · Genesys ${fmtCount(r.genesys)} duelists. The 30-minute cache now starts from this read.`,
        })
        const live = IDS.map((id) => boardKey(id))
        for (const id of IDS) refreshed.current.add(id)
        // Late answers for the old live reads are void; closed seasons didn't change, so they stay.
        live.forEach(ticket)
        setBoards((o) => Object.fromEntries(Object.entries(o).filter(([k]) => !live.includes(k))))
        // Reload what's on screen now, which may not be the ladder the button was pressed on. The other one loads when chosen.
        const now = view.current
        if (!now.code) loadTop(now.ladder)
      },
      (e) => {
        setRefreshing(false)
        const status = e instanceof RankedApiError ? e.status : 0
        setNotice(
          status === 401
            ? { tone: 'negative', title: 'Your session ended', body: 'Sign in again to refresh the leaderboard.' }
            : status === 403
              ? { tone: 'negative', title: 'Only admins can refresh the leaderboard', body: "Your session doesn't have system.manage." }
              : { tone: 'negative', title: 'Refresh failed', body: "The game server didn't answer. The list you see is still the last read." },
        )
      },
    )
  }

  const L = LADDERS[ladder]
  const closed = past[ladder].find((s) => s.code === code)
  const open = boards[boardKey(ladder)]?.season
  const season = closed ?? st.season
  const entries = st.entries
  const seasonName = season ? seasonTitle(season) : null
  const rows = entries.map((e) => entryRow(e, meId))
  const loading = st.status === 'loading' || st.status === 'idle'
  /*
   * When the open season started: the API's own `startsAt`, which also covers a ladder's first season (no closed one
   * before it) and a failed or stale archive read. An older API lacks it: then the newest closed season's end, since
   * the next one opens the same instant. The clock is the read's own `syncedAt`, so the ladder opens with the first
   * read past the two hours.
   */
  const opened = (closed ? undefined : st.season?.startsAt) ?? past[ladder][0]?.endsAt
  const opensAt =
    !closed && opened && st.syncedAt && Date.parse(st.syncedAt) - Date.parse(opened) < GATHER_MS
      ? new Date(Date.parse(opened) + GATHER_MS).toISOString()
      : null
  const panelId = 'ladder-panel'

  return (
    <div className={twMerge('oh-rl', `is-${L.tone}`)}>
      <div className="oh-rl-bar">
        <div className="oh-rl-pick">
          <LadderSwitch value={ladder} onChange={choose} controls={panelId} />
          {past[ladder].length ? (
            <Select
              prefix="Season"
              aria-label="Season"
              value={code ?? ''}
              onChange={(e) => pick(e.target.value || undefined)}
              options={[
                { value: '', label: open ? `${seasonTitle(open)} · open` : 'Open season' },
                ...past[ladder].map((s) => ({ value: s.code, label: seasonTitle(s) })),
              ]}
            />
          ) : null}
        </div>
        <div className="oh-rl-meta">
          <span className="oh-rl-stamp" aria-live="polite">
            {closed ? (
              <>
                Ended <LocalTime iso={closed.endsAt} options={DAY} />
              </>
            ) : (
              <>
                <span aria-hidden="true" className="size-1.5 rounded-round bg-win" />
                {st.syncedAt ? (
                  <>
                    Read <LocalTime iso={st.syncedAt} options={HM} /> · refreshes every 30 min
                  </>
                ) : (
                  'Reading the ladder…'
                )}
              </>
            )}
          </span>
          {!closed && can(user, 'system.manage') ? (
            <Button variant="secondary" size="sm" disabled={refreshing} onClick={refresh}>
              <Icon name="refresh" />
              {refreshing ? 'Refreshing…' : 'Refresh leaderboard'}
            </Button>
          ) : null}
        </div>
      </div>

      {notice && (!notice.board || notice.board === key) ? (
        <Alert
          tone={notice.tone}
          edged
          title={notice.title}
          action={
            <Button variant="ghost" size="icon-sm" aria-label="Dismiss" onClick={() => setNotice(null)}>
              <Icon name="close" />
            </Button>
          }
        >
          {notice.body}
        </Alert>
      ) : null}

      <section id={panelId} role="tabpanel" aria-labelledby={`ladder-tab-${ladder}`} className="oh-rl-panel">
        {/* `px-0!`: tailwind-merge doesn't know `px-gutter`, so a plain `px-0` loses to it. The h2 keeps the mono label. */}
        <RailHead
          as="h2"
          className="px-0! [&_h2]:font-mono"
          num="01"
          label={L.format + (seasonName ? ' · ' + seasonName : '')}
          stamp={
            closed || season ? (
              <span className="@max-[620px]:hidden">{closed ? 'Final results' : "Season W–L–D counts from the season's start"}</span>
            ) : null
          }
        />
        {st.status === 'error' ? (
          <div className="oh-rl-empty dots">
            <h3>Couldn&apos;t read the ladder</h3>
            <p>The leaderboard didn&apos;t load. The game server may be busy.</p>
            <Button variant="primary" onClick={() => loadTop(ladder, code)}>
              Try again
            </Button>
          </div>
        ) : !loading && !season ? (
          <div className="oh-rl-empty dots">
            <h3>No open {L.format} season</h3>
            <p>There&apos;s no season running on this ladder right now, so there&apos;s nothing to rank.</p>
          </div>
        ) : !loading && (opensAt || !entries.length) ? (
          <div className="oh-rl-empty dots">
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed 60×56 mark, as in the bundle */}
            <img src="/omega-mark.png" alt="" />
            {opensAt ? (
              <>
                <h3>We&apos;re gathering data for {seasonName}</h3>
                <p>
                  The season just opened and the ladder is still taking shape. The leaderboard opens around{' '}
                  <LocalTime iso={opensAt} options={HM} />, two hours after the season started.
                </p>
              </>
            ) : (
              <>
                <h3>Nobody has played {seasonName} yet</h3>
                <p>The season just started. The first ranked {L.format} game puts its players on the board.</p>
              </>
            )}
          </div>
        ) : (
          <Fragment>
            {loading ? (
              <div className="oh-podium-skel" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            ) : (
              <LeaderboardPodium rows={rows.slice(0, 3)} label={`Top three, ${L.format}`} />
            )}
            {rows.length > 3 || loading ? (
              <Leaderboard
                rows={rows.slice(3)}
                loading={loading || st.status === 'more'}
                label={`${L.format} ladder, rank 4 and below`}
              />
            ) : null}
            <div className="oh-rl-foot">
              {/* Ranks can skip below 100 (hidden VIPs), so the last rank isn't a count. */}
              <span className="oh-rl-count">{entries.length ? `Showing ranks 1–${entries.at(-1)?.rank}` : ''}</span>
              {st.nextCursor ? (
                <Button variant="secondary" onClick={more} disabled={st.status === 'more'}>
                  {st.status === 'more' ? null : <Icon name="down" />}
                  {st.status === 'more' ? 'Loading…' : `Show ${limit} more`}
                </Button>
              ) : entries.length && !loading ? (
                <span className="oh-rl-count">End of the ladder</span>
              ) : null}
            </div>
          </Fragment>
        )}
      </section>

      <p className="oh-rl-note">
        {closed
          ? `Rating, tier and rank are frozen as ${seasonName} closed. W–L–D counts only games in that season, and names and avatars are current. ${HIDDEN_NOTE}`
          : `Rating and tier are read from the game server and cached for 30 minutes, so a profile can be a little ahead of this list. W–L–D counts only games in the open season. Only duelists who have played it are listed. ${HIDDEN_NOTE}`}
      </p>
    </div>
  )
}
