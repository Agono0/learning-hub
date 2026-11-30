import { describe, expect, it } from 'vitest'
import {
  QUARANTINE_DAYS,
  affectedPages,
  contentNote,
  contentUnchanged,
  corruptionDecision,
  corruptionLine,
  detectCorruption,
  planRepair,
  quarantineExpired,
  quarantineRows,
  quarantineServesResults,
  recoveryNote,
  stopsAutoRebuild,
} from '../src/link-index/recovery'
import type { IndexRow } from '../src/link-index/storage'

function row(pageId: string, overrides: Partial<IndexRow> = {}): IndexRow {
  return {
    workspaceId: 'ws',
    pageId,
    targetKind: 'page',
    targetId: 'target',
    linkType: 'link',
    context: 'body',
    displayText: 'target',
    line: 1,
    contentHash: 'h',
    ...overrides,
  }
}

const known = new Set(['p1', 'p2'])

describe('detection', () => {
  it('finds a row pointing at a page that never existed', () => {
    const findings = detectCorruption({
      rows: [row('ghost')],
      knownPageIds: known,
      expectedRows: null,
    })
    expect(findings).toEqual([
      { kind: 'unknown-page', rowKey: 'ws|ghost|page|target|1|body', pageId: 'ghost' },
    ])
  })

  it('finds a duplicate row for one occurrence', () => {
    const findings = detectCorruption({
      rows: [row('p1'), row('p1')],
      knownPageIds: known,
      expectedRows: null,
    })
    expect(findings.map((finding) => finding.kind)).toEqual(['duplicate-row'])
  })

  it('finds a count that disagrees with the row table', () => {
    const findings = detectCorruption({
      rows: [row('p1')],
      knownPageIds: known,
      expectedRows: 3,
    })
    expect(findings).toHaveLength(1)
    expect(findings[0]!.kind).toBe('count-mismatch')
    expect(findings[0]!.detail).toContain('expected 3')
  })

  it('finds a failed foreign key', () => {
    const findings = detectCorruption({
      rows: [],
      knownPageIds: known,
      expectedRows: 0,
      foreignKeyOk: false,
    })
    expect(findings).toEqual([{ kind: 'foreign-key', rowKey: null, pageId: null }])
  })

  it('reports nothing for a clean index', () => {
    expect(
      detectCorruption({ rows: [row('p1'), row('p2')], knownPageIds: known, expectedRows: 2 }),
    ).toEqual([])
  })
})

describe('quarantine', () => {
  const at = 1_000_000

  it('moves the offending rows into quarantine with a reason', () => {
    const rows = [row('ghost')]
    const findings = detectCorruption({ rows, knownPageIds: known, expectedRows: null })
    const quarantined = quarantineRows(findings, rows, at, (key) => `q-${key.length}`)
    expect(quarantined).toHaveLength(1)
    expect(quarantined[0]!.reason).toBe('unknown-page')
    expect(quarantined[0]!.quarantinedAt).toBe(at)
    expect(JSON.parse(quarantined[0]!.row).pageId).toBe('ghost')
  })

  it('keeps a row for 30 days and then expires it', () => {
    const quarantined = quarantineRows(
      detectCorruption({ rows: [row('ghost')], knownPageIds: known, expectedRows: null }),
      [row('ghost')],
      at,
      () => 'q1',
    )[0]!
    const day = 24 * 60 * 60 * 1000
    expect(quarantineExpired(quarantined, at + QUARANTINE_DAYS * day)).toBe(false)
    expect(quarantineExpired(quarantined, at + QUARANTINE_DAYS * day + 1)).toBe(true)
  })

  it('never serves a result from quarantine', () => {
    expect(quarantineServesResults()).toBe(false)
  })
})

describe('repair plan', () => {
  it('rebuilds only the affected pages', () => {
    const findings = detectCorruption({
      rows: [row('ghost'), row('p1'), row('p1')],
      knownPageIds: known,
      expectedRows: null,
    })
    const plan = planRepair(findings)
    expect(plan.pages).toEqual(['ghost', 'p1'])
    expect(plan.full).toBe(false)
    expect(plan.key).toBe('index.repair.partial')
  })

  it('needs a full rebuild when the damage is not localised', () => {
    const plan = planRepair([{ kind: 'count-mismatch', rowKey: null, pageId: null }])
    expect(plan.full).toBe(true)
    expect(plan.key).toBe('index.repair.full')
  })

  it('can be forced to a full rebuild', () => {
    const plan = planRepair([{ kind: 'unknown-page', rowKey: 'k', pageId: 'ghost' }], {
      forceFull: true,
    })
    expect(plan.full).toBe(true)
  })

  it('names the pages once each', () => {
    expect(
      affectedPages([
        { kind: 'unknown-page', rowKey: 'a', pageId: 'p1' },
        { kind: 'unknown-page', rowKey: 'b', pageId: 'p1' },
      ]),
    ).toEqual(['p1'])
  })

  it('tells the person it recovered and how many pages', () => {
    const plan = planRepair([{ kind: 'unknown-page', rowKey: 'k', pageId: 'ghost' }])
    expect(recoveryNote(plan)).toEqual({
      key: 'index.recovery.recovered',
      params: { pages: 1 },
    })
  })
})

describe('content is never touched', () => {
  it('says so on the diagnostics page', () => {
    expect(contentNote().key).toBe('index.recovery.content-untouched')
  })

  it('compares body hashes before and after', () => {
    const before = new Map([
      ['p1', 'h1'],
      ['p2', 'h2'],
    ])
    expect(contentUnchanged(before, new Map(before))).toBe(true)
    expect(contentUnchanged(before, new Map([['p1', 'h1']]))).toBe(false)
    expect(
      contentUnchanged(
        before,
        new Map([
          ['p1', 'changed'],
          ['p2', 'h2'],
        ]),
      ),
    ).toBe(false)
  })
})

describe('repeated corruption', () => {
  const hour = 60 * 60 * 1000
  const now = 100 * hour

  it('stops automatic rebuilds after three in a day', () => {
    expect(stopsAutoRebuild([now - hour, now - 2 * hour], now)).toBe(false)
    expect(stopsAutoRebuild([now - hour, now - 2 * hour, now - 3 * hour], now)).toBe(true)
  })

  it('ignores corruption older than the window', () => {
    expect(stopsAutoRebuild([now - 30 * hour, now - 40 * hour, now - 50 * hour], now)).toBe(false)
  })

  it('asks for a manual rebuild with the diagnostics attached', () => {
    expect(corruptionDecision([now - hour, now - 2 * hour, now - 3 * hour], now)).toEqual({
      action: 'manual',
      key: 'index.corruption.manual',
      params: { count: 3 },
    })
  })

  it('repairs automatically below the limit', () => {
    expect(corruptionDecision([now - hour], now)).toEqual({ action: 'auto-rebuild' })
  })
})

describe('the line the person sees', () => {
  it('offers a retry and a diagnostics link with no stack trace', () => {
    expect(corruptionLine()).toEqual({
      key: 'index.corruption.line',
      retry: true,
      diagnosticsLink: true,
    })
  })
})
