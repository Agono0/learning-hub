import { describe, expect, it } from 'vitest'
import {
  BulkAssembler,
  COOLDOWN_MS,
  CURSOR_SHED_FRACTION,
  MAX_BATCH_BYTES,
  PAGE_OPS_LIMIT,
  PAGE_OPS_WINDOW_MS,
  PageLimiter,
  SESSION_BATCH_LIMIT,
  SESSION_BATCH_WINDOW_MS,
  SESSION_CURSOR_LIMIT,
  STRIKES_FOR_COOLDOWN,
  STRIKE_WINDOW_MS,
  SessionLimiter,
  SlidingWindow,
  chunkBulk,
  textSize,
  type BulkChunk,
} from '../src/collaborative'

const batch = (bytes = 100, ops = 1, bulk = false) => ({ bytes, ops, bulk })

describe('SlidingWindow', () => {
  it('admits up to the limit and refuses the next one without recording it', () => {
    const w = new SlidingWindow(3, 1000)
    expect([w.take(0), w.take(1), w.take(2), w.take(3)]).toEqual([true, true, true, false])
    expect(w.count(3)).toBe(3)
  })

  it('frees a slot exactly when the oldest event leaves the window', () => {
    const w = new SlidingWindow(2, 1000)
    w.take(0)
    w.take(500)
    expect(w.fits(999)).toBe(false)
    expect(w.fits(1000)).toBe(true)
  })

  it('reports how long until n more events fit', () => {
    const w = new SlidingWindow(2, 1000)
    w.take(100)
    w.take(400)
    expect(w.retryAfter(500)).toBe(600)
    expect(w.retryAfter(500, 2)).toBe(900)
    expect(w.retryAfter(1200)).toBe(0)
    expect(w.retryAfter(500, 3)).toBe(Infinity)
  })

  it('takes several events at once or none', () => {
    const w = new SlidingWindow(5, 1000)
    expect(w.take(0, 3)).toBe(true)
    expect(w.take(0, 3)).toBe(false)
    expect(w.count(0)).toBe(3)
    expect(w.take(0, 2)).toBe(true)
  })

  it('rejects nonsense configuration', () => {
    expect(() => new SlidingWindow(0, 1000)).toThrow(RangeError)
    expect(() => new SlidingWindow(5, 0)).toThrow(RangeError)
  })
})

describe('SessionLimiter: batches', () => {
  it('accepts 100 batches in 10 s and refuses the 101st with a retry delay', () => {
    const s = new SessionLimiter()
    for (let i = 0; i < SESSION_BATCH_LIMIT; i += 1) expect(s.admitBatch(i, batch()).ok).toBe(true)
    const r = s.admitBatch(100, batch())
    expect(r.ok).toBe(false)
    if (r.ok || r.reason !== 'rate_limited') throw new Error('expected rate_limited')
    expect(r.cooldown).toBe(false)
    // The oldest batch was at t=0, so a slot opens when the window passes it.
    expect(r.retryAfterMs).toBe(SESSION_BATCH_WINDOW_MS - 100)
  })

  it('accepts again once the window has moved on', () => {
    const s = new SessionLimiter()
    for (let i = 0; i < SESSION_BATCH_LIMIT; i += 1) s.admitBatch(0, batch())
    expect(s.admitBatch(5000, batch()).ok).toBe(false)
    expect(s.admitBatch(SESSION_BATCH_WINDOW_MS, batch()).ok).toBe(true)
  })

  it('refuses a batch over the byte cap whether or not it is bulk', () => {
    const s = new SessionLimiter()
    expect(s.admitBatch(0, batch(MAX_BATCH_BYTES + 1))).toEqual({
      ok: false,
      reason: 'batch_too_large',
      bytes: MAX_BATCH_BYTES + 1,
    })
    expect(s.admitBatch(0, batch(MAX_BATCH_BYTES + 1, 1, true)).ok).toBe(false)
    expect(s.admitBatch(0, batch(MAX_BATCH_BYTES)).ok).toBe(true)
  })

  it('does not count a bulk batch against the batch limit', () => {
    const s = new SessionLimiter()
    for (let i = 0; i < 500; i += 1) expect(s.admitBatch(i, batch(100, 50, true)).ok).toBe(true)
    // The normal batches still have all their room.
    for (let i = 0; i < SESSION_BATCH_LIMIT; i += 1)
      expect(s.admitBatch(600, batch()).ok).toBe(true)
  })
})

