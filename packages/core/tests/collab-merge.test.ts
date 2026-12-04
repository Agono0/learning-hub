import { describe, expect, it } from 'vitest'
import { PageDoc, Rga, compareIds, type Op } from '../src/collab-merge'

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const ALPHABET = ['a', 'b', 'c', ' ', 'م', 'ر', 'ح', 'ب', 'ا', '\u200d', '\u064e']

/** Seed a shared page, then let two replicas edit it offline. Returns both. */
function offlineRun(seed: number, scale = 1) {
  const rand = rng(seed)
  const base = new PageDoc('base')
  const nBlocks = 30
  for (let i = 0; i < nBlocks; i += 1) {
    base.insertBlock(i, `b${i}`)
    base.insertText(`b${i}`, 0, 'مرحبا hello')
  }
  const a = new PageDoc('A')
  const b = new PageDoc('B')
  a.merge(base.log)
  b.merge(base.log)
  const docs = [a, b]
  const edited = new Set<string>()
  for (let step = 0; step < 500 * scale; step += 1) {
    const d = docs[step % 2]!
    const ids = d.blockIds()
    if (ids.length === 0) break
    const id = ids[Math.floor(rand() * ids.length)]!
    const len = d.textOf(id).length
    if (rand() < 0.7 || len < 3) {
      d.insertText(
        id,
        Math.floor(rand() * (len + 1)),
        ALPHABET[Math.floor(rand() * ALPHABET.length)]!,
      )
    } else d.deleteText(id, Math.floor(rand() * (len - 1)), 1 + Math.floor(rand() * 2))
    edited.add(`${step % 2}:${id}`)
  }
  for (let m = 0; m < 40 * scale; m += 1) {
    const d = docs[m % 2]!
    const n = d.blockIds().length
    d.moveBlock(Math.floor(rand() * n), Math.floor(rand() * n))
  }
  for (let k = 0; k < 10 * scale; k += 1) {
    // A deletes a block B edited; B edits that block again.
    const victim = a.blockIds()[Math.floor(rand() * a.blockIds().length)]!
    a.deleteBlock(a.blockIds().indexOf(victim))
    if (b.blockIds().includes(victim)) b.insertText(victim, 0, 'x')
  }
  return { a, b }
}

/**
 * The same shape as `offlineRun`, with three replicas instead of two (COL-010 acceptance: convergence
 * "with two and three clients"). Three is not two plus one: with three, a block can be deleted by one
 * replica while the other two are editing it, and two replicas can insert at the same anchor while the
 * third moves the block between them - the cases a pairwise test cannot produce.
 *
 * What this does not prove: it is order-sensitive, not loss-sensitive. Each replica's log carries the
 * operations it received, so the union below holds most operations more than once, and dropping a
 * single operation from one delivery order still converges (measured: one op dropped, all 100 seeds
 * pass; five dropped, seed 1 fails). Do not read "duplicated" in the name above as "loss-proof".
 */
function offlineRunThree(seed: number, scale = 1) {
  const rand = rng(seed)
  const base = new PageDoc('base')
  const nBlocks = 20
  for (let i = 0; i < nBlocks; i += 1) {
    base.insertBlock(i, `b${i}`)
    base.insertText(`b${i}`, 0, 'مرحبا hello')
  }
  const docs = ['A', 'B', 'C'].map((id) => {
    const d = new PageDoc(id)
    d.merge(base.log)
    return d
  })
  for (let step = 0; step < 300 * scale; step += 1) {
    const d = docs[step % 3]!
    const ids = d.blockIds()
    if (ids.length === 0) break
    const id = ids[Math.floor(rand() * ids.length)]!
    const len = d.textOf(id).length
    if (rand() < 0.7 || len < 3) {
      d.insertText(
        id,
        Math.floor(rand() * (len + 1)),
        ALPHABET[Math.floor(rand() * ALPHABET.length)]!,
      )
    } else d.deleteText(id, Math.floor(rand() * (len - 1)), 1 + Math.floor(rand() * 2))
  }
  for (let m = 0; m < 30 * scale; m += 1) {
    const d = docs[m % 3]!
    const n = d.blockIds().length
    d.moveBlock(Math.floor(rand() * n), Math.floor(rand() * n))
  }
  for (let k = 0; k < 8 * scale; k += 1) {
    // One replica deletes a block the other two are still editing.
    const deleter = docs[k % 3]!
    const victim = deleter.blockIds()[Math.floor(rand() * deleter.blockIds().length)]!
    deleter.deleteBlock(deleter.blockIds().indexOf(victim))
    for (const other of docs)
      if (other !== deleter && other.blockIds().includes(victim)) {
        other.insertText(victim, 0, 'x')
      }
  }
  return docs
}

describe('Rga', () => {
  it('orders concurrent inserts after the same element by id, higher first', () => {
    const x = new Rga<string>()
    const y = new Rga<string>()
    const i1 = { c: 1, r: 'A' }
    const i2 = { c: 1, r: 'B' }
    for (const r of [x, y]) r.insert({ c: 0, r: 'z' }, null, '.')
    x.insert(i1, { c: 0, r: 'z' }, 'a')
    x.insert(i2, { c: 0, r: 'z' }, 'b')
    y.insert(i2, { c: 0, r: 'z' }, 'b')
    y.insert(i1, { c: 0, r: 'z' }, 'a')
    expect(
      x
        .toArray()
        .map((e) => e.value)
        .join(''),
    ).toBe('.ba')
    expect(
      y
        .toArray()
        .map((e) => e.value)
        .join(''),
    ).toBe('.ba')
    expect(compareIds(i1, i2)).toBeLessThan(0)
  })

  it('refuses an unknown anchor and a repeated id, and deletes idempotently', () => {
    const r = new Rga<string>()
    expect(r.insert({ c: 1, r: 'A' }, { c: 9, r: 'Q' }, 'x')).toBe(false)
    expect(r.insert({ c: 1, r: 'A' }, null, 'x')).toBe(true)
    expect(r.insert({ c: 1, r: 'A' }, null, 'x')).toBe(false)
    expect(r.delete({ c: 1, r: 'A' })).toBe(true)
    expect(r.delete({ c: 1, r: 'A' })).toBe(true)
    expect(r.delete({ c: 5, r: 'A' })).toBe(false)
    expect(r.toArray()).toEqual([])
  })
})

