/**
 * @file apps/web/tests/remedial-override.test.ts
 * @description "Continue anyway" for a recommended pause (spec 16.89 RMP-003).
 *
 * A pause is advice, never a lock. The learner can continue, and the panel keeps that choice for
 * 24 hours, capped, recording what the check said at the time. These tests pin the window, the cap,
 * the pruning, the defensive parse and the panel wiring.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import {
  activeOverride,
  addOverride,
  clearOverride,
  MAX_OVERRIDES,
  overrideRemainingText,
  OVERRIDE_STORAGE_KEY,
  OVERRIDE_TTL_MS,
  parseOverrides,
  pruneOverrides,
  serializeOverrides,
} from '../src/lib/remedial-override'

const PANEL_SOURCE = readFileSync(
  fileURLToPath(new URL('../src/components/RemedialPanel.tsx', import.meta.url)),
  'utf8',
)

const { t } = createTranslator('en')
const ar = createTranslator('ar').t
const T0 = 1_800_000_000_000

describe('the choice hides the pause for a day', () => {
  it('is active right away and expires exactly at 24 hours', () => {
    const map = addOverride(
      {},
      { concept: 'Recursion', prereq: 'Induction', masteryPct: 0.4, now: T0 },
    )
    expect(activeOverride(map, 'Recursion', T0 + 1)).not.toBeNull()
    expect(activeOverride(map, 'Recursion', T0 + OVERRIDE_TTL_MS - 1)).not.toBeNull()
    expect(activeOverride(map, 'Recursion', T0 + OVERRIDE_TTL_MS)).toBeNull()
  })

  it('records what the check said at the time', () => {
    const map = addOverride(
      {},
      { concept: 'Recursion', prereq: 'Induction', masteryPct: 0.4, now: T0 },
    )
    expect(map.Recursion).toEqual({
      concept: 'Recursion',
      prereq: 'Induction',
      masteryPct: 0.4,
      at: T0,
      until: T0 + OVERRIDE_TTL_MS,
    })
  })

  it('records a concept with no named prerequisite without inventing one', () => {
    const map = addOverride({}, { concept: 'Graphs', now: T0 })
    expect(map.Graphs.prereq).toBeNull()
    expect(map.Graphs.masteryPct).toBeNull()
  })
})

describe('the map stays small and current', () => {
  it('drops expired entries on the next write', () => {
    const stale = addOverride({}, { concept: 'Old', now: T0 })
    const fresh = addOverride(stale, { concept: 'New', now: T0 + OVERRIDE_TTL_MS + 1 })
    expect(Object.keys(fresh)).toEqual(['New'])
  })

  it('keeps the newest hundred and forgets the oldest', () => {
    let map = {}
    for (let i = 0; i < MAX_OVERRIDES + 5; i += 1) {
      map = addOverride(map, { concept: `Concept ${i}`, now: T0 + i })
    }
    const keys = Object.keys(map)
    expect(keys).toHaveLength(MAX_OVERRIDES)
    expect(keys).not.toContain('Concept 0')
    expect(keys).toContain(`Concept ${MAX_OVERRIDES + 4}`)
  })

  it('prunes on demand and clears one concept without touching the rest', () => {
    const map = addOverride(addOverride({}, { concept: 'A', now: T0 }), {
      concept: 'B',
      now: T0 + 10,
    })
    expect(Object.keys(pruneOverrides(map, T0 + OVERRIDE_TTL_MS + 20))).toEqual([])
    expect(Object.keys(clearOverride(map, 'A'))).toEqual(['B'])
  })
})

describe('the note reads like a person wrote it', () => {
  it('counts hours remaining and never a raw timestamp', () => {
    expect(overrideRemainingText(T0 + 5 * 60 * 60 * 1000, T0, t)).toBe(
      'Hidden for another 5 hours.',
    )
    expect(overrideRemainingText(T0 + 30 * 60 * 1000, T0, t)).toBe('Hidden for another hour.')
    expect(overrideRemainingText(T0 - 1, T0, t)).toBe('Hidden for another hour.')
  })

  it('says it in Arabic with the right plural form', () => {
    // The translator wraps each interpolated number in directional isolates (U+2066 to U+2069) so
    // a digit run cannot reorder inside Arabic text. They are invisible; the words are what the
    // reader sees, so compare without them.
    const hours = (n: number) =>
      stripIsolates(overrideRemainingText(T0 + n * 60 * 60 * 1000, T0, ar))
    expect(hours(1)).toContain('ساعة أخرى')
    expect(hours(2)).toContain('ساعتين')
    expect(hours(5)).toContain('ساعات')
    expect(hours(24)).toContain('24 ساعة')
  })
})

describe('stored overrides are parsed defensively', () => {
  it('survives junk, foreign shapes and corrupt JSON', () => {
    expect(parseOverrides(null)).toEqual({})
    expect(parseOverrides('not json')).toEqual({})
    expect(parseOverrides('[]')).toEqual({})
    expect(parseOverrides('{"A":{"until":"soon"}}')).toEqual({})
  })

  it('round-trips a real map and drops what has expired', () => {
    const map = addOverride({}, { concept: 'A', prereq: 'B', masteryPct: 0.2, now: T0 })
    const raw = serializeOverrides(map)
    expect(parseOverrides(raw, T0 + 1).A.prereq).toBe('B')
    expect(parseOverrides(raw, T0 + OVERRIDE_TTL_MS + 1)).toEqual({})
  })
})

describe('the panel wires the choice', () => {
  it('offers Continue anyway only on a blocked verdict and keeps an Undo', () => {
    expect(PANEL_SOURCE).toContain("t('curriculum.remedial.continue')")
    expect(PANEL_SOURCE).toContain("t('curriculum.remedial.undo')")
    expect(PANEL_SOURCE).toContain('q.data.result.blocked || !override')
  })

  it('stores under one key and announces the change', () => {
    expect(OVERRIDE_STORAGE_KEY).toBe('learning-hub.remedial-overrides')
    expect(PANEL_SOURCE).toContain('OVERRIDE_STORAGE_KEY')
    expect(PANEL_SOURCE).toContain('announce(')
  })
})