describe('SessionLimiter: strikes and cool-down', () => {
  /** Fill the window so the next batch is over the limit. */
  const fill = (s: SessionLimiter, at: number) => {
    for (let i = 0; i < SESSION_BATCH_LIMIT; i += 1) s.admitBatch(at, batch())
  }

  it('starts a 30 s cool-down on the third over-limit event inside a minute', () => {
    const s = new SessionLimiter()
    fill(s, 0)
    const decisions = []
    for (let i = 0; i < STRIKES_FOR_COOLDOWN; i += 1)
      decisions.push(s.admitBatch(1000 + i, batch()))
    expect(decisions[0]).toMatchObject({ ok: false, cooldown: false })
    expect(decisions[1]).toMatchObject({ ok: false, cooldown: false })
    expect(decisions[2]).toMatchObject({ ok: false, cooldown: true })
    expect(s.isCoolingDown(1003)).toBe(true)
    expect(s.isCoolingDown(1002 + COOLDOWN_MS - 1)).toBe(true)
    expect(s.isCoolingDown(1002 + COOLDOWN_MS)).toBe(false)
  })

  it('does not start a cool-down when the strikes are more than a minute apart', () => {
    const s = new SessionLimiter()
    fill(s, 0)
    s.admitBatch(1000, batch())
    s.admitBatch(2000, batch())
    // Third strike, but the first two have aged out of the 60 s strike window.
    fill(s, 100_000)
    expect(STRIKE_WINDOW_MS).toBe(60_000)
    const r = s.admitBatch(100_001, batch())
    expect(r).toMatchObject({ ok: false, cooldown: false })
    expect(s.isCoolingDown(100_001)).toBe(false)
  })

  it('allows one batch per second during the cool-down', () => {
    const s = new SessionLimiter()
    fill(s, 0)
    for (let i = 0; i < STRIKES_FOR_COOLDOWN; i += 1) s.admitBatch(1000, batch())
    expect(s.isCoolingDown(1500)).toBe(true)
    // Within the first second after the batch that started the cool-down: refused.
    const early = s.admitBatch(1500, batch())
    expect(early).toMatchObject({ ok: false, cooldown: true })
    // A second later one batch goes through, the next waits.
    expect(s.admitBatch(2000, batch()).ok).toBe(true)
    expect(s.admitBatch(2500, batch())).toMatchObject({ ok: false, cooldown: true })
    expect(s.admitBatch(3000, batch()).ok).toBe(true)
  })

  it('does not let bulk skip the cool-down', () => {
    const s = new SessionLimiter()
    fill(s, 0)
    for (let i = 0; i < STRIKES_FOR_COOLDOWN; i += 1) s.admitBatch(1000, batch())
    expect(s.admitBatch(1200, batch(100, 10, true))).toMatchObject({ ok: false, cooldown: true })
  })

  it('returns to normal limits after the cool-down ends', () => {
    const s = new SessionLimiter()
    fill(s, 0)
    for (let i = 0; i < STRIKES_FOR_COOLDOWN; i += 1) s.admitBatch(1000, batch())
    const later = 1000 + COOLDOWN_MS + SESSION_BATCH_WINDOW_MS + 1
    expect(s.isCoolingDown(later)).toBe(false)
    for (let i = 0; i < SESSION_BATCH_LIMIT; i += 1)
      expect(s.admitBatch(later, batch()).ok).toBe(true)
  })
})

