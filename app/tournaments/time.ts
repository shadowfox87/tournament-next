/** `YYYY-MM-DD` of an instant: the reader's day in the browser, UTC on the server (it can't know the zone). */
export const dayOf = (iso: string, local: boolean) => {
  const at = new Date(iso)
  return local
    ? `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`
    : at.toISOString().slice(0, 10)
}

/** The hour of an instant, minutes as a fraction, in the same zone as `dayOf`. */
export const hourOf = (iso: string, local: boolean) => {
  const at = new Date(iso)
  return local ? at.getHours() + at.getMinutes() / 60 : at.getUTCHours() + at.getUTCMinutes() / 60
}

/** `today`, `tomorrow`, or nothing, for a day relative to `now`. */
export const relativeDay = (iso: string, now: string, local: boolean) => {
  const day = dayOf(iso, local)
  if (day === dayOf(now, local)) return 'today' as const
  if (day === dayOf(new Date(Date.parse(now) + 86_400_000).toISOString(), local)) return 'tomorrow' as const
  return null
}
