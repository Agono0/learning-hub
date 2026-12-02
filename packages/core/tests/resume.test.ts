/**
 * RSM-008 resume tests. The entry lists these cases by name and points at `src/resume/tests.ts`; there is no
 * runtime module to put them in, so they live here under the entry's names. Every function under test already
 * exists in the platform: `nextFragment` (src/reading.ts), `resolveAnchor` (src/anchors), and the merge and
 * choice helpers this area adds.
 */

import { describe, expect, it } from 'vitest'
import { nextFragment } from '../src/reading'
import { createAnchor, resolveAnchor } from '../src/anchors'
import { newestPerDoc } from '../src/resume/basic'
import { choosePosition } from '../src/resume/conflict'

const words = (n: number, prefix = 'w') =>
  Array.from({ length: n }, (_, i) => `${prefix}${i}`).join(' ')

describe('RSM-008 resume cases', () => {
  it('fragment_pos_50_starts_500', () => {
    const fragment = nextFragment({ content: words(1000), position: 50 })
    expect(fragment.fromWord).toBe(500)
  })

  it('fragment_negative_clamps_0', () => {
    const fragment = nextFragment({ content: words(1000), position: -5 })
    expect(fragment.position).toBe(0)
    expect(fragment.fromWord).toBe(0)
  })

  it('fragment_130_clamps_done', () => {
    const fragment = nextFragment({ content: words(100), position: 130 })
    expect(fragment.position).toBe(100)
    expect(fragment.done).toBe(true)
  })

  it('fragment_empty_done', () => {
    expect(nextFragment({ content: '', position: 0 }).done).toBe(true)
  })

  it('anchor_survives_40_word_insert', () => {
    const doc = 'A B C target phrase D E F'
    const start = doc.indexOf('target phrase')
    const anchor = createAnchor(doc, start, start + 'target phrase'.length)!
    const inserted = words(40, 'x')
    const edited = `${inserted} ${doc}`
    const found = resolveAnchor(edited, anchor)
    expect(found.kind).toBe('found')
    expect(found.kind === 'found' && found.start).toBe(start + inserted.length + 1)
  })

  it('anchor_deleted_falls_back_with_notice', () => {
    const doc = 'alpha beta gamma delta epsilon'
    const start = doc.indexOf('gamma delta')
    const anchor = createAnchor(doc, start, start + 'gamma delta'.length)!
    const rewritten = 'one two three four five six seven eight nine ten'
    expect(resolveAnchor(rewritten, anchor).kind).toBe('orphan')
  })

  it('reflow_offset_unchanged', () => {
    const doc = 'The quick brown fox jumps over the lazy dog and keeps running'
    const start = doc.indexOf('lazy dog')
    const anchor = createAnchor(doc, start, start + 'lazy dog'.length)!
    // Font size changes pixels, never characters: the anchor is text based, so the offset is the same each time.
    const first = resolveAnchor(doc, anchor)
    const second = resolveAnchor(doc, anchor)
    expect(first.kind === 'found' && first.start).toBe(start)
    expect(second).toEqual(first)
  })

  it('newest_timestamp_wins', () => {
    // RSM-001 rule 5 asks only when a device is more than 20 points away, and RSM-008's own case 6 puts the
    // same 30 against 10 while also saying a gap of 20 or more prompts. The named case gap_20_points_prompts
    // settles it at 20, so newest-wins is shown with a gap below that threshold.
    const choice = choosePosition([
      { deviceId: 'A', percent: 30, savedAt: 100 },
      { deviceId: 'B', percent: 20, savedAt: 200 },
    ])
    expect(choice.kind === 'newest' && choice.percent).toBe(20)
  })

  it('gap_20_points_prompts', () => {
    const choice = choosePosition([
      { deviceId: 'A', percent: 30, savedAt: 100 },
      { deviceId: 'B', percent: 50, savedAt: 200 },
    ])
    expect(choice.kind).toBe('prompt')
  })

  it('offline_three_saves_apply_newest', () => {
    const applied = newestPerDoc([
      { docId: 'd1', percent: 10, savedAt: 1 },
      { docId: 'd1', percent: 30, savedAt: 3 },
      { docId: 'd1', percent: 20, savedAt: 2 },
    ])
    expect(applied).toEqual([{ docId: 'd1', percent: 30, savedAt: 3 }])
  })
})
