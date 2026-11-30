import type { TournamentPage } from '@utils/types'

/** The results on screen, with the banlist they were loaded for (`''`: all): their cursor only works with it. */
export type LoadedList = TournamentPage & { banlist: string }

/**
 * A new read of the first, unfiltered page. Its rows replace their old copies (a live tournament may have ended),
 * new ones go first, and the older pages already loaded stay, with their cursor.
 */
export const mergeFresh = (list: LoadedList, fresh: TournamentPage): LoadedList => {
  const rows = fresh.tournaments.filter((row) => !list.banlist || row.banlist === list.banlist)
  const ids = new Set(rows.map((row) => row.id))
  return {
    ...list,
    tournaments: [...rows, ...list.tournaments.filter((row) => !ids.has(row.id))].sort((a, b) => b.id - a.id),
    // Nothing was loaded, so there's no cursor to keep. The fresh one belongs to the unfiltered list.
    nextCursor: !list.banlist && !list.tournaments.length ? fresh.nextCursor : list.nextCursor,
  }
}

/** The next, older page after the rows on screen. */
export const appendPage = (list: LoadedList, page: TournamentPage): LoadedList => {
  const ids = new Set(list.tournaments.map((row) => row.id))
  return { ...list, tournaments: [...list.tournaments, ...page.tournaments.filter((row) => !ids.has(row.id))], nextCursor: page.nextCursor }
}
