import { describe, expect, it } from 'vitest'
import { SLOT_HOURS, placeDay } from './place-day'

const right = (block: { left: number; width: number }) => block.left + block.width

describe('placeDay', () => {
  it('places a block at its start, wide enough to read', () => {
    const { blocks, rows } = placeDay([{ start: 6, hours: 1 }])
    expect(rows).toBe(1)
    expect(blocks[0]).toMatchObject({ row: 0, left: 25 })
    expect(blocks[0]!.width).toBeCloseTo((SLOT_HOURS / 24) * 100)
    expect(blocks[0]!.ran).toBeCloseTo((1 / SLOT_HOURS) * 100)
  })

  it('keeps the given order and moves a block that would overlap to the next row', () => {
    const { blocks, rows } = placeDay([{ start: 12, hours: 1 }, { start: 8, hours: 1 }, { start: 7, hours: 1 }])
    expect(blocks.map((block) => block.row)).toEqual([0, 1, 0])
    expect(rows).toBe(2)
  })

  it('keeps a late block, and one that runs past midnight, inside the day', () => {
    for (const event of [{ start: 23.5, hours: 1 }, { start: 20, hours: 8 }]) {
      const block = placeDay([event]).blocks[0]!
      expect(right(block)).toBeLessThanOrEqual(100.0001)
      expect(block.ran).toBeLessThanOrEqual(100)
    }
  })

  it('cuts an event at midnight instead of moving its start', () => {
    expect(placeDay([{ start: 20, hours: 8 }]).blocks[0]).toMatchObject({ left: (20 / 24) * 100, width: (4 / 24) * 100, ran: 100 })
  })

  it('keeps blocks that only touch on one row', () => {
    expect(placeDay([{ start: 4, hours: 4 }, { start: 8, hours: 4 }]).rows).toBe(1)
  })

  it('checks the shifted position of late blocks for overlap', () => {
    const { blocks } = placeDay([{ start: 23.5, hours: 0.5 }, { start: 20.5, hours: 1 }])
    expect(blocks[0]!.row).not.toBe(blocks[1]!.row)
  })

  it('has one row for an empty day', () => {
    expect(placeDay([])).toEqual({ blocks: [], rows: 1 })
  })
})