describe('PageDoc', () => {
  it('edits text and blocks locally', () => {
    const d = new PageDoc('A')
    d.insertBlock(0, 'one')
    d.insertBlock(1, 'two')
    d.insertText('one', 0, 'hello')
    d.insertText('one', 5, ' world')
    d.deleteText('one', 0, 6)
    d.moveBlock(0, 1)
    expect(d.serialize()).toEqual([
      { id: 'two', text: '' },
      { id: 'one', text: 'world' },
    ])
    d.deleteBlock(0)
    expect(d.blockIds()).toEqual(['one'])
  })

  it('converges after 7 days offline: 500 text edits, 40 moves, 10 deletes of edited blocks (100 runs)', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const { a, b } = offlineRun(seed)
      const aLog = [...a.log]
      const bLog = [...b.log]
      a.merge(bLog)
      b.merge(aLog)
      expect(a.toJSON(), `seed ${seed}`).toBe(b.toJSON())
      expect(a.pendingCount).toBe(0)
      expect(b.pendingCount).toBe(0)
    }
  })

  it('converges with three clients: 300 edits, 30 moves, 8 delete/edit races (100 runs)', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const docs = offlineRunThree(seed)
      // Every replica's operations, delivered to a fresh document in three different orders: the union
      // has to produce one state whatever order it arrives in.
      const all = docs.flatMap((d) => [...d.log])
      const orders = [
        all,
        [...all].reverse(),
        [...all.slice(all.length >> 1), ...all.slice(0, all.length >> 1)],
      ]
      const states = orders.map((order) => {
        const fresh = new PageDoc('ref')
        fresh.merge(order)
        return fresh
      })
      const first = states[0]!.toJSON()
      for (const state of states) {
        expect(state.toJSON(), `seed ${seed}`).toBe(first)
        expect(state.pendingCount).toBe(0)
      }
      // And each replica, told about the other two, agrees with that state.
      for (const d of docs) {
        d.merge(all)
        expect(d.toJSON(), `replica ${d.replica} seed ${seed}`).toBe(first)
      }
    }
  })

  it('converges when ops arrive shuffled, duplicated and out of dependency order', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const { a, b } = offlineRun(seed, 0.2)
      const all: Op[] = [...a.log, ...b.log]
      const ref = new PageDoc('ref')
      ref.merge(all)
      const rand = rng(seed * 7919)
      const shuffled = [...all, ...all.slice(0, 40)]
      for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1))
        ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
      }
      const other = new PageDoc('other')
      other.merge(shuffled)
      expect(other.pendingCount, `seed ${seed}`).toBe(0)
      expect(other.toJSON(), `seed ${seed}`).toBe(ref.toJSON())
    }
  })

  it('keeps Arabic joined text and joiners intact through a merge', () => {
    const a = new PageDoc('A')
    a.insertBlock(0, 'p')
    a.insertText('p', 0, 'السلام')
    const b = new PageDoc('B')
    b.merge(a.log)
    a.insertText('p', 6, ' عليكم')
    b.insertText('p', 0, 'قال: ')
    const al = [...a.log]
    a.merge(b.log)
    b.merge(al)
    expect(a.toJSON()).toBe(b.toJSON())
    expect(a.textOf('p')).toContain('السلام')
    expect(a.textOf('p')).toContain('عليكم')
  })

  it('lets a peer edit survive a block delete, and a move beat a concurrent delete', () => {
    const a = new PageDoc('A')
    a.insertBlock(0, 'p')
    a.insertBlock(1, 'q')
    const b = new PageDoc('B')
    b.merge(a.log)
    a.deleteBlock(0)
    b.insertText('p', 0, 'late edit')
    const al = [...a.log]
    a.merge(b.log)
    b.merge(al)
    expect(a.toJSON()).toBe(b.toJSON())
    expect(a.blockIds()).toEqual(['q'])
    expect(a.textOf('p')).toBe('late edit')
    const c = new PageDoc('C')
    c.merge(a.log)
    c.insertBlock(1, 'r')
    const d = new PageDoc('D')
    d.merge(c.log)
    d.moveBlock(0, 1)
    c.deleteBlock(0)
    const cl = [...c.log]
    c.merge(d.log)
    d.merge(cl)
    expect(c.toJSON()).toBe(d.toJSON())
  })

  it('merges a 5,000 block page quickly', () => {
    const big = new PageDoc('big')
    for (let i = 0; i < 5000; i += 1) {
      big.insertBlock(i, `b${i}`)
    }
    const times: number[] = []
    for (let run = 0; run < 10; run += 1) {
      const fresh = new PageDoc(`r${run}`)
      const start = performance.now()
      fresh.merge(big.log)
      times.push(performance.now() - start)
      expect(fresh.blockIds()).toHaveLength(5000)
    }
    times.sort((x, y) => x - y)
    // The spec proposes p95 under 50 ms on the reference device; CI machines vary, so the gate is looser.
    expect(times[8]!).toBeLessThan(400)
  })
})
