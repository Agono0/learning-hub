/**
 * Candidate comparison for ADR 0005 on one fixture: two devices edit offline, then merge.
 * (a) RGA is the real implementation. (b) a server-ordered log of index edits and (c) whole-block
 * last-writer-wins are modelled on plain strings, because the point is what each loses.
 */
import { describe, expect, it } from 'vitest'
import { PageDoc } from '../src/collab-merge'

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

interface Edit {
  block: number
  index: number
  ch: string
  /** The character to the left when the edit was made, or '' at the start. */
  left: string
}

const BLOCKS = 30
const EDITS = 500

function fixture(seed: number) {
  const rand = rng(seed)
  const base = Array.from({ length: BLOCKS }, () => 'مرحبا hello')
  const sides: Edit[][] = [[], []]
  const texts = [[...base], [...base]]
  for (let n = 0; n < EDITS; n += 1) {
    const side = n % 2
    const block = Math.floor(rand() * BLOCKS)
    const text = texts[side]![block]!
    const index = Math.floor(rand() * (text.length + 1))
    const ch = 'abcxyz'[Math.floor(rand() * 6)]!
    sides[side]!.push({ block, index, ch, left: index === 0 ? '' : text[index - 1]! })
    texts[side]![block] = text.slice(0, index) + ch + text.slice(index)
  }
  return { base, sides, texts }
}

describe('ADR 0005 candidates on the 7-day offline fixture', () => {
  it('(a) RGA keeps every edit and converges', () => {
    let kept = 0
    for (let seed = 1; seed <= 20; seed += 1) {
      const { base, sides } = fixture(seed)
      const mk = (name: string) => {
        const d = new PageDoc(name)
        base.forEach((t, i) => {
          d.insertBlock(i, `b${i}`)
          d.insertText(`b${i}`, 0, t)
        })
        return d
      }
      const seedDoc = mk('seed')
      const a = new PageDoc('A')
      const b = new PageDoc('B')
      a.merge(seedDoc.log)
      b.merge(seedDoc.log)
      ;[a, b].forEach((d, s) => {
        for (const e of sides[s]!) d.insertText(`b${e.block}`, e.index, e.ch)
      })
      const al = [...a.log]
      a.merge(b.log)
      b.merge(al)
      expect(a.toJSON()).toBe(b.toJSON())
      const total = a.serialize().reduce((n, blk) => n + blk.text.length, 0)
      kept += total - base.reduce((n, t) => n + t.length, 0)
    }
    expect(kept).toBe(20 * EDITS)
  })

  it('(b) replaying index edits in arrival order puts characters in the wrong place', () => {
    let misplaced = 0
    let total = 0
    for (let seed = 1; seed <= 20; seed += 1) {
      const { texts, sides } = fixture(seed)
      // The server applies side 0 (already in texts[0]), then side 1's edits by index.
      const merged = [...texts[0]!]
      for (const e of sides[1]!) {
        const text = merged[e.block]!
        const at = Math.min(e.index, text.length)
        const left = at === 0 ? '' : text[at - 1]!
        if (left !== e.left) misplaced += 1
        total += 1
        merged[e.block] = text.slice(0, at) + e.ch + text.slice(at)
      }
    }
    expect(total).toBe(20 * (EDITS / 2))
    // Some edits land elsewhere than the author intended, so intent is not preserved.
    expect(misplaced).toBeGreaterThan(0)
  })

  it('(c) whole-block last-writer-wins drops the losing device edits', () => {
    let lost = 0
    for (let seed = 1; seed <= 20; seed += 1) {
      const { sides } = fixture(seed)
      const touchedBy1 = new Set(sides[1]!.map((e) => e.block))
      // Side 1 wrote last: every side-0 edit to a block side 1 also touched is overwritten.
      lost += sides[0]!.filter((e) => touchedBy1.has(e.block)).length
    }
    expect(lost).toBeGreaterThan(0)
  })
})