describe('SessionLimiter: cursors', () => {
  it('allows 20 cursor messages a second and drops the 21st', () => {
    const s = new SessionLimiter()
    for (let i = 0; i < SESSION_CURSOR_LIMIT; i += 1) expect(s.admitCursor(i).ok).toBe(true)
    expect(s.admitCursor(500)).toEqual({ ok: false, reason: 'rate_limited' })
    expect(s.admitCursor(1000).ok).toBe(true)
  })

  it('sheds cursors before any batch is refused', () => {
    const s = new SessionLimiter()
    const threshold = Math.ceil(SESSION_BATCH_LIMIT * CURSOR_SHED_FRACTION)
    for (let i = 0; i < threshold; i += 1) s.admitBatch(0, batch())
    // Batches are not yet refused, but cursors already are.
    expect(s.admitBatch(1, batch()).ok).toBe(true)
    expect(s.admitCursor(2)).toEqual({ ok: false, reason: 'shed' })
  })

  it('lets cursors through while the batch window is quiet', () => {
    const s = new SessionLimiter()
    for (let i = 0; i < 10; i += 1) s.admitBatch(0, batch())
    expect(s.admitCursor(1).ok).toBe(true)
  })

  it('drops cursors during a cool-down', () => {
    const s = new SessionLimiter()
    for (let i = 0; i < SESSION_BATCH_LIMIT; i += 1) s.admitBatch(0, batch())
    for (let i = 0; i < STRIKES_FOR_COOLDOWN; i += 1) s.admitBatch(1000, batch())
    expect(s.admitCursor(1100)).toEqual({ ok: false, reason: 'cooldown' })
  })

  it('counts drops and resets the count when read', () => {
    const s = new SessionLimiter()
    for (let i = 0; i < SESSION_CURSOR_LIMIT + 3; i += 1) s.admitCursor(0)
    for (let i = 0; i < SESSION_BATCH_LIMIT + 2; i += 1) s.admitBatch(0, batch())
    const counts = s.takeDropCounts()
    expect(counts.cursors).toBeGreaterThanOrEqual(3)
    expect(counts.batches).toBe(2)
    expect(s.takeDropCounts()).toEqual({ cursors: 0, batches: 0 })
  })
})

describe('PageLimiter', () => {
  it('admits 1,000 operations in 10 s across sessions and slows the rest down', () => {
    const p = new PageLimiter()
    expect(p.admitOps(0, 400).ok).toBe(true)
    expect(p.admitOps(1000, 400).ok).toBe(true)
    expect(p.admitOps(2000, 200).ok).toBe(true)
    const r = p.admitOps(3000, 100)
    expect(r).toMatchObject({ ok: false, reason: 'slow_down' })
    if (!r.ok) {
      // 100 slots open when the first 400 leave the window, at t = 10,000.
      expect(r.retryAfterMs).toBe(PAGE_OPS_WINDOW_MS - 3000)
    }
  })

  it('admits again after the advised delay', () => {
    const p = new PageLimiter()
    p.admitOps(0, PAGE_OPS_LIMIT)
    const r = p.admitOps(1000, 50)
    if (r.ok) throw new Error('expected slow_down')
    expect(p.admitOps(1000 + r.retryAfterMs, 50).ok).toBe(true)
  })

  it('counts refusals per minute for the debug panel', () => {
    const p = new PageLimiter()
    p.admitOps(0, PAGE_OPS_LIMIT)
    p.admitOps(10, 1)
    p.admitOps(20, 1)
    expect(p.dropsThisMinute(30)).toBe(2)
    expect(p.dropsThisMinute(61_000)).toBe(0)
  })

  it('refuses a request larger than the whole budget with the full window as its delay', () => {
    const p = new PageLimiter()
    expect(p.admitOps(0, PAGE_OPS_LIMIT + 1)).toEqual({
      ok: false,
      reason: 'slow_down',
      retryAfterMs: PAGE_OPS_WINDOW_MS,
    })
  })
})

