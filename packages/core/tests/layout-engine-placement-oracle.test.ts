import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { GRID_COLUMNS, parseLayoutDoc } from '../src/layout-engine/schema'

/**
 * The oracle: the three schemas this module validated a placement with, kept
 * verbatim. They were private, so the comparison runs through `parseLayoutDoc`:
 * a one-item document is accepted exactly when the oracle accepted that item,
 * which is the only thing a caller can observe.
 */
const int = (min: number, max: number) => z.number().int().min(min).max(max)

const oracleBox = z.strictObject({
  x: int(0, GRID_COLUMNS - 1),
  y: int(0, 2000),
  w: int(1, GRID_COLUMNS),
  h: int(1, 200),
})

const oracleId = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_.:-]+$/)

const oraclePlacement = z.object({
  id: oracleId,
  widget: z.string().min(1).max(64),
  config: z.record(z.string(), z.unknown()).default({}),
  pos: z
    .object({ sm: oracleBox.optional(), md: oracleBox.optional(), lg: oracleBox.optional() })
    .default({}),
  lock: z.boolean().optional(),
  hidden: z.boolean().optional(),
})

const box = { x: 0, y: 0, w: 4, h: 6 }
const placement = { id: 'card-1', widget: 'stats', config: { metric: 'reviews' }, pos: { sm: box } }

/** The same placement with one breakpoint box replaced, so a case stays one line. */
const withBox = (sm: unknown) => ({ ...placement, pos: { sm } })
const withPos = (pos: unknown) => ({ ...placement, pos })

const cases: { name: string; item: unknown }[] = [
  { name: 'a placement with one box', item: placement },
  { name: 'a placement with no config and no pos', item: { id: 'card-1', widget: 'stats' } },
  { name: 'a placement with all three boxes', item: withPos({ sm: box, md: box, lg: box }) },
  { name: 'a placement with a hidden flag', item: { ...placement, hidden: true } },
  { name: 'a placement with an unknown key, which is dropped', item: { ...placement, z: 1 } },
  { name: 'a placement with an empty id', item: { ...placement, id: '' } },
  { name: 'a placement with a space in the id', item: { ...placement, id: 'card 1' } },
  { name: 'a placement with a 65-character id', item: { ...placement, id: 'a'.repeat(65) } },
  { name: 'a placement with an empty widget', item: { ...placement, widget: '' } },
  {
    name: 'a placement with a 65-character widget',
    item: { ...placement, widget: 'w'.repeat(65) },
  },
  { name: 'a placement whose config is a list', item: { ...placement, config: [] } },
  { name: 'a placement whose config is null', item: { ...placement, config: null } },
  { name: 'a placement whose pos is a list', item: { ...placement, pos: [] } },
  { name: 'a placement with a non-boolean lock', item: { ...placement, lock: 'yes' } },
  { name: 'a box at the last column', item: withBox({ ...box, x: 11, w: 1 }) },
  { name: 'a box past the last column', item: { ...placement, pos: { sm: { ...box, x: 12 } } } },
  { name: 'a box past the last row', item: { ...placement, pos: { sm: { ...box, y: 2001 } } } },
  { name: 'a box with no width', item: { ...placement, pos: { sm: { ...box, w: 0 } } } },
  { name: 'a box taller than 200', item: { ...placement, pos: { sm: { ...box, h: 201 } } } },
  { name: 'a box with a fractional x', item: { ...placement, pos: { sm: { ...box, x: 0.5 } } } },
  { name: 'a box with an unknown key, which is refused', item: withBox({ ...box, z: 1 }) },
  { name: 'a placement that is not an object', item: 'card-1' },
  { name: 'a placement that is null', item: null },
]

function documentWith(item: unknown): unknown {
  return { v: 1, id: 'dash', name: 'Home', surface: 'dashboard', items: [item] }
}

describe('layout-engine/schema: the placement checks against the zod schemas', () => {
  it('accepts exactly the placements the zod schemas accepted', () => {
    for (const { name, item } of cases) {
      const expected = oraclePlacement.safeParse(item)
      const actual = parseLayoutDoc(documentWith(item))
      expect(actual.ok, name).toBe(expected.success)
    }
  })

  it('fills the config and pos defaults and clamps a box into the grid', () => {
    const result = parseLayoutDoc(
      documentWith({ id: 'card-1', widget: 'stats', pos: { sm: { x: 10, y: 3, w: 4, h: 6 } } }),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const item = result.doc.items[0]
    expect(item?.config).toEqual({})
    expect(item?.pos.sm).toEqual({ x: GRID_COLUMNS - 4, y: 3, w: 4, h: 6 })
  })

  it('keeps an unknown top-level field in extra and refuses a bad placement id', () => {
    const kept = parseLayoutDoc({ ...(documentWith(placement) as object), futureThing: { k: 1 } })
    expect(kept.ok).toBe(true)
    if (kept.ok) expect(kept.doc.extra).toEqual({ futureThing: { k: 1 } })
    expect(parseLayoutDoc({ ...(documentWith(placement) as object), id: 'dash board' }).ok).toBe(
      false,
    )
  })
})
