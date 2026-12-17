/** The narrowest block, in hours: a time, an id and a name need about 94px of the 838px the narrowest day gets. */
export const SLOT_HOURS = 2.7
const DAY_HOURS = 24

type TimelineEvent = {
  /** Hour of the day, with minutes as a fraction. */
  start: number
  /** How long it ran, in hours. */
  hours: number
}

type TimelineBlock = {
  row: number
  /** Percentages of the day. */
  left: number
  width: number
  /** How much of the block it ran, in percent: most tournaments are shorter than the narrowest block. */
  ran: number
}

/**
 * Blocks of one day, in the order given. Each starts at its own hour, except that a late one shifts left to end at
 * midnight. A block that would cover an earlier one takes the next row: widths are shares of the day, so this holds
 * at every page width.
 */
export const placeDay = (events: TimelineEvent[]): { blocks: TimelineBlock[]; rows: number } => {
  const boxes = events.map(({ start, hours }) => {
    const ran = Math.min(hours, DAY_HOURS - start)
    const width = Math.max(ran, SLOT_HOURS)
    return { start: Math.min(start, DAY_HOURS - width), width, ran, row: 0 }
  })
  /** Where each row is free from. */
  const ends: number[] = []
  for (const box of [...boxes].sort((a, b) => a.start - b.start)) {
    const free = ends.findIndex((end) => end <= box.start)
    box.row = free === -1 ? ends.length : free
    ends[box.row] = box.start + box.width
  }
  const share = (hours: number) => (hours / DAY_HOURS) * 100
  return {
    blocks: boxes.map(({ start, width, ran, row }) => ({ row, left: share(start), width: share(width), ran: (ran / width) * 100 })),
    rows: Math.max(1, ends.length),
  }
}