describe('chunkBulk', () => {
  it('splits by bytes, keeps order, and numbers the chunks', () => {
    const items = Array.from({ length: 10 }, (_, i) => `item-${i}`)
    const r = chunkBulk(items, 'b1', () => 40, 100)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.chunks.map((c) => c.items.length)).toEqual([2, 2, 2, 2, 2])
    expect(r.chunks.map((c) => c.index)).toEqual([0, 1, 2, 3, 4])
    expect(r.chunks.every((c) => c.total === 5 && c.bulkId === 'b1')).toBe(true)
    expect(r.chunks.flatMap((c) => c.items)).toEqual(items)
    for (const c of r.chunks) expect(c.bytes).toBeLessThanOrEqual(100)
  })

  it('puts a 500 block paste into chunks that each fit the 16 KB cap', () => {
    const blocks = Array.from({ length: 500 }, (_, i) => `block ${i} ${'ع'.repeat(40)}`)
    const r = chunkBulk(blocks, 'paste', textSize)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.chunks.length).toBeGreaterThan(1)
    for (const c of r.chunks) expect(c.bytes).toBeLessThanOrEqual(MAX_BATCH_BYTES)
    expect(r.chunks.flatMap((c) => c.items)).toEqual(blocks)
  })

  it('reports an item too large for any chunk instead of dropping it', () => {
    const r = chunkBulk(['ok', 'x'.repeat(200), 'ok'], 'b', textSize, 100)
    expect(r).toEqual({ ok: false, error: 'op_too_large', itemIndex: 1, bytes: 200 })
  })

  it('returns no chunks for an empty batch', () => {
    expect(chunkBulk([], 'b', textSize)).toEqual({ ok: true, chunks: [] })
  })

  it('fits an item that is exactly the cap in a chunk of its own', () => {
    const r = chunkBulk(['a'.repeat(100), 'b'], 'b', textSize, 100)
    expect(r.ok && r.chunks.map((c) => c.items.length)).toEqual([1, 1])
  })
})

describe('BulkAssembler', () => {
  const chunk = (
    index: number,
    total: number,
    items: string[],
    bulkId = 'b',
  ): BulkChunk<string> => ({
    bulkId,
    index,
    total,
    items,
    bytes: 0,
  })

  it('releases nothing until the last chunk arrives, then everything in order', () => {
    const a = new BulkAssembler<string>('b')
    expect(a.add(chunk(0, 3, ['a', 'b']))).toEqual({ done: null })
    expect(a.isOpen).toBe(true)
    expect(a.add(chunk(2, 3, ['e']))).toEqual({ done: null })
    expect(a.add(chunk(1, 3, ['c', 'd']))).toEqual({ done: ['a', 'b', 'c', 'd', 'e'] })
    expect(a.isOpen).toBe(false)
  })

  it('treats a repeated chunk as a retry and keeps the first copy', () => {
    const a = new BulkAssembler<string>('b')
    a.add(chunk(0, 2, ['a']))
    a.add(chunk(0, 2, ['WRONG']))
    expect(a.received).toBe(1)
    expect(a.add(chunk(1, 2, ['b']))).toEqual({ done: ['a', 'b'] })
  })

  it('refuses a chunk for another bulk, a bad index, or a changed total', () => {
    const a = new BulkAssembler<string>('b')
    expect(a.add(chunk(0, 2, ['a'], 'other'))).toEqual({ error: 'wrong_bulk' })
    expect(a.add(chunk(5, 2, ['a']))).toEqual({ error: 'bad_index' })
    expect(a.add(chunk(-1, 2, ['a']))).toEqual({ error: 'bad_index' })
    expect(a.add(chunk(0, 0, ['a']))).toEqual({ error: 'bad_total' })
    a.add(chunk(0, 2, ['a']))
    expect(a.add(chunk(1, 3, ['b']))).toEqual({ error: 'bad_total' })
  })

  it('applies a chunked paste atomically: every block or none', () => {
    const blocks = Array.from({ length: 500 }, (_, i) => `block ${i}`)
    const r = chunkBulk(blocks, 'paste', textSize, 1000)
    if (!r.ok) throw new Error('chunking failed')
    const a = new BulkAssembler<string>('paste')
    let applied: string[] | null = null
    r.chunks.forEach((c, i) => {
      const out = a.add(c)
      if ('done' in out && out.done) applied = out.done
      // Before the last chunk, nothing has been applied.
      if (i < r.chunks.length - 1) expect(applied).toBeNull()
    })
    expect(applied).toEqual(blocks)
  })
})
