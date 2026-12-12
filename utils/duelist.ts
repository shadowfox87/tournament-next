/**
 * Names for duelists. The API sends a display name, or the username without its `@` when there is none, so a `null`
 * name only means the game has no Discord data for the duelist at all: rare in tournaments, common on the leaderboard.
 * Those still get a label, from their ID, so two of them in one list stay apart.
 */

/** A Discord snowflake shortened for display: `215223028244545536` → `2152…5536`. */
export const shortId = (id: string) => (id.length > 10 ? `${id.slice(0, 4)}…${id.slice(-4)}` : id)

/** The label of a duelist with no name: their ID. */
export const idLabel = (id: string) => `ID ${shortId(id)}`

/** `name` trimmed, or `null` when it is missing or blank. */
export const cleanName = (name: string | null | undefined) => name?.trim() || null

/** The name to show: `name`, else the ID label, else (no ID either) `fallback`. */
export const duelistLabel = (name: string | null | undefined, id: string | null | undefined, fallback = 'Unknown duelist') =>
  cleanName(name) ?? (id ? idLabel(id) : fallback)
