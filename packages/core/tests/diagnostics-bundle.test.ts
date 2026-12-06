/**
 * Diagnostics bundle (spec 22/01 REL-103).
 */
import { describe, expect, it } from 'vitest'
import {
  buildDiagnosticsBundle,
  findContentLeaks,
  parseDiagnosticsBundle,
  previewBundle,
  type DiagnosticsInput,
} from '../src/diagnostics/bundle'

const base: DiagnosticsInput = {
  appVersion: '1.4.2',
  platform: 'windows-x64',
  abi: 'x86_64',
  schemaVersion: 62,
  migrationVersion: 63,
  tableCounts: { cards: 1200, decks: 14, reviews: 50_321 },
  cardCountsByState: { new: 300, learning: 40, review: 850, relearning: 10 },
  deckCount: 14,
  recentErrors: Array.from({ length: 25 }, (_, i) => ({
    at: `2026-11-30T04:${String(i).padStart(2, '0')}:00Z`,
    code: `e${i}`,
    kind: 'internal',
  })),
  deckHealth: [{ deckId: 3, score: 0.8731, findings: 4 }],
}

describe('buildDiagnosticsBundle', () => {
  it('holds the listed keys and no content field', () => {
    const b = buildDiagnosticsBundle(base)
    expect(Object.keys(b)).toEqual([
      'bundleVersion',
      'app',
      'schema',
      'counts',
      'recentErrors',
      'deckHealth',
    ])
    expect(findContentLeaks(b)).toEqual([])
  })

  it('keeps only the last 20 errors, oldest first', () => {
    const b = buildDiagnosticsBundle(base)
    expect(b.recentErrors).toHaveLength(20)
    expect(b.recentErrors[0]?.code).toBe('e5')
    expect(b.recentErrors.at(-1)?.code).toBe('e24')
  })

  it('with the vault locked, vault counts are absent', () => {
    expect('vault' in buildDiagnosticsBundle({ ...base, vaultCounts: null })).toBe(false)
    expect(buildDiagnosticsBundle({ ...base, vaultCounts: { items: 7 } }).vault).toEqual({
      items: 7,
    })
  })

  it('deck health uses ids only and rounds the score', () => {
    expect(buildDiagnosticsBundle(base).deckHealth).toEqual([
      { deckId: 3, score: 0.87, findings: 4 },
    ])
  })

  it('a count key that could be content is dropped and bad numbers become 0', () => {
    const b = buildDiagnosticsBundle({
      ...base,
      tableCounts: { cards: Number.NaN, 'My secret deck name': 5, notes: -3, reviews: 9.9 },
    })
    expect(b.counts.tables).toEqual({ cards: 0, notes: 0, reviews: 9 })
  })

  it('free text in a token field is stripped to identifier characters', () => {
    const b = buildDiagnosticsBundle({ ...base, appVersion: '1.4 (mehmet@example.com)' })
    expect(b.app.version).not.toContain('@')
    expect(findContentLeaks(b)).toEqual([])
  })
})

describe('findContentLeaks', () => {
  it('flags emails, spaces and odd keys anywhere in the tree', () => {
    expect(findContentLeaks({ a: 'x@y.org' })).toEqual(['$.a'])
    expect(findContentLeaks({ a: ['fine', 'two words'] })).toEqual(['$.a[1]'])
    expect(findContentLeaks({ 'two words': 1 })).toEqual(['$.<key>'])
    expect(findContentLeaks({ ok: 1, nested: { id: 'abc-1' } })).toEqual([])
  })
})

describe('preview and parse', () => {
  it('the preview lists top level keys and a byte size', () => {
    const p = previewBundle(buildDiagnosticsBundle(base))
    expect(p.topLevelKeys).toContain('counts')
    expect(p.sizeBytes).toBeGreaterThan(100)
  })

  it('round trips and refuses an unknown version', () => {
    const text = JSON.stringify(buildDiagnosticsBundle(base))
    expect(parseDiagnosticsBundle(text).ok).toBe(true)
    expect(parseDiagnosticsBundle(text.replace('"bundleVersion":1', '"bundleVersion":2'))).toEqual({
      ok: false,
      reason: 'unknown_version',
    })
    expect(parseDiagnosticsBundle('nope')).toEqual({ ok: false, reason: 'not_json' })
    expect(parseDiagnosticsBundle('[1]')).toEqual({ ok: false, reason: 'unknown_version' })
    expect(parseDiagnosticsBundle('{"bundleVersion":1}')).toEqual({
      ok: false,
      reason: 'bad_shape',
    })
  })
})
